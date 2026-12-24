import crypto from 'node:crypto';
import { CONFIG, ORDER_TTL_MS, SUPPORTED_NETWORKS } from '../config.js';

const safeEqualHexOrStr = (a, b) => {
  if (typeof a !== 'string' || typeof b !== 'string') {
    return false;
  }
  const bufA = Buffer.from(a.toLowerCase(), 'utf8');
  const bufB = Buffer.from(b.toLowerCase(), 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
};

const createMockInvoice = ({ orderId, amountUsd, network, expiresAtMs }) => {
  const net = SUPPORTED_NETWORKS[network];
  const payAmount = amountUsd.toFixed(2);
  return {
    provider: 'mock',
    externalId: orderId,
    paymentUrl: null,
    payAddress: net.demoAddress,
    payAmount,
    payCurrency: net.currencyLabel,
    qrData: `${net.id.toLowerCase()}:${net.demoAddress}?amount=${payAmount}&memo=${orderId}`,
    expiresAtMs,
    isDemoAddress: true,
  };
};

/**
 * Creates a crypto payment invoice via OxaPay, Cryptomus, or mock demo mode.
 */
export const createCryptoInvoice = async ({ orderId, amountUsd, network, tier, effectName, nickname }) => {
  const expiresAtMs = Date.now() + ORDER_TTL_MS;
  const description =
    tier === 'nuke'
      ? `Break This Website: Nuke & Save by ${nickname}`
      : `Break This Website: ${effectName} by ${nickname}`;
  const callbackUrl = `${CONFIG.publicApiUrl}/api/webhooks/crypto`;
  const returnUrl = `${CONFIG.publicClientUrl}/?order=${encodeURIComponent(orderId)}`;

  // 1) OxaPay integration (https://docs.oxapay.com)
  if (CONFIG.paymentProvider === 'oxapay' && CONFIG.oxapayMerchantApiKey) {
    const net = SUPPORTED_NETWORKS[network];
    const response = await fetch('https://api.oxapay.com/merchants/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        merchant: CONFIG.oxapayMerchantApiKey,
        amount: amountUsd,
        currency: 'USD',
        lifeTime: 30,
        feePaidByPayer: 0,
        underPaidCover: 2,
        callbackUrl,
        returnUrl,
        description,
        orderId,
      }),
    });

    const data = await response.json();
    if (!response.ok || (data.result && Number(data.result) !== 100)) {
      throw new Error(data.message || `OxaPay invoice creation failed (${response.status})`);
    }

    return {
      provider: 'oxapay',
      externalId: String(data.trackId || orderId),
      paymentUrl: data.payLink || null,
      payAddress: net.demoAddress,
      payAmount: amountUsd.toFixed(2),
      payCurrency: net.currencyLabel,
      qrData: data.payLink || orderId,
      expiresAtMs,
      isDemoAddress: !data.payLink,
    };
  }

  // 2) Cryptomus integration (https://doc.cryptomus.com)
  if (CONFIG.paymentProvider === 'cryptomus' && CONFIG.cryptomusMerchantId && CONFIG.cryptomusApiKey) {
    const net = SUPPORTED_NETWORKS[network];
    const payload = {
      amount: amountUsd.toFixed(2),
      currency: 'USD',
      to_currency: net.currency,
      network: net.cryptomusNetwork,
      order_id: orderId,
      url_callback: callbackUrl,
      url_return: returnUrl,
      lifetime: Math.floor(ORDER_TTL_MS / 1000),
      additional_data: description.slice(0, 200),
    };
    const jsonPayload = JSON.stringify(payload);
    const sign = crypto
      .createHash('md5')
      .update(Buffer.from(jsonPayload).toString('base64') + CONFIG.cryptomusApiKey)
      .digest('hex');

    const response = await fetch('https://api.cryptomus.com/v1/payment', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        merchant: CONFIG.cryptomusMerchantId,
        sign,
      },
      body: jsonPayload,
    });

    const data = await response.json();
    if (!response.ok || data.state !== 0 || !data.result) {
      throw new Error(data.message || `Cryptomus invoice creation failed (${response.status})`);
    }

    return {
      provider: 'cryptomus',
      externalId: String(data.result.uuid || orderId),
      paymentUrl: data.result.url || null,
      payAddress: data.result.address || net.demoAddress,
      payAmount: String(data.result.payer_amount || amountUsd.toFixed(2)),
      payCurrency: data.result.payer_currency || net.currencyLabel,
      qrData: data.result.address_qr_code || data.result.url || data.result.address || orderId,
      expiresAtMs,
      isDemoAddress: !data.result.address,
    };
  }

  // 3) Default mock/local invoice (safe for local dev and UI preview)
  return createMockInvoice({ orderId, amountUsd, network, expiresAtMs });
};

/**
 * Verifies signed incoming webhooks from OxaPay (HMAC-SHA512) or Cryptomus (MD5).
 */
export const verifyWebhookRequest = (req) => {
  const oxapayHmac = req.headers['hmac'];
  if (typeof oxapayHmac === 'string' && oxapayHmac.length > 0) {
    if (!CONFIG.oxapayMerchantApiKey) {
      return { valid: false, provider: 'oxapay', reason: 'OXAPAY_MERCHANT_API_KEY is not configured' };
    }
    const rawBody = req.rawBody || Buffer.from(JSON.stringify(req.body || {}));
    const expectedHmac = crypto
      .createHmac('sha512', CONFIG.oxapayMerchantApiKey)
      .update(rawBody)
      .digest('hex');

    if (!safeEqualHexOrStr(oxapayHmac, expectedHmac)) {
      return { valid: false, provider: 'oxapay', reason: 'Invalid OxaPay HMAC signature' };
    }

    const status = String(req.body?.status || '');
    return {
      valid: true,
      provider: 'oxapay',
      orderId: req.body?.orderId ? String(req.body.orderId) : null,
      externalId: req.body?.trackId ? String(req.body.trackId) : null,
      status,
      isPaid: status === 'Paid',
      reason: null,
    };
  }

  if (req.body && typeof req.body === 'object' && typeof req.body.sign === 'string') {
    if (!CONFIG.cryptomusApiKey) {
      return { valid: false, provider: 'cryptomus', reason: 'CRYPTOMUS_API_KEY is not configured' };
    }
    const { sign, ...payloadWithoutSign } = req.body;
    const base64Body = Buffer.from(JSON.stringify(payloadWithoutSign)).toString('base64');
    const expectedSign = crypto
      .createHash('md5')
      .update(base64Body + CONFIG.cryptomusApiKey)
      .digest('hex');

    if (!safeEqualHexOrStr(sign, expectedSign)) {
      return { valid: false, provider: 'cryptomus', reason: 'Invalid Cryptomus signature' };
    }

    const status = String(req.body?.status || '').toLowerCase();
    return {
      valid: true,
      provider: 'cryptomus',
      orderId: req.body?.order_id ? String(req.body.order_id) : null,
      externalId: req.body?.uuid ? String(req.body.uuid) : null,
      status,
      isPaid: status === 'paid' || status === 'paid_over',
      reason: null,
    };
  }

  return { valid: false, provider: 'unknown', reason: 'Missing or unrecognized webhook signature' };
};
