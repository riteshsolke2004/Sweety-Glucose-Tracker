import Redis from 'ioredis';
import { env } from './env.js';

let cacheClient = null;
let lastErrorLoggedAt = 0;
let isClosing = false;

const logRedisErrorThrottled = (message) => {
  if (isClosing) {
    return;
  }
  const now = Date.now();
  if (now - lastErrorLoggedAt > 30000) {
    lastErrorLoggedAt = now;
    console.warn(`[Redis] ${message}`);
  }
};

export const isRedisEnabled = () => {
  const flag = process.env.REDIS_ENABLED;
  if (flag !== undefined && flag !== '') {
    if (flag.toLowerCase() === 'false') {
      return false;
    }
    if (env.isProduction && !process.env.REDIS_URL) {
      return false;
    }
    return true;
  }
  return env.redisEnabled;
};

export const getRedisUrl = () => process.env.REDIS_URL || env.redisUrl;

/**
 * Creates a dedicated Redis connection for BullMQ (requires maxRetriesPerRequest: null).
 */
export const createBullMqRedisConnection = () => {
  const client = new Redis(getRedisUrl(), {
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    lazyConnect: true,
    retryStrategy: (times) => (times > 5 ? null : Math.min(times * 500, 3000)),
  });

  client.on('error', (error) => {
    logRedisErrorThrottled(`BullMQ connection error: ${error.message}`);
  });

  return client;
};

/**
 * Returns a shared, resilient Redis client for report caching.
 * Returns null when caching is disabled.
 */
export const getRedisClient = () => {
  if (!isRedisEnabled()) {
    return null;
  }

  if (cacheClient) {
    return cacheClient;
  }

  isClosing = false;
  cacheClient = new Redis(getRedisUrl(), {
    lazyConnect: true,
    maxRetriesPerRequest: 1,
    connectTimeout: 2000,
    enableOfflineQueue: false,
    retryStrategy: (times) => (times > 3 ? null : Math.min(times * 500, 2000)),
  });

  cacheClient.on('error', (error) => {
    logRedisErrorThrottled(`Cache connection error: ${error.message}`);
  });

  return cacheClient;
};

export const ensureRedisConnected = async () => {
  const client = getRedisClient();
  if (!client) {
    return null;
  }

  if (client.status === 'ready') {
    return client;
  }

  if (client.status === 'wait') {
    try {
      await client.connect();
    } catch {
      return null;
    }
  }

  return client.status === 'ready' ? client : null;
};

export const closeRedisConnection = async () => {
  if (cacheClient) {
    const client = cacheClient;
    cacheClient = null;
    isClosing = true;
    try {
      await client.quit();
    } catch {
      client.disconnect();
    } finally {
      isClosing = false;
    }
  }
};
