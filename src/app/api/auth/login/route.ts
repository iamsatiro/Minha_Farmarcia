import { NextResponse } from "next/server";
import { z } from "zod";
import { getEnv } from "@/lib/env";
import { logger } from "@/lib/logger";
import { constantTimeEquals } from "@/lib/auth/password";
import { extractClientIp, loginRateLimiter } from "@/lib/auth/rate-limit";
import {
  buildSessionCookieAttributes,
  createSessionToken,
} from "@/lib/auth/session";

export const runtime = "nodejs";

const loginSchema = z.object({
  password: z.string().min(1, "Informe a senha."),
});

const FAIL_DELAY_MS = 200;

export async function POST(request: Request) {
  const env = getEnv();
  const ip = extractClientIp(request.headers, env.trustProxy);

  const preCheck = loginRateLimiter.check(ip);
  if (!preCheck.allowed) {
    logger.warn({ event: "auth_login_rate_limited", ip });
    return NextResponse.json(
      { error: "rate_limited", retryAfterSeconds: preCheck.retryAfterSeconds },
      {
        status: 429,
        headers: { "Retry-After": String(preCheck.retryAfterSeconds) },
      }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "invalid_request", message: "Informe a senha." },
      { status: 400 }
    );
  }

  const parsed = loginSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid_request", message: "Informe a senha." },
      { status: 400 }
    );
  }

  const ok = constantTimeEquals(parsed.data.password, env.appPassword);
  if (!ok) {
    await new Promise((resolve) => setTimeout(resolve, FAIL_DELAY_MS));
    const afterFailure = loginRateLimiter.recordFailure(ip);
    logger.warn({
      event: "auth_login_failed",
      ip,
      remainingAttempts: afterFailure.remainingAttempts,
    });

    if (!afterFailure.allowed) {
      return NextResponse.json(
        {
          error: "rate_limited",
          retryAfterSeconds: afterFailure.retryAfterSeconds,
        },
        {
          status: 429,
          headers: { "Retry-After": String(afterFailure.retryAfterSeconds) },
        }
      );
    }

    return NextResponse.json(
      { error: "invalid_credentials", message: "Senha inválida." },
      { status: 401 }
    );
  }

  loginRateLimiter.reset(ip);
  const { token, maxAgeSeconds, expiresAt } = await createSessionToken(
    env.sessionSecret,
    env.sessionMaxAgeDays
  );

  const response = NextResponse.json({ ok: true, expiresAt });
  response.cookies.set({
    ...buildSessionCookieAttributes(maxAgeSeconds, env.cookieSecure),
    value: token,
  });

  logger.info({ event: "auth_login_success", ip });
  return response;
}
