import "server-only";
import { z } from "zod";
import { prisma, ensureSqlitePragmas } from "@/lib/db";

export interface AppConfigDto {
  id: number;
  defaultCep: string | null;
  expiryAlertCriticalDays: number;
  expiryAlertWarningDays: number;
  expiryAlertInfoDays: number;
  dosageTolerancePct: number;
  updatedAt: string;
}

function normalizeCepInput(value: unknown): unknown {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value !== "string") return value;
  const digits = value.replace(/[\s-]/g, "");
  return digits.length === 0 ? null : digits;
}

export const appConfigPatchSchema = z
  .object({
    defaultCep: z
      .preprocess(
        normalizeCepInput,
        z
          .string()
          .regex(/^\d{8}$/, "CEP deve conter exatamente 8 dígitos numéricos.")
          .nullable()
      )
      .optional(),
    expiryAlertCriticalDays: z
      .number()
      .int("Informe um número inteiro.")
      .min(1, "Deve ser no mínimo 1 dia.")
      .max(363, "Deve ser menor ou igual a 363 dias.")
      .optional(),
    expiryAlertWarningDays: z
      .number()
      .int("Informe um número inteiro.")
      .min(2, "Deve ser no mínimo 2 dias.")
      .max(364, "Deve ser menor ou igual a 364 dias.")
      .optional(),
    expiryAlertInfoDays: z
      .number()
      .int("Informe um número inteiro.")
      .min(3, "Deve ser no mínimo 3 dias.")
      .max(365, "Deve ser no máximo 365 dias.")
      .optional(),
    dosageTolerancePct: z
      .number()
      .finite("Informe um valor numérico válido.")
      .min(0, "Tolerância mínima é 0%.")
      .max(50, "Tolerância máxima é 50%.")
      .optional(),
  })
  .strict();

export type AppConfigPatchInput = z.infer<typeof appConfigPatchSchema>;

export interface MergedConfigValidationResult {
  valid: boolean;
  issues: Array<{ field: string; message: string }>;
  data?: {
    defaultCep: string | null;
    expiryAlertCriticalDays: number;
    expiryAlertWarningDays: number;
    expiryAlertInfoDays: number;
    dosageTolerancePct: number;
  };
}

export function validateMergedAppConfig(
  current: Pick<
    AppConfigDto,
    | "defaultCep"
    | "expiryAlertCriticalDays"
    | "expiryAlertWarningDays"
    | "expiryAlertInfoDays"
    | "dosageTolerancePct"
  >,
  patchRaw: unknown
): MergedConfigValidationResult {
  const parsed = appConfigPatchSchema.safeParse(patchRaw);
  if (!parsed.success) {
    return {
      valid: false,
      issues: parsed.error.issues.map((issue) => ({
        field: issue.path.join(".") || "body",
        message: issue.message,
      })),
    };
  }

  const patch = parsed.data;
  const merged = {
    defaultCep:
      patch.defaultCep !== undefined ? patch.defaultCep : current.defaultCep,
    expiryAlertCriticalDays:
      patch.expiryAlertCriticalDays ?? current.expiryAlertCriticalDays,
    expiryAlertWarningDays:
      patch.expiryAlertWarningDays ?? current.expiryAlertWarningDays,
    expiryAlertInfoDays:
      patch.expiryAlertInfoDays ?? current.expiryAlertInfoDays,
    dosageTolerancePct: patch.dosageTolerancePct ?? current.dosageTolerancePct,
  };

  const issues: Array<{ field: string; message: string }> = [];
  if (merged.expiryAlertCriticalDays >= merged.expiryAlertWarningDays) {
    issues.push({
      field: "expiryAlertCriticalDays",
      message: "O alerta crítico deve ser menor que o alerta de atenção.",
    });
  }
  if (merged.expiryAlertWarningDays >= merged.expiryAlertInfoDays) {
    issues.push({
      field: "expiryAlertWarningDays",
      message: "O alerta de atenção deve ser menor que o alerta informativo.",
    });
  }
  if (merged.expiryAlertInfoDays > 365) {
    issues.push({
      field: "expiryAlertInfoDays",
      message: "O alerta informativo deve ser no máximo 365 dias.",
    });
  }

  if (issues.length > 0) {
    return { valid: false, issues };
  }

  return { valid: true, issues: [], data: merged };
}

function toDto(row: {
  id: number;
  defaultCep: string | null;
  expiryAlertCriticalDays: number;
  expiryAlertWarningDays: number;
  expiryAlertInfoDays: number;
  dosageTolerancePct: number;
  updatedAt: Date;
}): AppConfigDto {
  return {
    id: row.id,
    defaultCep: row.defaultCep,
    expiryAlertCriticalDays: row.expiryAlertCriticalDays,
    expiryAlertWarningDays: row.expiryAlertWarningDays,
    expiryAlertInfoDays: row.expiryAlertInfoDays,
    dosageTolerancePct: row.dosageTolerancePct,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function getAppConfig(): Promise<AppConfigDto> {
  await ensureSqlitePragmas();
  const row = await prisma.appConfig.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      defaultCep: null,
      expiryAlertCriticalDays: 30,
      expiryAlertWarningDays: 60,
      expiryAlertInfoDays: 90,
      dosageTolerancePct: 5.0,
    },
  });
  return toDto(row);
}

export async function updateAppConfig(
  patchRaw: unknown
): Promise<
  | { ok: true; config: AppConfigDto }
  | { ok: false; issues: Array<{ field: string; message: string }> }
> {
  const current = await getAppConfig();
  const validation = validateMergedAppConfig(current, patchRaw);
  if (!validation.valid || !validation.data) {
    return { ok: false, issues: validation.issues };
  }

  const updated = await prisma.appConfig.update({
    where: { id: 1 },
    data: validation.data,
  });

  return { ok: true, config: toDto(updated) };
}
