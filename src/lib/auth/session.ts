export const SESSION_COOKIE_NAME = "mf_session";
const TOKEN_VERSION = "v1";
const encoder = new TextEncoder();

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(input: string): Uint8Array | null {
  if (!/^[A-Za-z0-9_-]+$/.test(input)) return null;
  try {
    const pad = "=".repeat((4 - (input.length % 4)) % 4);
    const binary = atob(input.replace(/-/g, "+").replace(/_/g, "/") + pad);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  } catch {
    return null;
  }
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export interface SessionVerificationResult {
  valid: boolean;
  expiresAt?: string;
  expEpochSec?: number;
}

export async function createSessionToken(
  secret: string,
  maxAgeDays: number,
  nowMs: number = Date.now()
): Promise<{ token: string; maxAgeSeconds: number; expiresAt: string }> {
  const maxAgeSeconds = Math.max(60, Math.floor(maxAgeDays * 86400));
  const expEpochSec = Math.floor(nowMs / 1000) + maxAgeSeconds;
  const payload = `${TOKEN_VERSION}.${expEpochSec}`;
  const key = await importHmacKey(secret);
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  const sigEncoded = bytesToBase64Url(new Uint8Array(signature));

  return {
    token: `${payload}.${sigEncoded}`,
    maxAgeSeconds,
    expiresAt: new Date(expEpochSec * 1000).toISOString(),
  };
}

export async function verifySessionToken(
  token: string | undefined | null,
  secret: string,
  nowMs: number = Date.now()
): Promise<SessionVerificationResult> {
  if (!token || !secret) return { valid: false };
  const parts = token.split(".");
  if (parts.length !== 3) return { valid: false };

  const [version, expRaw, sigRaw] = parts;
  if (version !== TOKEN_VERSION) return { valid: false };
  if (!/^\d+$/.test(expRaw)) return { valid: false };

  const expEpochSec = Number.parseInt(expRaw, 10);
  if (!Number.isFinite(expEpochSec) || expEpochSec <= Math.floor(nowMs / 1000)) {
    return { valid: false };
  }

  const sigBytes = base64UrlToBytes(sigRaw);
  if (!sigBytes) return { valid: false };

  try {
    const key = await importHmacKey(secret);
    const payloadBytes = encoder.encode(`${version}.${expRaw}`);
    const sigCopy = new Uint8Array(sigBytes.byteLength);
    sigCopy.set(sigBytes);
    const ok = await crypto.subtle.verify("HMAC", key, sigCopy, payloadBytes);
    if (!ok) return { valid: false };
    return {
      valid: true,
      expEpochSec,
      expiresAt: new Date(expEpochSec * 1000).toISOString(),
    };
  } catch {
    return { valid: false };
  }
}

export function buildSessionCookieAttributes(
  maxAgeSeconds: number,
  cookieSecure: boolean
) {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: maxAgeSeconds,
    secure: cookieSecure,
  };
}

export function buildClearSessionCookieAttributes(cookieSecure: boolean) {
  return buildSessionCookieAttributes(0, cookieSecure);
}
