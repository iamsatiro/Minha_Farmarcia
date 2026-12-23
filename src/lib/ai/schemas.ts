import { z } from "zod";

export const AI_EXTRACTION_MODES = [
  "COTACAO_PRINT",
  "NOTA_FISCAL",
  "ROTULO_VD",
  "RECEITA",
] as const;

export type AiExtractionMode = (typeof AI_EXTRACTION_MODES)[number];

export const AI_CONFIDENCE_LEVELS = ["ALTA", "MEDIA", "BAIXA"] as const;
export type AiConfidenceLevel = (typeof AI_CONFIDENCE_LEVELS)[number];

export const AI_LOG_STATUSES = [
  "OK",
  "INVALID_OUTPUT",
  "RATE_LIMIT",
  "TIMEOUT",
  "ERROR",
] as const;
export type AiLogStatus = (typeof AI_LOG_STATUSES)[number];

export const MAX_AI_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export const ALLOWED_AI_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const;

export type AllowedAiMimeType = (typeof ALLOWED_AI_MIME_TYPES)[number];

export const aiModeSchema = z.enum(AI_EXTRACTION_MODES);

export const cotacaoPrintDataSchema = z.object({
  store_name: z
    .enum([
      "PAGUE_MENOS",
      "DROGASIL",
      "AMAZON",
      "MERCADO_LIVRE",
      "IHERB",
      "OUTRA",
    ])
    .default("OUTRA"),
  product_name: z.string().min(1),
  brand: z.string().nullable().optional().default(null),
  presentation_text: z.string().nullable().optional().default(null),
  dose_count: z.number().positive().nullable().optional().default(null),
  dose_unit: z.string().nullable().optional().default(null),
  price_brl: z.number().nonnegative(),
  freight_brl: z.number().nonnegative().nullable().optional().default(null),
  currency_original: z.string().min(1).default("BRL"),
  confidence: z.enum(AI_CONFIDENCE_LEVELS).default("MEDIA"),
  warnings: z.array(z.string()).default([]),
});

export const notaFiscalItemSchema = z.object({
  product_name: z.string().min(1),
  quantity: z.number().positive().default(1),
  unit_price_brl: z.number().nonnegative().nullable().optional().default(null),
  total_price_brl: z.number().nonnegative(),
  lot_code: z.string().nullable().optional().default(null),
  expiry_date: z.string().nullable().optional().default(null),
});

export const notaFiscalDataSchema = z.object({
  store_name: z.string().min(1),
  purchase_date: z.string().nullable().optional().default(null),
  items: z.array(notaFiscalItemSchema).min(1),
  total_brl: z.number().nonnegative().nullable().optional().default(null),
  confidence: z.enum(AI_CONFIDENCE_LEVELS).default("MEDIA"),
  warnings: z.array(z.string()).default([]),
});

export const rotuloNutrientSchema = z.object({
  nutrient_name: z.string().min(1),
  amount: z.number().nonnegative().nullable().optional().default(null),
  unit: z.string().nullable().optional().default(null),
  vd_percent: z.number().nonnegative().nullable().optional().default(null),
});

export const rotuloVdDataSchema = z.object({
  serving_size_text: z.string().nullable().optional().default(null),
  servings_per_container: z.number().positive().nullable().optional().default(null),
  nutrients: z.array(rotuloNutrientSchema).min(1),
  confidence: z.enum(AI_CONFIDENCE_LEVELS).default("MEDIA"),
  warnings: z.array(z.string()).default([]),
});

export const receitaMedicationSchema = z.object({
  name: z.string().min(1),
  dosage: z.string().nullable().optional().default(null),
  posology_text: z.string().nullable().optional().default(null),
});

export const receitaDataSchema = z.object({
  doctor_name: z.string().nullable().optional().default(null),
  crm: z.string().nullable().optional().default(null),
  issued_at: z.string().nullable().optional().default(null),
  valid_until: z.string().nullable().optional().default(null),
  medications: z.array(receitaMedicationSchema).default([]),
  confidence: z.enum(AI_CONFIDENCE_LEVELS).default("MEDIA"),
  warnings: z.array(z.string()).default([]),
});

export type CotacaoPrintData = z.infer<typeof cotacaoPrintDataSchema>;
export type NotaFiscalData = z.infer<typeof notaFiscalDataSchema>;
export type RotuloVdData = z.infer<typeof rotuloVdDataSchema>;
export type ReceitaData = z.infer<typeof receitaDataSchema>;

export const extractionSchemasByMode = {
  COTACAO_PRINT: cotacaoPrintDataSchema,
  NOTA_FISCAL: notaFiscalDataSchema,
  ROTULO_VD: rotuloVdDataSchema,
  RECEITA: receitaDataSchema,
} as const;

export const confirmReceiptLineSchema = z.object({
  itemId: z.string().min(1),
  quantityPacks: z.number().int().positive().default(1),
  unitsPerPack: z.number().positive(),
  totalPriceBrl: z.number().nonnegative(),
  lotCode: z.string().nullable().optional(),
  expiryDate: z.string().min(1),
});

export const confirmReceiptSchema = z.object({
  storeId: z.string().min(1),
  purchaseDate: z.string().optional(),
  lines: z.array(confirmReceiptLineSchema).min(1),
});

export function validateAiFileMeta(file: {
  size: number;
  type: string;
}): { ok: true; mimeType: AllowedAiMimeType } | { ok: false; error: string } {
  if (!file || file.size <= 0) {
    return { ok: false, error: "Arquivo vazio ou ausente." };
  }
  if (file.size > MAX_AI_FILE_BYTES) {
    return {
      ok: false,
      error: "Arquivo excede o limite máximo de 10 MB para extração.",
    };
  }
  if (
    !ALLOWED_AI_MIME_TYPES.includes(file.type as AllowedAiMimeType)
  ) {
    return {
      ok: false,
      error:
        "Formato não suportado. Envie JPG, PNG, WebP ou PDF.",
    };
  }
  return { ok: true, mimeType: file.type as AllowedAiMimeType };
}
