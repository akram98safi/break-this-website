const MAX_NICKNAME_LENGTH = 20;

const URL_PATTERN =
  /(https?:\/\/|www\.|t\.me\/|discord\.gg\/|bit\.ly\/|tinyurl\.com\/|\b[a-z0-9-]+\.(com|net|org|io|xyz|gg|co|ru|cn|app|dev|site|shop|link|me|ai|tv|info|biz|top|click|vip|crypto|eth|sol)\b)/i;

const PROFANITY_LIST = [
  'fuck',
  'fucking',
  'fucker',
  'shit',
  'shitty',
  'bitch',
  'asshole',
  'cunt',
  'dick',
  'cock',
  'pussy',
  'bastard',
  'nigger',
  'nigga',
  'faggot',
  'retard',
  'whore',
  'slut',
  'nazi',
  'hitler',
  'kys',
];

const PROFANITY_PATTERN = new RegExp(`\\b(${PROFANITY_LIST.join('|')})\\b`, 'i');

// Strip HTML tags, control chars, and zero-width characters to keep UI and logs safe.
const stripUnsafeChars = (value) =>
  value
    .replace(/<[^>]*>/g, '')
    .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200D\uFEFF]/g, '')
    .replace(/[^\p{L}\p{N}\s._-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();

export const validateNickname = (raw) => {
  if (typeof raw !== 'string') {
    return { nickname: 'Anonymous', wasFiltered: false, reason: null };
  }

  const trimmedInput = raw.trim();
  if (!trimmedInput) {
    return { nickname: 'Anonymous', wasFiltered: false, reason: null };
  }

  if (URL_PATTERN.test(trimmedInput)) {
    return { nickname: 'Anonymous', wasFiltered: true, reason: 'url' };
  }

  const cleaned = stripUnsafeChars(trimmedInput).slice(0, MAX_NICKNAME_LENGTH).trim();
  if (!cleaned) {
    return { nickname: 'Anonymous', wasFiltered: true, reason: 'chars' };
  }

  if (URL_PATTERN.test(cleaned)) {
    return { nickname: 'Anonymous', wasFiltered: true, reason: 'url' };
  }

  if (PROFANITY_PATTERN.test(cleaned)) {
    return { nickname: 'Chaos Gremlin', wasFiltered: true, reason: 'profanity' };
  }

  return { nickname: cleaned, wasFiltered: false, reason: null };
};

export const sanitizeNickname = (raw) => validateNickname(raw).nickname;
