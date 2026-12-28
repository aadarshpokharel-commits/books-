/**
 * Sliding-window in-memory rate limiter for admin authentication endpoints.
 * For multi-region serverless deployments, swap the backing Map for Upstash Redis.
 */
interface BucketEntry {
  attempts: number[];
  lockedUntil?: number;
}

const buckets = new Map<string, BucketEntry>();
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes lockout after max failed attempts

function cleanup(now: number) {
  if (buckets.size < 500) return;
  for (const [key, entry] of buckets.entries()) {
    const fresh = entry.attempts.filter((t) => now - t < WINDOW_MS);
    if (fresh.length === 0 && (!entry.lockedUntil || entry.lockedUntil < now)) {
      buckets.delete(key);
    }
  }
}

export function checkLoginRateLimit(key: string): {
  allowed: boolean;
  retryAfterSeconds: number;
  remaining: number;
} {
  const now = Date.now();
  cleanup(now);
  const entry = buckets.get(key);
  if (!entry) {
    return { allowed: true, retryAfterSeconds: 0, remaining: MAX_ATTEMPTS };
  }
  if (entry.lockedUntil && entry.lockedUntil > now) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((entry.lockedUntil - now) / 1000),
      remaining: 0,
    };
  }
  const fresh = entry.attempts.filter((t) => now - t < WINDOW_MS);
  entry.attempts = fresh;
  if (fresh.length >= MAX_ATTEMPTS) {
    entry.lockedUntil = now + LOCKOUT_MS;
    buckets.set(key, entry);
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil(LOCKOUT_MS / 1000),
      remaining: 0,
    };
  }
  return {
    allowed: true,
    retryAfterSeconds: 0,
    remaining: Math.max(0, MAX_ATTEMPTS - fresh.length),
  };
}

export function recordFailedLoginAttempt(key: string): void {
  const now = Date.now();
  const entry = buckets.get(key) || { attempts: [] };
  entry.attempts = [...entry.attempts.filter((t) => now - t < WINDOW_MS), now];
  if (entry.attempts.length >= MAX_ATTEMPTS) {
    entry.lockedUntil = now + LOCKOUT_MS;
  }
  buckets.set(key, entry);
}

export function clearLoginRateLimit(key: string): void {
  buckets.delete(key);
}
