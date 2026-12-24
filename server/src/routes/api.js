import express from 'express';
import rateLimit from 'express-rate-limit';
import { CONFIG, EFFECTS, EFFECT_IDS, NETWORK_IDS, PRICES, SUPPORTED_NETWORKS } from '../config.js';
import { chaosStore } from '../state/chaosStore.js';
import { validateNickname } from '../services/sanitizer.js';
import { createCryptoInvoice, verifyWebhookRequest } from '../services/cryptoPayments.js';

const paymentLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please slow down and try again shortly.' },
});

const webhookLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Webhook rate limit exceeded.' },
});

const broadcastEvent = (io, event) => {
  const onlineCount = io.engine.clientsCount || 0;
  const state = chaosStore.getPublicState(onlineCount);
  if (event?.type === 'nuke') {
    io.emit('nuke:triggered', { event, state });
  } else if (event?.type === 'sabotage') {
    io.emit('sabotage:triggered', { event, state });
  }
  io.emit('state:sync', state);
  return state;
};

export const createApiRouter = (io) => {
  const router = express.Router();

  router.get('/health', (_req, res) => {
    res.json({
      ok: true,
      uptime: Math.round(process.uptime()),
      onlineCount: io.engine.clientsCount || 0,
      devSimulationEnabled: CONFIG.allowDevSimulation,
      paymentProvider: CONFIG.paymentProvider,
    });
  });

  router.get('/state', (_req, res) => {
    const onlineCount = io.engine.clientsCount || 0;
    res.json({
      ...chaosStore.getPublicState(onlineCount),
      effects: Object.values(EFFECTS),
      networks: Object.values(SUPPORTED_NETWORKS).map(({ id, name, currency, currencyLabel, feeHint, speedHint }) => ({
        id,
        name,
        currency,
        currencyLabel,
        feeHint,
        speedHint,
      })),
      prices: PRICES,
      devSimulationEnabled: CONFIG.allowDevSimulation,
      paymentProvider: CONFIG.paymentProvider,
    });
  });

  router.get('/payments/:orderId', paymentLimiter, (req, res) => {
    const order = chaosStore.getOrder(String(req.params.orderId || ''));
    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }
    return res.json({
      orderId: order.orderId,
      status: order.status,
      tier: order.tier,
      effectId: order.effectId,
      nickname: order.nickname,
      network: order.network,
      amountUsd: order.amountUsd,
      paidAt: order.paidAt,
    });
  });

  router.post('/payments/create-invoice', paymentLimiter, async (req, res) => {
    try {
      const { tier = 'sabotage', effectId, nickname: rawNickname, network = 'TON' } = req.body || {};

      if (tier !== 'sabotage' && tier !== 'nuke') {
        return res.status(400).json({ error: 'Invalid payment tier. Use "sabotage" or "nuke".' });
      }
      if (tier === 'sabotage' && !EFFECT_IDS.includes(effectId)) {
        return res.status(400).json({ error: 'Please select a valid sabotage effect.' });
      }
      if (!NETWORK_IDS.includes(network)) {
        return res.status(400).json({ error: 'Unsupported network. Use TON, SOL, or POLYGON.' });
      }

      const { nickname, wasFiltered, reason } = validateNickname(rawNickname);
      const amountUsd = PRICES[tier];
      const effectName = tier === 'sabotage' ? EFFECTS[effectId].name : 'Nuke & Save';
      const orderId = `btw_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

      const invoice = await createCryptoInvoice({
        orderId,
        amountUsd,
        network,
        tier,
        effectName,
        nickname,
      });

      const order = chaosStore.createOrder({
        orderId,
        tier,
        effectId: tier === 'sabotage' ? effectId : null,
        nickname,
        network,
        amountUsd,
        provider: invoice.provider,
        externalId: invoice.externalId,
        paymentUrl: invoice.paymentUrl,
        payAddress: invoice.payAddress,
        payAmount: invoice.payAmount,
        payCurrency: invoice.payCurrency,
        expiresAtMs: invoice.expiresAtMs,
      });

      return res.status(201).json({
        orderId: order.orderId,
        tier: order.tier,
        effectId: order.effectId,
        effectName,
        nickname: order.nickname,
        nicknameFiltered: wasFiltered,
        nicknameFilterReason: reason,
        network: order.network,
        amountUsd: order.amountUsd,
        provider: invoice.provider,
        paymentUrl: invoice.paymentUrl,
        payAddress: invoice.payAddress,
        payAmount: invoice.payAmount,
        payCurrency: invoice.payCurrency,
        qrData: invoice.qrData,
        expiresAt: new Date(invoice.expiresAtMs).toISOString(),
        isDemoAddress: invoice.isDemoAddress,
      });
    } catch (err) {
      console.error('[payments] Failed to create invoice:', err);
      return res.status(502).json({ error: 'Failed to create crypto payment invoice. Please try again.' });
    }
  });

  // Dev Test Mode endpoint — strictly gated by ALLOW_DEV_SIMULATION=true
  router.post('/payments/simulate', paymentLimiter, (req, res) => {
    if (!CONFIG.allowDevSimulation) {
      return res.status(403).json({ error: 'Dev simulation mode is disabled on this server.' });
    }

    const { orderId, tier = 'sabotage', effectId, nickname: rawNickname, network = 'DEV' } = req.body || {};

    if (orderId) {
      const result = chaosStore.fulfillOrder(String(orderId), { network: 'DEV' });
      if (!result.found) {
        return res.status(404).json({ error: 'Order not found.' });
      }
      if (result.alreadyProcessed) {
        return res.json({
          ok: true,
          alreadyProcessed: true,
          state: chaosStore.getPublicState(io.engine.clientsCount || 0),
        });
      }
      const state = broadcastEvent(io, result.event);
      return res.json({ ok: true, event: result.event, state });
    }

    if (tier !== 'sabotage' && tier !== 'nuke') {
      return res.status(400).json({ error: 'Invalid tier.' });
    }
    if (tier === 'sabotage' && !EFFECT_IDS.includes(effectId)) {
      return res.status(400).json({ error: 'Please select a valid sabotage effect.' });
    }

    const { nickname, wasFiltered } = validateNickname(rawNickname);
    const event =
      tier === 'nuke'
        ? chaosStore.applyNuke({ nickname, amount: PRICES.nuke, network })
        : chaosStore.applySabotage({ nickname, effectId, amount: PRICES.sabotage, network });

    const state = broadcastEvent(io, event);
    return res.json({ ok: true, event, nicknameFiltered: wasFiltered, state });
  });

  // Signed webhook endpoint for OxaPay / Cryptomus payment confirmations
  router.post('/webhooks/crypto', webhookLimiter, (req, res) => {
    const verification = verifyWebhookRequest(req);
    if (!verification.valid) {
      console.warn(`[webhook] Rejected (${verification.provider}): ${verification.reason}`);
      return res.status(401).json({ error: verification.reason || 'Invalid webhook signature' });
    }

    const order =
      (verification.orderId && chaosStore.getOrder(verification.orderId)) ||
      chaosStore.findOrderByExternalId(verification.externalId);

    if (!order) {
      console.warn('[webhook] Paid event received for unknown order:', verification.orderId, verification.externalId);
      return res.status(200).json({ ok: true, note: 'Order not found in current server memory' });
    }

    if (!verification.isPaid) {
      return res.status(200).json({ ok: true, status: verification.status });
    }

    const result = chaosStore.fulfillOrder(order.orderId, { network: order.network });
    if (!result.alreadyProcessed && result.event) {
      broadcastEvent(io, result.event);
    }

    return res.status(200).json({
      ok: true,
      alreadyProcessed: result.alreadyProcessed,
      orderId: order.orderId,
    });
  });

  return router;
};
