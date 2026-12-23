import { NextRequest, NextResponse } from "next/server";
import { hasValidHumanSession } from "@/lib/ai/auth-guard";
import { runAiExtraction } from "@/lib/ai/extract-service";
import { AiExtractionError } from "@/lib/ai/gemini";
import { aiModeSchema } from "@/lib/ai/schemas";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const authorized = await hasValidHumanSession(req);
  if (!authorized) {
    return NextResponse.json(
      { error: "Sessão humana obrigatória. INGEST_API_TOKEN não tem acesso à IA." },
      { status: 401 }
    );
  }

  try {
    const formData = await req.formData().catch(() => null);
    if (!formData) {
      return NextResponse.json(
        { error: "Envie os dados em multipart/form-data com mode e file." },
        { status: 400 }
      );
    }

    const modeRaw = formData.get("mode");
    const parsedMode = aiModeSchema.safeParse(modeRaw);
    if (!parsedMode.success) {
      return NextResponse.json(
        {
          error:
            "Modo inválido. Use COTACAO_PRINT, NOTA_FISCAL, ROTULO_VD ou RECEITA.",
        },
        { status: 400 }
      );
    }

    const fileEntry = formData.get("file");
    if (!(fileEntry instanceof File)) {
      return NextResponse.json(
        { error: "Arquivo obrigatório no campo 'file'." },
        { status: 400 }
      );
    }

    const result = await runAiExtraction({
      mode: parsedMode.data,
      file: fileEntry,
    });

    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof AiExtractionError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.httpStatus }
      );
    }
    logger.error({
      event: "ai_extract_unexpected_error",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Erro interno ao processar extração." },
      { status: 500 }
    );
  }
}
