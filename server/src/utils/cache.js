import { ensureRedisConnected } from '../config/redis.js';
import { env } from '../config/env.js';

const REPORT_CACHE_PREFIX = 'sweety:reports';

export const buildReportCacheKey = (userId, kind, ...parts) =>
  [REPORT_CACHE_PREFIX, userId, kind, ...parts].join(':');

export const getCachedJson = async (key) => {
  try {
    const client = await ensureRedisConnected();
    if (!client) {
      return null;
    }

    const raw = await client.get(key);
    if (!raw) {
      return null;
    }

    return JSON.parse(raw);
  } catch {
    // Graceful degradation: fall back to PostgreSQL if cache read fails
    return null;
  }
};

export const setCachedJson = async (
  key,
  value,
  ttlSeconds = env.reportCacheTtlSeconds
) => {
  try {
    const client = await ensureRedisConnected();
    if (!client) {
      return false;
    }

    await client.set(key, JSON.stringify(value), 'EX', ttlSeconds);
    return true;
  } catch {
    return false;
  }
};

/**
 * Clears all cached report and trend entries for a single user using non-blocking SCAN.
 */
export const invalidateUserReportCache = async (userId) => {
  try {
    const client = await ensureRedisConnected();
    if (!client) {
      return 0;
    }

    const pattern = `${REPORT_CACHE_PREFIX}:${userId}:*`;
    let cursor = '0';
    let deletedCount = 0;

    do {
      const [nextCursor, keys] = await client.scan(
        cursor,
        'MATCH',
        pattern,
        'COUNT',
        100
      );
      cursor = nextCursor;

      if (keys.length > 0) {
        deletedCount += await client.del(...keys);
      }
    } while (cursor !== '0');

    return deletedCount;
  } catch {
    return 0;
  }
};
