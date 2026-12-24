import crypto from 'node:crypto';
import {
  EFFECTS,
  EFFECT_IDS,
  EMOJIS_PER_STORM,
  MAX_EMOJIS,
  MAX_FEED_ITEMS,
  MAX_LEADERBOARD_ITEMS,
  ORDER_TTL_MS,
  PRICES,
} from '../config.js';
import { loadState, scheduleSaveState } from './persistence.js';

const createEmptyActiveEffects = () =>
  EFFECT_IDS.reduce((acc, id) => {
    acc[id] = 0;
    return acc;
  }, {});

export const computeChaosLevel = (activeEffects) => {
  let uniqueActive = 0;
  let totalStacks = 0;

  for (const id of EFFECT_IDS) {
    const count = Number(activeEffects[id]) || 0;
    if (count > 0) {
      uniqueActive += 1;
      totalStacks += count;
    }
  }

  if (uniqueActive === 0) {
    return 0;
  }

  return Math.min(100, uniqueActive * 15 + totalStacks * 5);
};

class ChaosStore {
  constructor() {
    this.activeEffects = createEmptyActiveEffects();
    this.emojiCount = 0;
    this.emojiBurstNonce = 0;
    this.chaosLevel = 0;
    this.totalRuined = 0;
    this.totalSabotages = 0;
    this.totalNukes = 0;
    this.currentSavior = null;
    this.hallOfSaviors = [];
    this.hallOfShame = [];
    this.feed = [];
    this.pendingOrders = new Map();
    this.processedOrders = new Set();
  }

  async init() {
    const saved = await loadState();
    if (!saved || typeof saved !== 'object') {
      return;
    }

    const restoredEffects = createEmptyActiveEffects();
    for (const id of EFFECT_IDS) {
      const val = Number(saved.activeEffects?.[id]);
      if (Number.isFinite(val) && val > 0) {
        restoredEffects[id] = Math.floor(val);
      }
    }

    this.activeEffects = restoredEffects;
    this.emojiCount = Math.min(MAX_EMOJIS, Math.max(0, Number(saved.emojiCount) || 0));
    this.emojiBurstNonce = Math.max(0, Number(saved.emojiBurstNonce) || 0);
    this.chaosLevel = computeChaosLevel(this.activeEffects);
    this.totalRuined = Math.max(0, Number(saved.totalRuined) || 0);
    this.totalSabotages = Math.max(0, Number(saved.totalSabotages) || 0);
    this.totalNukes = Math.max(0, Number(saved.totalNukes) || 0);
    this.currentSavior = saved.currentSavior || null;
    this.hallOfSaviors = Array.isArray(saved.hallOfSaviors) ? saved.hallOfSaviors.slice(0, MAX_LEADERBOARD_ITEMS) : [];
    this.hallOfShame = Array.isArray(saved.hallOfShame) ? saved.hallOfShame.slice(0, MAX_LEADERBOARD_ITEMS) : [];
    this.feed = Array.isArray(saved.feed) ? saved.feed.slice(0, MAX_FEED_ITEMS) : [];
  }

  toSnapshot() {
    return {
      activeEffects: { ...this.activeEffects },
      emojiCount: this.emojiCount,
      emojiBurstNonce: this.emojiBurstNonce,
      chaosLevel: this.chaosLevel,
      totalRuined: this.totalRuined,
      totalSabotages: this.totalSabotages,
      totalNukes: this.totalNukes,
      currentSavior: this.currentSavior,
      hallOfSaviors: this.hallOfSaviors,
      hallOfShame: this.hallOfShame,
      feed: this.feed,
      updatedAt: new Date().toISOString(),
    };
  }

  getPublicState(onlineCount = 1) {
    return {
      onlineCount,
      activeEffects: { ...this.activeEffects },
      emojiCount: this.emojiCount,
      emojiBurstNonce: this.emojiBurstNonce,
      maxEmojis: MAX_EMOJIS,
      chaosLevel: this.chaosLevel,
      totalRuined: this.totalRuined,
      totalSabotages: this.totalSabotages,
      totalNukes: this.totalNukes,
      currentSavior: this.currentSavior,
      hallOfSaviors: this.hallOfSaviors.slice(0, 10),
      hallOfShame: this.hallOfShame.slice(0, 10),
      feed: this.feed.slice(0, 20),
    };
  }

  cleanupExpiredOrders() {
    const now = Date.now();
    for (const [id, order] of this.pendingOrders.entries()) {
      if (order.status === 'pending' && now > order.expiresAtMs) {
        order.status = 'expired';
      }
      if (now - order.createdAtMs > ORDER_TTL_MS * 2) {
        this.pendingOrders.delete(id);
      }
    }
  }

  createOrder({
    orderId,
    tier,
    effectId = null,
    nickname,
    network,
    amountUsd,
    provider,
    externalId,
    paymentUrl = null,
    payAddress,
    payAmount,
    payCurrency,
    expiresAtMs,
  }) {
    this.cleanupExpiredOrders();
    const id = orderId || `btw_${crypto.randomBytes(8).toString('hex')}`;
    const order = {
      orderId: id,
      tier,
      effectId,
      nickname,
      network,
      amountUsd,
      provider,
      externalId: externalId || id,
      paymentUrl,
      payAddress,
      payAmount,
      payCurrency,
      status: 'pending',
      createdAtMs: Date.now(),
      expiresAtMs: expiresAtMs || Date.now() + ORDER_TTL_MS,
      paidAt: null,
    };
    this.pendingOrders.set(id, order);
    return order;
  }

