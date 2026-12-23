import "server-only";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/session";
import { getEnv } from "@/lib/env";

export async function hasValidHumanSession(req: NextRequest): Promise<boolean> {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return false;
  const env = getEnv();
  const result = await verifySessionToken(token, env.sessionSecret);
  return result.valid;
}
