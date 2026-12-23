import { afterEach, describe, expect, it } from "vitest";
import { resetEnvCacheForTests, validateEnv } from "@/lib/env";
import { constantTimeEquals } from "@/lib/auth/password";
import { verifyIngestAuth } from "@/lib/auth/ingest";
import { createSessionToken, SESSION_COOKIE_NAME } from "@/lib/auth/session";

const originalEnv = { ...process.env };

afterEach(() => {
  process.env = { ...originalEnv };
  resetEnvCacheForTests();
});

describe("env validation & ingest auth isolation", () => {
  it("fails fast in production when APP_PASSWORD or SESSION_SECRET are missing", () => {
    expect(() =>
      validateEnv({ NODE_ENV: "production" } as NodeJS.ProcessEnv)
    ).toThrow(/APP_PASSWORD, SESSION_SECRET/);

    expect(() =>
      validateEnv({
        NODE_ENV: "production",
        APP_PASSWORD: "secret-password",
      } as NodeJS.ProcessEnv)
    ).toThrow(/SESSION_SECRET/);
  });

  it("parses COOKIE_SECURE=false as default and true when explicitly set", () => {
    const def = validateEnv({
      NODE_ENV: "production",
      APP_PASSWORD: "pw",
      SESSION_SECRET: "ss",
    } as NodeJS.ProcessEnv);
    expect(def.cookieSecure).toBe(false);
    expect(def.sessionMaxAgeDays).toBe(30);
    expect(def.ingestApiToken).toBeNull();

    const secure = validateEnv({
      NODE_ENV: "production",
      APP_PASSWORD: "pw",
      SESSION_SECRET: "ss",
      COOKIE_SECURE: "true",
      INGEST_API_TOKEN: "tok-123",
    } as NodeJS.ProcessEnv);
    expect(secure.cookieSecure).toBe(true);
    expect(secure.ingestApiToken).toBe("tok-123");
  });

  it("compares secrets in constant time", () => {
    expect(constantTimeEquals("abc123", "abc123")).toBe(true);
    expect(constantTimeEquals("abc123", "abc124")).toBe(false);
    expect(constantTimeEquals("short", "much-longer-secret")).toBe(false);
    expect(constantTimeEquals("", "non-empty")).toBe(false);
  });

  it("allows INGEST_API_TOKEN only on /api/ingest/* routes", async () => {
    process.env.APP_PASSWORD = "pw";
    process.env.SESSION_SECRET = "session-secret-for-tests";
    process.env.INGEST_API_TOKEN = "ingest-secret-xyz";
    resetEnvCacheForTests();

    const ingestReq = new Request("http://localhost:3000/api/ingest/quotes", {
      headers: { authorization: "Bearer ingest-secret-xyz" },
    });
    expect(await verifyIngestAuth(ingestReq)).toEqual({
      authorized: true,
      method: "ingest_token",
    });

    const configReq = new Request("http://localhost:3000/api/config", {
      headers: { authorization: "Bearer ingest-secret-xyz" },
    });
    expect(await verifyIngestAuth(configReq)).toEqual({ authorized: false });

    const wrongTokenReq = new Request("http://localhost:3000/api/ingest/quotes", {
      headers: { authorization: "Bearer wrong-token" },
    });
    expect(await verifyIngestAuth(wrongTokenReq)).toEqual({ authorized: false });

    const { token } = await createSessionToken(process.env.SESSION_SECRET, 1);
    const cookieReq = new Request("http://localhost:3000/api/ingest/quotes", {
      headers: { cookie: `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}` },
    });
    expect(await verifyIngestAuth(cookieReq)).toEqual({
      authorized: true,
      method: "session",
    });
  });
});
