import { createHash, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma, ensureSqlitePragmas } from "@/lib/db";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/session";
import { createPriceEntry } from "@/lib/prices/prices";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function sha256(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

async function isAuthorizedIngest(req: NextRequest): Promise<boolean> {
  const authHeader = req.headers.get("authorization") ?? "";
  if (authHeader.startsWith("Bearer ")) {
    const provided = authHeader.slice(7).trim();
    const expected = process.env.INGEST_API_TOKEN?.trim() ?? "";
    if (!expected || !provided) return false;
    return timingSafeEqual(sha256(provided), sha256(expected));
  }

  const secret =
    process.env.SESSION_SECRET?.trim() ||
    (process.env.NODE_ENV === "production"
      ? ""
      : "dev-only-session-secret-change-me");
  if (!secret) return false;
  const cookieToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(cookieToken, secret);
  return Boolean(session);
}

const ingestBatchSchema = z.object({
  quotes: z
    .array(
      z.object({
        itemId: z.string().trim().min(1),
        storeId: z.string().trim().optional(),
        storeSlug: z.string().trim().optional(),
        entryKind: z.enum(["COTACAO", "PAGO"]).optional().default("COTACAO"),
        observedAt: z.string().trim().optional(),
        totalPriceBrl: z.coerce.number().positive(),
        quantityPerPack: z.coerce.number().positive(),
        packCount: z.coerce.number().int().min(1).optional().default(1),
        dosesPerUnit: z.coerce.number().positive().optional().default(1),
        productUrl: z.string().trim().optional().nullable(),
        externalRef: z.string().trim().max(120).optional().nullable(),
        notes: z.string().trim().max(500).optional().nullable(),
      })
    )
    .min(1, "Envie ao menos uma cotação.")
    .max(100, "Máximo de 100 cotações por requisição."),
});

export async function POST(req: NextRequest) {
  try {
    const authorized = await isAuthorizedIngest(req);
    if (!authorized) {
      return NextResponse.json(
        { error: "unauthorized", message: "Credencial inválida ou ausente." },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = ingestBatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "validation_error",
          message: parsed.error.issues[0]?.message ?? "Payload inválido.",
        },
        { status: 400 }
      );
    }

    await ensureSqlitePragmas();
    const stores = await prisma.store.findMany({
      select: { id: true, slug: true },
    });
    const storeBySlug = new Map(stores.map((s) => [s.slug, s.id]));

    const createdIds: string[] = [];
    const deduplicatedIds: string[] = [];
    const errors: Array<{ index: number; message: string }> = [];

    for (let i = 0; i < parsed.data.quotes.length; i++) {
      const q = parsed.data.quotes[i];
      const resolvedStoreId =
        q.storeId || (q.storeSlug ? storeBySlug.get(q.storeSlug) : undefined);

      if (!resolvedStoreId) {
        errors.push({ index: i, message: "Loja não encontrada." });
        continue;
      }

      const res = await createPriceEntry({
        ...q,
        storeId: resolvedStoreId,
        source: "API_INGEST",
      });

      if (!res.ok) {
        errors.push({ index: i, message: res.message });
      } else if (res.deduplicated) {
        deduplicatedIds.push(res.id);
      } else {
        createdIds.push(res.id);
      }
    }

    const status =
      createdIds.length === 0 && deduplicatedIds.length > 0
        ? 200
        : createdIds.length > 0
          ? 201
          : 400;

    return NextResponse.json(
      {
        createdCount: createdIds.length,
        deduplicatedCount: deduplicatedIds.length,
        deduplicated: createdIds.length === 0 && deduplicatedIds.length > 0,
        createdIds,
        deduplicatedIds,
        errors,
      },
      { status }
    );
  } catch (error) {
    logger.error({
      event: "ingest_quotes_failed",
      message: error instanceof Error ? error.message : String(error),
    });
    return NextResponse.json(
      { error: "Erro interno ao processar ingestão." },
      { status: 503 }
    );
  }
}
