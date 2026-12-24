import dotenv from 'dotenv';

dotenv.config();

const parseOrigins = (raw) => {
  if (!raw || typeof raw !== 'string') {
    return ['http://localhost:5173'];
  }
  return raw
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
};

export const CONFIG = {
  port: Number(process.env.PORT) || 4000,
  nodeEnv: process.env.NODE_ENV || 'development',
  allowedOrigins: parseOrigins(process.env.CLIENT_ORIGIN),
  publicApiUrl: (process.env.PUBLIC_API_URL || 'http://localhost:4000').replace(/\/+$/, ''),
  publicClientUrl: (process.env.PUBLIC_CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, ''),
  allowDevSimulation: String(process.env.ALLOW_DEV_SIMULATION ?? 'true').toLowerCase() === 'true',
  enableJsonPersistence: String(process.env.ENABLE_JSON_PERSISTENCE ?? 'true').toLowerCase() === 'true',
  paymentProvider: (process.env.PAYMENT_PROVIDER || 'mock').toLowerCase(),
  oxapayMerchantApiKey: process.env.OXAPAY_MERCHANT_API_KEY || '',
  cryptomusMerchantId: process.env.CRYPTOMUS_MERCHANT_ID || '',
  cryptomusApiKey: process.env.CRYPTOMUS_API_KEY || '',
};

export const PRICES = {
  sabotage: 1,
  nuke: 5,
};

export const MAX_EMOJIS = 120;
export const EMOJIS_PER_STORM = 20;
export const MAX_FEED_ITEMS = 40;
export const MAX_LEADERBOARD_ITEMS = 20;
export const ORDER_TTL_MS = 30 * 60 * 1000;

export const EFFECTS = {
  upside_down: {
    id: 'upside_down',
    name: 'Upside Down',
    feedVerb: 'Flip the Page',
    price: PRICES.sabotage,
  },
  earthquake: {
    id: 'earthquake',
    name: 'Earthquake',
    feedVerb: 'Trigger an Earthquake',
    price: PRICES.sabotage,
  },
  duck_quack: {
    id: 'duck_quack',
    name: 'Duck Quack Clicks',
    feedVerb: 'Unleash Duck Quacks',
    price: PRICES.sabotage,
  },
  emoji_storm: {
    id: 'emoji_storm',
    name: 'Emoji Storm',
    feedVerb: 'Summon an Emoji Storm',
    price: PRICES.sabotage,
  },
  unreadable_font: {
    id: 'unreadable_font',
    name: 'Unreadable Font',
    feedVerb: 'Corrupt the Typography',
    price: PRICES.sabotage,
  },
  deep_fry: {
    id: 'deep_fry',
    name: 'Invert & Deep Fry',
    feedVerb: 'Deep Fry the Website',
    price: PRICES.sabotage,
  },
};

export const EFFECT_IDS = Object.keys(EFFECTS);

export const SUPPORTED_NETWORKS = {
  TON: {
    id: 'TON',
    name: 'TON',
    currency: 'USDT',
    currencyLabel: 'USDT (TON)',
    feeHint: '~$0.01 fee',
    speedHint: '~5 sec',
    oxapayNetwork: 'TON',
    cryptomusNetwork: 'TON',
    // Demo-only placeholder address used exclusively in mock/dev invoice mode.
    demoAddress: 'EQC-demo-break-this-website-ton-usdt-wallet-0001',
  },
  SOL: {
    id: 'SOL',
    name: 'Solana',
    currency: 'USDC',
    currencyLabel: 'USDC (Solana)',
    feeHint: '<$0.01 fee',
    speedHint: '~2 sec',
    oxapayNetwork: 'SOL',
    cryptomusNetwork: 'SOL',
    demoAddress: 'So1anaDemoBreakThisWebsiteUSDCwa11et111111111',
  },
  POLYGON: {
    id: 'POLYGON',
    name: 'Polygon',
    currency: 'USDT',
    currencyLabel: 'USDT (Polygon)',
    feeHint: '~$0.01 fee',
    speedHint: '~4 sec',
    oxapayNetwork: 'POL',
    cryptomusNetwork: 'POLYGON',
    demoAddress: '0xDE0000000000000000000000000000000000CAFE',
  },
};

export const NETWORK_IDS = Object.keys(SUPPORTED_NETWORKS);
