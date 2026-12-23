import "server-only";
import { z } from "zod";
import { prisma, ensureSqlitePragmas } from "@/lib/db";
import { isValidHttpOrHttpsUrl } from "./math";

function emptyToNull(v: unknown): unknown {
  if (v === undefined) return undefined;
  if (v === null) return null;
  if (typeof v === "string" && v.trim() === "") return null;
  return typeof v === "string" ? v.trim() : v;
}

const optionalUrlSchema = z.preprocess(
  emptyToNull,
  z
    .string()
    .refine(isValidHttpOrHttpsUrl, "URL da loja deve iniciar com http:// ou https://.")
    .nullable()
);

export const storeCreateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Informe o nome da loja.")
    .max(80, "Nome deve ter no máximo 80 caracteres."),
  baseUrl: optionalUrlSchema.optional().default(null),
  defaultShippingBrl: z.coerce
    .number()
    .min(0, "Frete padrão não pode ser negativo.")
    .optional()
    .default(0),
  freeShippingThresholdBrl: z.preprocess(
    emptyToNull,
    z.coerce.number().min(0).nullable().optional()
  ),
  supportsFreePickup: z.boolean().optional().default(false),
});

export const storePatchSchema = storeCreateSchema.partial().extend({
  isActive: z.boolean().optional(),
});

export interface StoreDto {
  id: string;
  name: string;
  slug: string;
  baseUrl: string | null;
  defaultShippingBrl: number;
  freeShippingThresholdBrl: number | null;
  supportsFreePickup: boolean;
  isActive: boolean;
  entriesCount: number;
}

function slugifyStore(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "loja";
}

export async function listStores(onlyActive = false): Promise<StoreDto[]> {
  await ensureSqlitePragmas();
  const rows = await prisma.store.findMany({
    where: onlyActive ? { isActive: true } : undefined,
    orderBy: { name: "asc" },
    include: { _count: { select: { priceEntries: true } } },
  });

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    baseUrl: r.baseUrl,
    defaultShippingBrl: r.defaultShippingBrl,
    freeShippingThresholdBrl: r.freeShippingThresholdBrl,
    supportsFreePickup: r.supportsFreePickup,
    isActive: r.isActive,
    entriesCount: r._count.priceEntries,
  }));
}

export async function createStore(raw: unknown) {
  const parsed = storeCreateSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false as const,
      status: 400 as const,
      message: parsed.error.issues[0]?.message ?? "Dados da loja inválidos.",
    };
  }

  await ensureSqlitePragmas();
  const slug = slugifyStore(parsed.data.name);

  try {
    const created = await prisma.store.create({
      data: {
        name: parsed.data.name,
        slug,
        baseUrl: parsed.data.baseUrl ?? null,
        defaultShippingBrl: parsed.data.defaultShippingBrl,
        freeShippingThresholdBrl: parsed.data.freeShippingThresholdBrl ?? null,
        supportsFreePickup: parsed.data.supportsFreePickup,
      },
    });
    return { ok: true as const, id: created.id };
  } catch (err: unknown) {
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: string }).code === "P2002"
    ) {
      return {
        ok: false as const,
        status: 409 as const,
        message: "Já existe uma loja com este nome.",
      };
    }
    throw err;
  }
}

export async function updateStore(id: string, raw: unknown) {
  const parsed = storePatchSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false as const,
      status: 400 as const,
      message: parsed.error.issues[0]?.message ?? "Dados inválidos.",
    };
  }

  await ensureSqlitePragmas();
  const existing = await prisma.store.findUnique({ where: { id } });
  if (!existing) {
    return { ok: false as const, status: 404 as const, message: "Loja não encontrada." };
  }

  await prisma.store.update({
    where: { id },
    data: {
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.baseUrl !== undefined ? { baseUrl: parsed.data.baseUrl } : {}),
      ...(parsed.data.defaultShippingBrl !== undefined
        ? { defaultShippingBrl: parsed.data.defaultShippingBrl }
        : {}),
      ...(parsed.data.freeShippingThresholdBrl !== undefined
        ? { freeShippingThresholdBrl: parsed.data.freeShippingThresholdBrl }
        : {}),
      ...(parsed.data.supportsFreePickup !== undefined
        ? { supportsFreePickup: parsed.data.supportsFreePickup }
        : {}),
      ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
    },
  });

  return { ok: true as const };
}
