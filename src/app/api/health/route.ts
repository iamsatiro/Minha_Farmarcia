import { NextResponse } from "next/server";
import { checkDatabaseHealth } from "@/lib/db";
import { APP_VERSION } from "@/lib/backup/json";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const dbOk = await checkDatabaseHealth();
  if (!dbOk) {
    return NextResponse.json(
      { status: "error", db: "disconnected", version: APP_VERSION },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    { status: "ok", db: "connected", version: APP_VERSION },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}
