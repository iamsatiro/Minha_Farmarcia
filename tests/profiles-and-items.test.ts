import { describe, expect, it } from "vitest";
import {
  buildAnvisaSearchUrl,
  isValidHttpsUrl,
  itemCreateSchema,
  validateReferenceLink,
} from "@/lib/items/validation";

describe("profiles-and-items validation", () => {
  it("accepts only https:// URLs for Anvisa leaflet and rejects unsafe protocols", () => {
    expect(isValidHttpsUrl("https://consultas.anvisa.gov.br/#/bulario/")).toBe(true);
    expect(isValidHttpsUrl("http://consultas.anvisa.gov.br/")).toBe(false);
    expect(isValidHttpsUrl("javascript:alert(1)")).toBe(false);
    expect(isValidHttpsUrl("not-a-url")).toBe(false);
  });

  it("builds pre-filled Anvisa electronic leaflet search URL", () => {
    expect(buildAnvisaSearchUrl("Levotiroxina sódica", "Puran T4")).toBe(
      "https://consultas.anvisa.gov.br/#/bulario/q/?nomeProduto=Levotiroxina%20s%C3%B3dica"
    );
    expect(buildAnvisaSearchUrl("", "Dipirona")).toBe(
      "https://consultas.anvisa.gov.br/#/bulario/q/?nomeProduto=Dipirona"
    );
  });

  it("rejects circular self-reference on item linking", () => {
    expect(validateReferenceLink("item-1", "item-1")).not.toBeNull();
    expect(validateReferenceLink("item-1", "item-2")).toBeNull();
    expect(validateReferenceLink("item-1", null)).toBeNull();
  });

  it("validates item payload via Zod and normalizes empty optional strings to null", () => {
    const parsed = itemCreateSchema.safeParse({
      profileId: "prof-1",
      name: "Puran T4 150mcg",
      category: "MEDICAMENTO",
      drugType: "REFERENCIA",
      activeIngredient: "Levotiroxina sódica",
      dosageValue: 150,
      dosageUnit: "mcg",
      anvisaLeafletUrl: "",
      minStockUnits: 10,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.anvisaLeafletUrl).toBeNull();
    }

    const badUrl = itemCreateSchema.safeParse({
      profileId: "prof-1",
      name: "Item",
      category: "MEDICAMENTO",
      activeIngredient: "Substância",
      anvisaLeafletUrl: "javascript:alert(1)",
    });
    expect(badUrl.success).toBe(false);
  });
});
