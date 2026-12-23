import { describe, expect, it } from "vitest";
import { extractClientIp, LoginRateLimiter } from "@/lib/auth/rate-limit";

describe("auth/rate-limit", () => {
  it("blocks an IP for 15 minutes after 5 failed attempts in the window", () => {
    const limiter = new LoginRateLimiter();
    const base = 1_700_000_000_000;

    for (let i = 1; i <= 4; i++) {
      const res = limiter.recordFailure("10.0.0.10", base + i * 1000);
      expect(res.allowed).toBe(true);
      expect(res.remainingAttempts).toBe(5 - i);
    }

    const fifth = limiter.recordFailure("10.0.0.10", base + 5000);
    expect(fifth.allowed).toBe(false);
    expect(fifth.retryAfterSeconds).toBe(900);

    const whileBlocked = limiter.check("10.0.0.10", base + 60_000);
    expect(whileBlocked.allowed).toBe(false);
    expect(whileBlocked.retryAfterSeconds).toBeGreaterThan(800);

    // Independent IP remains unaffected
    expect(limiter.check("10.0.0.11", base + 60_000).allowed).toBe(true);

    // After 15 minutes block expires
    expect(limiter.check("10.0.0.10", base + 5000 + 900_001).allowed).toBe(true);
  });

  it("resets attempts after a valid login", () => {
    const limiter = new LoginRateLimiter();
    const base = 1_700_000_000_000;

    limiter.recordFailure("10.0.0.10", base);
    limiter.recordFailure("10.0.0.10", base + 1000);
    limiter.reset("10.0.0.10");

    const status = limiter.check("10.0.0.10", base + 2000);
    expect(status.allowed).toBe(true);
    expect(status.remainingAttempts).toBe(5);
  });

  it("trusts x-forwarded-for only when TRUST_PROXY is true", () => {
    const headers = new Headers({ "x-forwarded-for": "203.0.113.5, 10.0.0.1" });
    expect(extractClientIp(headers, false)).toBe("local");
    expect(extractClientIp(headers, true)).toBe("203.0.113.5");
  });
});
