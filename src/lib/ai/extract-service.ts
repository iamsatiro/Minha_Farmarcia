import "server-only";
import { prisma as db } from "@/lib/db";
import { getEnv } from "@/lib/env";
import {
  type AiExtractionMode,
  type AiLogStatus,
  validateAiFileMeta,
} from "./schemas";
import {
  AiExtractionError,
  type ExtractedDataByMode,
  extractWithGemini,
} from "./gemini";

export interface ExtractInput {
  mode: AiExtractionMode;
  file: File;
}

export interface ExtractResult<M extends AiExtractionMode = AiExtractionMode> {
  mode: M;
  model: string;
  latencyMs: number;
  confidence: "ALTA" | "MEDIA" | "BAIXA";
  warnings: string[];
  data: ExtractedDataByMode[M];
}

export async function runAiExtraction(
  input: ExtractInput
): Promise<ExtractResult> {
  const env = getEnv();

  if (!env.geminiApiKey) {
    throw new AiExtractionError(
      "NOT_CONFIGURED",
      503,
      "GEMINI_API_KEY não configurada no servidor. Configure a variável no .env ou utilize o preenchimento manual."
    );
  }

  const metaCheck = validateAiFileMeta({
    size: input.file.size,
    type: input.file.type,
  });

  if (!metaCheck.ok) {
    throw new AiExtractionError("BAD_REQUEST", 400, metaCheck.error);
  }

  const arrayBuffer = await input.file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const startedAt = Date.now();
  let status: AiLogStatus = "OK";

  try {
    const extracted = await extractWithGemini({
      mode: input.mode,
      buffer,
      mimeType: metaCheck.mimeType,
      apiKey: env.geminiApiKey,
      model: env.geminiModel,
    });

    const latencyMs = Math.max(1, Date.now() - startedAt);
    await db.aiExtractionLog.create({
      data: {
        mode: input.mode,
        modelUsed: env.geminiModel,
        status: "OK",
        latencyMs,
      },
    });

    return {
      mode: input.mode,
      model: env.geminiModel,
      latencyMs,
      confidence: extracted.confidence,
      warnings: extracted.warnings,
      data: extracted,
    };
  } catch (error) {
    const latencyMs = Math.max(1, Date.now() - startedAt);
    if (error instanceof AiExtractionError) {
      if (
        error.code === "INVALID_OUTPUT" ||
        error.code === "RATE_LIMIT" ||
        error.code === "TIMEOUT" ||
        error.code === "ERROR"
      ) {
        status = error.code;
      } else {
        status = "ERROR";
      }
    } else {
      status = "ERROR";
    }

    await db.aiExtractionLog.create({
      data: {
        mode: input.mode,
        modelUsed: env.geminiModel,
        status,
        latencyMs,
      },
    });

    throw error;
  }
}

export async function getAiStatusSummary() {
  const env = getEnv();
  const enabled = Boolean(env.geminiApiKey);

  const [total, okCount, byModeRows] = await Promise.all([
    db.aiExtractionLog.count(),
    db.aiExtractionLog.count({ where: { status: "OK" } }),
    db.aiExtractionLog.groupBy({
      by: ["mode"],
      _count: { mode: true },
    }),
  ]);

  const byMode: Record<string, number> = {
    COTACAO_PRINT: 0,
    NOTA_FISCAL: 0,
    ROTULO_VD: 0,
    RECEITA: 0,
  };

  for (const row of byModeRows) {
    byMode[row.mode] = row._count.mode;
  }

  return {
    enabled,
    model: env.geminiModel,
    stats: {
      total,
      ok: okCount,
      errors: Math.max(0, total - okCount),
      byMode,
    },
  };
}
