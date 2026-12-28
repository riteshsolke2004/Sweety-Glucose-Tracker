import dotenv from 'dotenv';

dotenv.config();

const parsePositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) || parsed <= 0 ? fallback : parsed;
};

const parseSameSite = (value) => {
  const normalized = (value || 'lax').toLowerCase();
  if (['strict', 'lax', 'none'].includes(normalized)) {
    return normalized;
  }
  return 'lax';
};

const parseBoolean = (value, fallback) => {
  if (value === undefined || value === '') {
    return fallback;
  }
  if (value.toLowerCase() === 'true') {
    return true;
  }
  if (value.toLowerCase() === 'false') {
    return false;
  }
  return fallback;
};

const nodeEnv = process.env.NODE_ENV || 'development';
const hasRedisUrl = Boolean(process.env.REDIS_URL);
const cookieSameSite = parseSameSite(process.env.COOKIE_SAME_SITE);
const cookieSecure =
  cookieSameSite === 'none'
    ? true
    : parseBoolean(process.env.COOKIE_SECURE, nodeEnv === 'production');

// In production, disable Redis automatically unless REDIS_URL is configured
const redisEnabled =
  nodeEnv === 'production'
    ? parseBoolean(process.env.REDIS_ENABLED, hasRedisUrl) && hasRedisUrl
    : parseBoolean(process.env.REDIS_ENABLED, true);

export const env = {
  nodeEnv,
  isProduction: nodeEnv === 'production',
  port: parsePositiveInt(process.env.PORT, 5000),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  databaseUrl: process.env.DATABASE_URL || '',
  appTimezone: process.env.APP_TIMEZONE || 'Asia/Kolkata',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  jwtCookieName: process.env.JWT_COOKIE_NAME || 'sweety_token',
  cookieSameSite,
  cookieSecure,
  bcryptSaltRounds: parsePositiveInt(process.env.BCRYPT_SALT_ROUNDS, 10),
  groqApiKey: process.env.GROQ_API_KEY || '',
  groqModel: process.env.GROQ_MODEL || 'openai/gpt-oss-120b',
  groqApiUrl:
    process.env.GROQ_API_URL || 'https://api.groq.com/openai/v1/chat/completions',
  redisEnabled,
  redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
  reportCacheTtlSeconds: parsePositiveInt(process.env.REPORT_CACHE_TTL_SECONDS, 300),
  bullmqEnabled:
    redisEnabled && parseBoolean(process.env.BULLMQ_ENABLED, nodeEnv !== 'test'),
  reminderCron: process.env.REMINDER_CRON || '0 20 * * *',
};
