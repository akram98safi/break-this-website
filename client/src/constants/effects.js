export const MAX_EMOJIS = 120;
export const EMOJIS_PER_STORM = 20;
export const STORM_EMOJIS = ['🤡', '🔥', '🦆', '💀', '💩'];

export const SABOTAGE_EFFECTS = [
  {
    id: 'upside_down',
    name: 'Upside Down',
    feedVerb: 'Flip the Page',
    emoji: '🙃',
    tagline: 'Rotates the entire website 180° for everyone.',
    price: 1,
  },
  {
    id: 'earthquake',
    name: 'Earthquake',
    feedVerb: 'Trigger an Earthquake',
    emoji: '🌋',
    tagline: 'Continuous escalating screen-shake across every tab.',
    price: 1,
  },
  {
    id: 'duck_quack',
    name: 'Duck Quack Clicks',
    feedVerb: 'Unleash Duck Quacks',
    emoji: '🦆',
    tagline: 'Every click anywhere plays a synthesized duck quack.',
    price: 1,
  },
  {
    id: 'emoji_storm',
    name: 'Emoji Storm',
    feedVerb: 'Summon an Emoji Storm',
    emoji: '🤡',
    tagline: 'Spawns 20 physics-bouncing emojis (max 120 on screen).',
    price: 1,
  },
  {
    id: 'unreadable_font',
    name: 'Unreadable Font',
    feedVerb: 'Corrupt the Typography',
    emoji: '🕂',
    tagline: 'Replaces crisp gallery type with chaotic glitch fonts.',
    price: 1,
  },
  {
    id: 'deep_fry',
    name: 'Invert & Deep Fry',
    feedVerb: 'Deep Fry the Website',
    emoji: '☢️',
    tagline: 'Inverts colors with extreme contrast & hue rotation.',
    price: 1,
  },
];

export const EFFECT_BY_ID = SABOTAGE_EFFECTS.reduce((acc, item) => {
  acc[item.id] = item;
  return acc;
}, {});

export const CRYPTO_NETWORKS = [
  {
    id: 'TON',
    name: 'TON',
    currencyLabel: 'USDT (TON)',
    feeHint: '~$0.01 fee',
    speedHint: '~5s finality',
  },
  {
    id: 'SOL',
    name: 'Solana',
    currencyLabel: 'USDC (Solana)',
    feeHint: '<$0.01 fee',
    speedHint: '~2s finality',
  },
  {
    id: 'POLYGON',
    name: 'Polygon',
    currencyLabel: 'USDT (Polygon)',
    feeHint: '~$0.01 fee',
    speedHint: '~4s finality',
  },
];

export const formatRelativeTime = (isoString) => {
  if (!isoString) return 'just now';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(isoString).getTime()) / 1000));
  if (diffSec < 5) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
};
