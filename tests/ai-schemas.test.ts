import { describe, expect, it } from "vitest";
import {
  MAX_AI_FILE_BYTES,
  cotacaoPrintDataSchema,
  notaFiscalDataSchema,
  receitaDataSchema,
  rotuloVdDataSchema,
  validateAiFileMeta,
} from "@/lib/ai/schemas";

describe("AI schemas e validação de arquivo", () => {
  it("aceita imagens JPG/PNG/WebP e PDF até 10 MB", () => {
    expect(validateAiFileMeta({ size: 1024, type: "image/png" }).ok).toBe(true);
    expect(validateAiFileMeta({ size: 1024, type: "image/jpeg" }).ok).toBe(true);
    expect(validateAiFileMeta({ size: 1024, type: "image/webp" }).ok).toBe(true);
    expect(
      validateAiFileMeta({ size: MAX_AI_FILE_BYTES, type: "application/pdf" }).ok
    ).toBe(true);
  });

  it("rejeita arquivo vazio, acima de 10 MB ou MIME inválido", () => {
    expect(validateAiFileMeta({ size: 0, type: "image/png" }).ok).toBe(false);
    expect(
      validateAiFileMeta({ size: MAX_AI_FILE_BYTES + 1, type: "image/png" }).ok
    ).toBe(false);
    expect(validateAiFileMeta({ size: 512, type: "text/plain" }).ok).toBe(false);
  });

  it("valida os 4 schemas estruturados de retorno", () => {
    const cotacao = cotacaoPrintDataSchema.parse({
      store_name: "DROGASIL",
      product_name: "Vitamina D3 2000UI",
      price_brl: 45.9,
      dose_count: 30,
      confidence: "ALTA",
      warnings: [],
    });
    expect(cotacao.store_name).toBe("DROGASIL");

    const nota = notaFiscalDataSchema.parse({
      store_name: "Pague Menos",
      items: [{ product_name: "Losartana 50mg", total_price_brl: 18.5 }],
      confidence: "MEDIA",
    });
    expect(nota.items).toHaveLength(1);

    const rotulo = rotuloVdDataSchema.parse({
      nutrients: [{ nutrient_name: "Vitamina D", amount: 2000, unit: "UI", vd_percent: 1000 }],
    });
    expect(rotulo.nutrients[0].vd_percent).toBe(1000);

    const receita = receitaDataSchema.parse({
      doctor_name: "Dra. Ana",
      crm: "CRM-SP 12345",
      medications: [{ name: "Levotiroxina 50mcg" }],
    });
    expect(receita.medications).toHaveLength(1);
  });
});