  getOrder(orderId) {
    this.cleanupExpiredOrders();
    return this.pendingOrders.get(orderId) || null;
  }

  findOrderByExternalId(externalId) {
    if (!externalId) {
      return null;
    }
    this.cleanupExpiredOrders();
    for (const order of this.pendingOrders.values()) {
      if (order.externalId === String(externalId) || order.orderId === String(externalId)) {
        return order;
      }
    }
    return null;
  }

  pushFeed(entry) {
    this.feed.unshift(entry);
    if (this.feed.length > MAX_FEED_ITEMS) {
      this.feed.length = MAX_FEED_ITEMS;
    }
  }

  updateHallOfShame(nickname, amount, timestamp) {
    const key = nickname.toLowerCase();
    const existing = this.hallOfShame.find((row) => row.nickname.toLowerCase() === key);
    if (existing) {
      existing.nickname = nickname;
      existing.sabotages += 1;
      existing.totalSpent += amount;
      existing.lastSabotageAt = timestamp;
    } else {
      this.hallOfShame.push({
        nickname,
        sabotages: 1,
        totalSpent: amount,
        lastSabotageAt: timestamp,
      });
    }
    this.hallOfShame.sort((a, b) => {
      if (b.totalSpent !== a.totalSpent) return b.totalSpent - a.totalSpent;
      return new Date(b.lastSabotageAt).getTime() - new Date(a.lastSabotageAt).getTime();
    });
    if (this.hallOfShame.length > MAX_LEADERBOARD_ITEMS) {
      this.hallOfShame.length = MAX_LEADERBOARD_ITEMS;
    }
  }

  updateHallOfSaviors(nickname, amount, timestamp) {
    const key = nickname.toLowerCase();
    const existing = this.hallOfSaviors.find((row) => row.nickname.toLowerCase() === key);
    if (existing) {
      existing.nickname = nickname;
      existing.saves += 1;
      existing.totalSpent += amount;
      existing.lastSavedAt = timestamp;
    } else {
      this.hallOfSaviors.push({
        nickname,
        saves: 1,
        totalSpent: amount,
        lastSavedAt: timestamp,
      });
    }
    this.hallOfSaviors.sort((a, b) => {
      if (b.saves !== a.saves) return b.saves - a.saves;
      return new Date(b.lastSavedAt).getTime() - new Date(a.lastSavedAt).getTime();
    });
    if (this.hallOfSaviors.length > MAX_LEADERBOARD_ITEMS) {
      this.hallOfSaviors.length = MAX_LEADERBOARD_ITEMS;
    }
  }

  applySabotage({ nickname, effectId, amount = PRICES.sabotage, network = 'DEV' }) {
    const effect = EFFECTS[effectId];
    if (!effect) {
      throw new Error(`Unknown sabotage effect: ${effectId}`);
    }

    const timestamp = new Date().toISOString();
    this.activeEffects[effectId] = (this.activeEffects[effectId] || 0) + 1;

    if (effectId === 'emoji_storm') {
      this.emojiCount = Math.min(MAX_EMOJIS, this.emojiCount + EMOJIS_PER_STORM);
      this.emojiBurstNonce += 1;
    }

    this.chaosLevel = computeChaosLevel(this.activeEffects);
    this.totalRuined += amount;
    this.totalSabotages += 1;
    this.updateHallOfShame(nickname, amount, timestamp);

    const event = {
      id: `evt_${crypto.randomBytes(6).toString('hex')}`,
      type: 'sabotage',
      nickname,
      effectId,
      effectName: effect.name,
      stackCount: this.activeEffects[effectId],
      amount,
      network,
      message: `${nickname} paid $${amount} to ${effect.feedVerb}!`,
      timestamp,
    };

    this.pushFeed(event);
    scheduleSaveState(() => this.toSnapshot());
    return event;
  }

  applyNuke({ nickname, amount = PRICES.nuke, network = 'DEV' }) {
    const timestamp = new Date().toISOString();
    const chaosCleared = this.chaosLevel;

    this.activeEffects = createEmptyActiveEffects();
    this.emojiCount = 0;
    this.chaosLevel = 0;
    this.totalRuined += amount;
    this.totalNukes += 1;

    this.currentSavior = {
      nickname,
      timestamp,
      chaosCleared,
      totalRuinedAtSave: this.totalRuined,
    };

    this.updateHallOfSaviors(nickname, amount, timestamp);

    const event = {
      id: `evt_${crypto.randomBytes(6).toString('hex')}`,
      type: 'nuke',
      nickname,
      chaosCleared,
      amount,
      network,
      message: `${nickname} paid $${amount} to Nuke & Save the website!`,
      timestamp,
    };

    this.pushFeed(event);
    scheduleSaveState(() => this.toSnapshot());
    return event;
  }

  fulfillOrder(orderId, meta = {}) {
    const order = this.pendingOrders.get(orderId);
    if (!order) {
      return { found: false, alreadyProcessed: false, event: null };
    }
    if (this.processedOrders.has(orderId) || order.status === 'paid') {
      return { found: true, alreadyProcessed: true, event: null, order };
    }

    this.processedOrders.add(orderId);
    order.status = 'paid';
    order.paidAt = new Date().toISOString();

    const network = meta.network || order.network;
    const event =
      order.tier === 'nuke'
        ? this.applyNuke({ nickname: order.nickname, amount: order.amountUsd, network })
        : this.applySabotage({
            nickname: order.nickname,
            effectId: order.effectId,
            amount: order.amountUsd,
            network,
          });

    return { found: true, alreadyProcessed: false, event, order };
  }
}

export const chaosStore = new ChaosStore();
