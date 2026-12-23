const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const BLOCK_MS = 15 * 60 * 1000;

interface AttemptRecord {
  failures: number[];
  blockedUntil: number;
}

export interface RateLimitStatus {
  allowed: boolean;
  retryAfterSeconds: number;
  remainingAttempts: number;
}

export class LoginRateLimiter {
  private readonly store = new Map<string, AttemptRecord>();

  check(ip: string, nowMs: number = Date.now()): RateLimitStatus {
    const key = ip || "local";
    const record = this.store.get(key);
    if (!record) {
      return {
        allowed: true,
        retryAfterSeconds: 0,
        remainingAttempts: MAX_ATTEMPTS,
      };
    }

    if (record.blockedUntil > nowMs) {
      return {
        allowed: false,
        retryAfterSeconds: Math.ceil((record.blockedUntil - nowMs) / 1000),
        remainingAttempts: 0,
      };
    }

    record.failures = record.failures.filter((ts) => nowMs - ts < WINDOW_MS);
    if (record.failures.length === 0) {
      this.store.delete(key);
      return {
        allowed: true,
        retryAfterSeconds: 0,
        remainingAttempts: MAX_ATTEMPTS,
      };
    }

    return {
      allowed: true,
      retryAfterSeconds: 0,
      remainingAttempts: Math.max(0, MAX_ATTEMPTS - record.failures.length),
    };
  }

  recordFailure(ip: string, nowMs: number = Date.now()): RateLimitStatus {
    const key = ip || "local";
    const record = this.store.get(key) ?? { failures: [], blockedUntil: 0 };

    if (record.blockedUntil > nowMs) {
      return {
        allowed: false,
        retryAfterSeconds: Math.ceil((record.blockedUntil - nowMs) / 1000),
        remainingAttempts: 0,
      };
    }

    record.failures = record.failures.filter((ts) => nowMs - ts < WINDOW_MS);
    record.failures.push(nowMs);

    if (record.failures.length >= MAX_ATTEMPTS) {
      record.blockedUntil = nowMs + BLOCK_MS;
      record.failures = [];
      this.store.set(key, record);
      return {
        allowed: false,
        retryAfterSeconds: Math.ceil(BLOCK_MS / 1000),
        remainingAttempts: 0,
      };
    }

    this.store.set(key, record);
    return {
      allowed: true,
      retryAfterSeconds: 0,
      remainingAttempts: MAX_ATTEMPTS - record.failures.length,
    };
  }

  reset(ip: string): void {
    this.store.delete(ip || "local");
  }

  clearAll(): void {
    this.store.clear();
  }
}

export const loginRateLimiter = new LoginRateLimiter();

export function extractClientIp(
  headers: Headers,
  trustProxy: boolean
): string {
  if (!trustProxy) return "local";
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = headers.get("x-real-ip")?.trim();
  return realIp || "local";
}
