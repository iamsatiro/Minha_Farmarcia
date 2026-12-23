import "server-only";
import { createReadStream } from "node:fs";
import { access, constants, realpath, rename, unlink, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { Readable } from "node:stream";
import { z } from "zod";
import { prisma, ensureSqlitePragmas } from "@/lib/db";
import { ensureLocalStorage, resolvePrescriptionsDir } from "@/lib/storage";
import { validatePrescriptionUpload } from "./magic-bytes";

export type PrescriptionExpiryStatus =
  | "VENCIDA"
  | "EXPIRANDO_15D"
  | "ATIVA"
  | "SEM_VALIDADE";

export function computePrescriptionExpiryStatus(
  expiresAt: Date | null,
  now: Date = new Date()
): PrescriptionExpiryStatus {
  if (!expiresAt) return "SEM_VALIDADE";
  const diffDays = Math.ceil(
    (expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
  );
  if (diffDays <= 0) return "VENCIDA";
  if (diffDays <= 15) return "EXPIRANDO_15D";
  return "ATIVA";
}

export function sanitizeDisplayFilename(rawName: string): string {
  const base = path.basename(rawName || "receita").replace(/[^a-zA-Z0-9._-]/g, "_");
  return base.slice(0, 120) || "receita";
}

export const prescriptionMetaSchema = z.object({
  profileId: z.string().trim().min(1, "Selecione um perfil familiar."),
  title: z
    .string()
    .trim()
    .min(1, "Informe o título da receita.")
    .max(120, "Título deve ter no máximo 120 caracteres."),
  prescriberName: z
    .string()
    .trim()
    .max(120)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null)),
  issuedAt: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? new Date(v) : null))
    .refine((d) => !d || !Number.isNaN(d.getTime()), "Data de emissão inválida."),
  expiresAt: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? new Date(v) : null))
    .refine((d) => !d || !Number.isNaN(d.getTime()), "Data de validade inválida."),
  isControlled: z.boolean().optional().default(false),
  itemIds: z.array(z.string().trim().min(1)).optional().default([]),
});

export async function listPrescriptions(filters?: {
  profileId?: string | null;
  itemId?: string | null;
  onlyActive?: boolean;
}) {
  await ensureSqlitePragmas();
  const where: Record<string, unknown> = {};
  if (filters?.profileId) where.profileId = filters.profileId;
  if (filters?.itemId) {
    where.items = { some: { itemId: filters.itemId } };
  }

  const rows = await prisma.prescription.findMany({
    where,
    orderBy: [{ issuedAt: "desc" }, { createdAt: "desc" }],
    include: {
      profile: { select: { name: true, isPet: true } },
      items: {
        include: {
          item: { select: { id: true, name: true, isArchived: true } },
        },
      },
    },
  });

  const now = new Date();
  const mapped = rows.map((row) => ({
    id: row.id,
    profileId: row.profileId,
    profileName: row.profile.name,
    profileIsPet: row.profile.isPet,
    title: row.title,
    prescriberName: row.prescriberName,
    issuedAt: row.issuedAt?.toISOString() ?? null,
    expiresAt: row.expiresAt?.toISOString() ?? null,
    expiryStatus: computePrescriptionExpiryStatus(row.expiresAt, now),
    isControlled: row.isControlled,
    originalFilename: row.originalFilename,
    mimeType: row.mimeType,
    sizeBytes: row.sizeBytes,
    createdAt: row.createdAt.toISOString(),
    items: row.items.map((link) => link.item),
  }));

  if (filters?.onlyActive) {
    return mapped.filter((r) => r.expiryStatus !== "VENCIDA");
  }
  return mapped;
}

export async function createPrescriptionFromUpload(params: {
  fileBytes: Uint8Array;
  originalFilename: string;
  declaredMime?: string | null;
  metaRaw: unknown;
}): Promise<
  | { ok: true; prescriptionId: string }
  | { ok: false; status: 400 | 413 | 503; error: string; message: string }
