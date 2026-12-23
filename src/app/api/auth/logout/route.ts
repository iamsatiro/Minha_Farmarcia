import { NextResponse } from "next/server";
import { getEnv } from "@/lib/env";
import { buildClearSessionCookieAttributes } from "@/lib/auth/session";

export const runtime = "nodejs";

export async function POST() {
  const env = getEnv();
  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    ...buildClearSessionCookieAttributes(env.cookieSecure),
    value: "",
  });
  return response;
}
