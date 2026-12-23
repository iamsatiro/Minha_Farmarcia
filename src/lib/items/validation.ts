import { z } from "zod";

export const ITEM_CATEGORIES = ["MEDICAMENTO", "VITAMINA", "SUPLEMENTO"] as const;
export const DRUG_TYPES = [
  "REFERENCIA",
  "GENERICO",
  "SIMILAR",
  "NAO_APLICAVEL",
] as const;

export function isValidHttpsUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function buildAnvisaSearchUrl(
  activeIngredient: string,
  fallbackName?: string
): string {
  const term = (activeIngredient || fallbackName || "").trim();
  if (!term) {
    return "https://consultas.anvisa.gov.br/#/bulario/";
  }
  return `https://consultas.anvisa.gov.br/#/bulario/q/?nomeProduto=${encodeURIComponent(term)}`;
}

function emptyToNull(value: unknown): unknown {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value === "string" && value.trim() === "") return null;
  return typeof value === "string" ? value.trim() : value;
}

const httpsUrlSchema = z.preprocess(
  emptyToNull,
  z
    .string()
    .refine(isValidHttpsUrl, "O link da bula na Anvisa deve iniciar com https://.")
    .nullable()
);

export const itemCreateSchema = z
  .object({
    profileId: z.string().trim().min(1, "Selecione um perfil familiar."),
    name: z
      .string()
      .trim()
      .min(1, "Informe o nome do item.")
      .max(120, "Nome deve ter no máximo 120 caracteres."),
    category: z.enum(ITEM_CATEGORIES),
    drugType: z.enum(DRUG_TYPES).optional().default("NAO_APLICAVEL"),
    activeIngredient: z
      .string()
      .trim()
      .min(1, "Informe o princípio ativo ou nutriente principal.")
      .max(120),
    brand: z.preprocess(emptyToNull, z.string().max(80).nullable()).optional(),
    dosageValue: z.number().positive("Dosagem deve ser maior que zero.").nullable().optional(),
    dosageUnit: z.preprocess(emptyToNull, z.string().max(20).nullable()).optional(),
    presentation: z.preprocess(emptyToNull, z.string().max(40).nullable()).optional(),
    referenceItemId: z.preprocess(emptyToNull, z.string().nullable()).optional(),
    anvisaLeafletUrl: httpsUrlSchema.optional(),
    minStockUnits: z.number().min(0, "Estoque mínimo deve ser >= 0.").optional().default(0),
    dosageTolerancePct: z.number().min(0).max(50).nullable().optional(),
    allowHalfPill: z.boolean().optional().default(false),
    notes: z.preprocess(emptyToNull, z.string().max(1000).nullable()).optional(),
  })
  .strict();

export const itemPatchSchema = itemCreateSchema
  .partial()
  .extend({
    isArchived: z.boolean().optional(),
  })
  .strict();

export function validateReferenceLink(
  itemId: string | null,
  referenceItemId: string | null | undefined
): string | null {
  if (!referenceItemId) return null;
  if (itemId && referenceItemId === itemId) {
    return "Um item não pode referenciar a si mesmo.";
  }
  return null;
}