> {
  const uploadCheck = validatePrescriptionUpload(
    params.fileBytes,
    params.declaredMime
  );
  if (!uploadCheck.ok) {
    return {
      ok: false,
      status: uploadCheck.status,
      error: "invalid_file",
      message: uploadCheck.message,
    };
  }

  const parsed = prescriptionMetaSchema.safeParse(params.metaRaw);
  if (!parsed.success) {
    return {
      ok: false,
      status: 400,
      error: "validation_error",
      message: parsed.error.issues[0]?.message ?? "Metadados inválidos.",
    };
  }

  await ensureSqlitePragmas();
  const profile = await prisma.profile.findUnique({
    where: { id: parsed.data.profileId },
  });
  if (!profile) {
    return {
      ok: false,
      status: 400,
      error: "invalid_profile",
      message: "Perfil familiar não encontrado.",
    };
  }

  const uniqueItemIds = [...new Set(parsed.data.itemIds)];
  if (uniqueItemIds.length > 0) {
    const foundItems = await prisma.item.count({
      where: { id: { in: uniqueItemIds } },
    });
    if (foundItems !== uniqueItemIds.length) {
      return {
        ok: false,
        status: 400,
        error: "invalid_items",
        message: "Um ou mais itens selecionados não existem.",
      };
    }
  }

  let prescriptionsDir: string;
  try {
    ({ prescriptionsDir } = await ensureLocalStorage());
  } catch {
    return {
      ok: false,
      status: 503,
      error: "storage_unavailable",
      message: "Diretório local de anexos indisponível.",
    };
  }

  const storageKey = `${randomUUID()}.${uploadCheck.format.extension}`;
  const finalPath = path.join(prescriptionsDir, storageKey);
  const tmpPath = `${finalPath}.tmp`;

  try {
    await writeFile(tmpPath, params.fileBytes);
    await rename(tmpPath, finalPath);
  } catch {
    try {
      await unlink(tmpPath);
    } catch {}
    return {
      ok: false,
      status: 503,
      error: "storage_unavailable",
      message: "Não foi possível gravar o anexo no volume local.",
    };
  }

  try {
    const created = await prisma.prescription.create({
      data: {
        profileId: parsed.data.profileId,
        title: parsed.data.title,
        prescriberName: parsed.data.prescriberName,
        issuedAt: parsed.data.issuedAt,
        expiresAt: parsed.data.expiresAt,
        isControlled: parsed.data.isControlled,
        storageKey,
        originalFilename: sanitizeDisplayFilename(params.originalFilename),
        mimeType: uploadCheck.format.mimeType,
        sizeBytes: params.fileBytes.byteLength,
        items:
          uniqueItemIds.length > 0
            ? {
                create: uniqueItemIds.map((itemId) => ({ itemId })),
              }
            : undefined,
      },
    });
    return { ok: true, prescriptionId: created.id };
  } catch {
    try {
      await unlink(finalPath);
    } catch {}
    return {
      ok: false,
      status: 503,
      error: "storage_unavailable",
      message: "Não foi possível registrar a receita no banco de dados.",
    };
  }
}

export async function getPrescriptionFileStream(id: string): Promise<
  | {
      ok: true;
      stream: ReadableStream<Uint8Array>;
      mimeType: string;
      originalFilename: string;
    }
  | { ok: false; status: 404; message: string }
> {
  await ensureSqlitePragmas();
  const row = await prisma.prescription.findUnique({ where: { id } });
  if (!row) {
    return { ok: false, status: 404, message: "Receita não encontrada." };
  }

  const baseDir = resolvePrescriptionsDir();
  const safeKey = path.basename(row.storageKey);
  const candidate = path.join(baseDir, safeKey);

  try {
    const baseReal = await realpath(baseDir);
    const targetReal = await realpath(candidate);
    if (!targetReal.startsWith(baseReal + path.sep)) {
      return { ok: false, status: 404, message: "Arquivo de receita inválido." };
    }
    await access(targetReal, constants.R_OK);
    const nodeStream = createReadStream(targetReal);
    const stream = Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;
    return {
      ok: true,
      stream,
      mimeType: row.mimeType,
      originalFilename: sanitizeDisplayFilename(row.originalFilename),
    };
  } catch {
    return {
      ok: false,
      status: 404,
      message: "Arquivo físico não encontrado no volume local.",
    };
  }
}

export async function deletePrescription(id: string): Promise<
  | { ok: true }
  | { ok: false; status: 404; message: string }
> {
  await ensureSqlitePragmas();
  const existing = await prisma.prescription.findUnique({ where: { id } });
  if (!existing) {
    return { ok: false, status: 404, message: "Receita não encontrada." };
  }

  await prisma.prescription.delete({ where: { id } });

  const filePath = path.join(
    resolvePrescriptionsDir(),
    path.basename(existing.storageKey)
  );
  try {
    await unlink(filePath);
  } catch {
    // Missing file on disk must not block metadata cleanup
  }

  return { ok: true };
}
