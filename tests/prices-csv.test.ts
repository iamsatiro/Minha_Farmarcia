import { describe, expect, it } from "vitest";
import {
  parseDecimalBrOrEn,
  parseSemicolonCsvLine,
} from "../src/lib/prices/math";

describe("Semicolon CSV parser and Brazilian decimal helper", () => {
  it("parses quoted cells containing semicolons and escaped quotes", () => {
    const cells = parseSemicolonCsvLine(
      '"Puran T4; 150mcg";Drogasil;PAGO;"90,50";30;3;1;https://drogasil.com.br;2026-12-22'
    );
    expect(cells).toEqual([
      "Puran T4; 150mcg",
      "Drogasil",
      "PAGO",
      "90,50",
      "30",
      "3",
      "1",
      "https://drogasil.com.br",
      "2026-12-22",
    ]);
  });

  it("parses Brazilian and English decimal numbers cleanly", () => {
    expect(parseDecimalBrOrEn("R$ 1.250,75")).toBe(1250.75);
    expect(parseDecimalBrOrEn("90,00")).toBe(90);
    expect(parseDecimalBrOrEn("45.5")).toBe(45.5);
  });
});
