/**
 * In-memory JWT revocation store keyed by token ID (`jti`).
 * Automatically prunes expired entries on read/write.
 *
 * Note: Suitable for single-instance deployments. For multi-instance
 * production scaling, replace with a shared store such as Redis or a
 * dedicated PostgreSQL table.
 */
const revokedTokens = new Map();

const pruneExpiredTokens = (nowMs = Date.now()) => {
  for (const [jti, expiresAtMs] of revokedTokens.entries()) {
    if (expiresAtMs <= nowMs) {
      revokedTokens.delete(jti);
    }
  }
};

export const revokeToken = (jti, expSeconds) => {
  if (!jti) {
    return;
  }

  const nowMs = Date.now();
  pruneExpiredTokens(nowMs);

  const expiresAtMs =
    typeof expSeconds === 'number' ? expSeconds * 1000 : nowMs + 7 * 24 * 60 * 60 * 1000;

  if (expiresAtMs > nowMs) {
    revokedTokens.set(jti, expiresAtMs);
  }
};

export const isTokenRevoked = (jti) => {
  if (!jti) {
    return false;
  }

  const nowMs = Date.now();
  pruneExpiredTokens(nowMs);

  const expiresAtMs = revokedTokens.get(jti);
  if (!expiresAtMs) {
    return false;
  }

  return expiresAtMs > nowMs;
};

export const clearRevokedTokens = () => {
  revokedTokens.clear();
};
