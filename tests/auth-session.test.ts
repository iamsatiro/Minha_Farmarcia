import { describe, expect, it } from "vitest";
import {
  buildClearSessionCookieAttributes,
  buildSessionCookieAttributes,
  createSessionToken,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/lib/auth/session";

const SECRET = "unit-test-session-secret-0123456789abcdef";

describe("auth/session (Web Crypto HMAC-SHA256)", () => {
  it("creates and verifies a valid session token within maxAgeDays", async () => {
    const now = Date.UTC(2026, 11, 22, 12, 0, 0);
    const { token, maxAgeSeconds, expiresAt } = await createSessionToken(
      SECRET,
      30,
      now
    );

    expect(maxAgeSeconds).toBe(30 * 86400);
    expect(token.startsWith("v1.")).toBe(true);

    const check = await verifySessionToken(token, SECRET, now + 60_000);
    expect(check.valid).toBe(true);
    expect(check.expiresAt).toBe(expiresAt);
  });

  it("rejects an expired token", async () => {
    const now = Date.UTC(2026, 11, 22, 12, 0, 0);
    const { token } = await createSessionToken(SECRET, 1, now);
    const afterExpiry = now + 2 * 86400 * 1000;

    const check = await verifySessionToken(token, SECRET, afterExpiry);
    expect(check.valid).toBe(false);
  });

  it("rejects a tampered signature or wrong secret", async () => {
    const now = Date.UTC(2026, 11, 22, 12, 0, 0);
    const { token } = await createSessionToken(SECRET, 30, now);
    const tampered = `${token.slice(0, -1)}${token.endsWith("A") ? "B" : "A"}`;

    expect((await verifySessionToken(tampered, SECRET, now)).valid).toBe(false);
    expect((await verifySessionToken(token, "other-secret", now)).valid).toBe(
      false
    );
    expect((await verifySessionToken("invalid", SECRET, now)).valid).toBe(false);
  });

  it("respects COOKIE_SECURE flag and builds logout cookie attributes", () => {
    const httpCookie = buildSessionCookieAttributes(2592000, false);
    expect(httpCookie).toEqual({
      name: SESSION_COOKIE_NAME,
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 2592000,
      secure: false,
    });

    const httpsCookie = buildSessionCookieAttributes(2592000, true);
    expect(httpsCookie.secure).toBe(true);

    const cleared = buildClearSessionCookieAttributes(true);
    expect(cleared.maxAge).toBe(0);
    expect(cleared.secure).toBe(true);
    expect(cleared.httpOnly).toBe(true);
  });
});
