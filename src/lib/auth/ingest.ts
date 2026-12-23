import "server-only";
import { getEnv } from "@/lib/env";
import { constantTimeEquals } from "./password";
import { SESSION_COOKIE_NAME, verifySessionToken } from "./session";

export interface IngestAuthResult {
  authorized: boolean;
  method?: "session" | "ingest_token";
}

function readCookieFromHeader(
  cookieHeader: string | null,
  cookieName: string
): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const [rawName, ...rest] = part.trim().split("=");
    if (rawName === cookieName) {
      return decodeURIComponent(rest.join("="));
    }
  }
  return null;
}

export async function verifyIngestAuth(
  request: Request
): Promise<IngestAuthResult> {
  const env = getEnv();

  // Check path scope strictly: INGEST_API_TOKEN is valid ONLY under /api/ingest/*
  const pathname = new URL(request.url).pathname;
  const isIngestRoute = pathname === "/api/ingest" || pathname.startsWith("/api/ingest/");

  const cookieToken = readCookieFromHeader(
    request.headers.get("cookie"),
    SESSION_COOKIE_NAME
  );
  if (cookieToken) {
    const session = await verifySessionToken(cookieToken, env.sessionSecret);
    if (session.valid) {
      return { authorized: true, method: "session" };
    }
  }

  if (!isIngestRoute || !env.ingestApiToken) {
    return { authorized: false };
  }

  const authHeader = request.headers.get("authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return { authorized: false };
  }

  const token = authHeader.slice("Bearer ".length).trim();
  if (constantTimeEquals(token, env.ingestApiToken)) {
    return { authorized: true, method: "ingest_token" };
  }

  return { authorized: false };
}
