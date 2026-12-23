import { NextResponse, type NextRequest } from "next/server";
import {
  buildClearSessionCookieAttributes,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/lib/auth/session";

const PUBLIC_PATHS = new Set([
  "/login",
  "/api/auth/login",
  "/api/auth/logout",
  "/api/health",
  "/manifest.webmanifest",
  "/sw.js",
  "/favicon.ico",
]);

function isPublicPath(pathname: string): boolean {
  if (PUBLIC_PATHS.has(pathname)) return true;
  if (
    pathname.startsWith("/icons/") ||
    pathname.startsWith("/_next/static/") ||
    pathname.startsWith("/_next/image/")
  ) {
    return true;
  }
  return false;
}

function isIngestPath(pathname: string): boolean {
  return pathname === "/api/ingest" || pathname.startsWith("/api/ingest/");
}

function getSessionSecretForMiddleware(): string {
  const secret = process.env.SESSION_SECRET?.trim() ?? "";
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") return "";
  return "dev-only-session-secret-change-me";
}

function isCookieSecure(): boolean {
  return process.env.COOKIE_SECURE === "true";
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isIngestPath(pathname)) {
    return NextResponse.next();
  }

  const secret = getSessionSecretForMiddleware();
  const cookieToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = secret
    ? await verifySessionToken(cookieToken, secret)
    : { valid: false };

  if (pathname === "/login") {
    if (session.valid) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return NextResponse.next();
  }

  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  if (session.valid) {
    return NextResponse.next();
  }

  const isApi = pathname.startsWith("/api/");
  const response = isApi
    ? NextResponse.json({ error: "unauthorized" }, { status: 401 })
    : NextResponse.redirect(new URL("/login", request.url));

  if (cookieToken) {
    response.cookies.set({
      ...buildClearSessionCookieAttributes(isCookieSecure()),
      value: "",
    });
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
