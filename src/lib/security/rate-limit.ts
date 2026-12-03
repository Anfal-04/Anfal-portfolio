interface RateBucket {
  timestamps: number[];
}

const globalForRateLimit = globalThis as unknown as {
  __portfolioRateBuckets?: Map<string, RateBucket>;
};

const buckets =
  globalForRateLimit.__portfolioRateBuckets ?? new Map<string, RateBucket>();
globalForRateLimit.__portfolioRateBuckets = buckets;

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAfterSeconds: number;
}

/**
 * Sliding-window per-key rate limiter for chat, contact, login, and uploads.
 */
export function checkRateLimit(
  namespace: string,
  identifier: string,
  maxRequests: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  const key = `${namespace}:${identifier}`;
  const existing = buckets.get(key) ?? { timestamps: [] };
  const cutoff = now - windowMs;

  existing.timestamps = existing.timestamps.filter((ts) => ts > cutoff);

  if (existing.timestamps.length >= maxRequests) {
    const oldest = existing.timestamps[0] ?? now;
    const resetAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + windowMs - now) / 1000)
    );
    buckets.set(key, existing);
    return {
      allowed: false,
      remaining: 0,
      resetAfterSeconds,
    };
  }

  existing.timestamps.push(now);
  buckets.set(key, existing);

  // Opportunistic cleanup to keep memory bounded
  if (buckets.size > 5000) {
    for (const [k, v] of buckets.entries()) {
      if (v.timestamps.length === 0 || (v.timestamps.at(-1) ?? 0) < now - 3600_000) {
        buckets.delete(k);
      }
    }
  }

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - existing.timestamps.length),
    resetAfterSeconds: Math.ceil(windowMs / 1000),
  };
}
