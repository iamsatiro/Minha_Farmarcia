import { NextRequest, NextResponse } from "next/server";
import { hasValidHumanSession } from "@/lib/ai/auth-guard";
import { getAiStatusSummary } from "@/lib/ai/extract-service";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const authorized = await hasValidHumanSession(req);
  if (!authorized) {
    return NextResponse.json(
      { error: "Sessão humana obrigatória para acessar recursos de IA." },
      { status: 401 }
    );
  }

  try {
    const summary = await getAiStatusSummary();
    return NextResponse.json(summary, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    logger.error({
      event: "ai_status_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Erro ao consultar status da Gemini API." },
      { status: 503 }
    );
  }
}
