import { describe, expect, it } from "vitest";
import {
  classifyExpirySeverity,
  planFefoConsumption,
  roundQty,
} from "../src/lib/stock/dates-and-alerts";

describe("FEFO allocation and expiry classification", () => {
  it("consumes lots strictly in FEFO order with 3-decimal precision", () => {
    const lots = [
      {
        id: "lot-b",
        expiryDate: new Date("2027-08-01T00:00:00Z"),
        createdAt: new Date("2026-12-01T00:00:00Z"),
        remainingQuantity: 30,
        status: "ATIVO",
      },
      {
        id: "lot-a",
        expiryDate: new Date("2027-02-01T00:00:00Z"),
        createdAt: new Date("2026-12-05T00:00:00Z"),
        remainingQuantity: 10,
        status: "ATIVO",
      },
      {
        id: "lot-expired",
        expiryDate: new Date("2026-01-01T00:00:00Z"),
        createdAt: new Date("2025-01-01T00:00:00Z"),
        remainingQuantity: 5,
        status: "VENCIDO",
      },
    ];

    const plan = planFefoConsumption(lots, 12);
    expect(plan.totalConsumed).toBe(12);
    expect(plan.deficit).toBe(0);
    expect(plan.allocations).toEqual([
      {
        lotId: "lot-a",
        consumed: 10,
        newRemaining: 0,
        newStatus: "ESGOTADO",
      },
      {
        lotId: "lot-b",
        consumed: 2,
        newRemaining: 28,
        newStatus: "ATIVO",
      },
    ]);
  });

  it("never goes negative and reports deficit when active stock is insufficient", () => {
    const lots = [
      {
        id: "lot-1",
        expiryDate: new Date("2027-03-01T00:00:00Z"),
        createdAt: new Date("2026-12-01T00:00:00Z"),
        remainingQuantity: 0.75,
        status: "ATIVO",
      },
    ];

    const plan = planFefoConsumption(lots, 1.5);
    expect(plan.totalConsumed).toBe(0.75);
    expect(plan.deficit).toBe(0.75);
    expect(roundQty(0.1 + 0.2)).toBe(0.3);
  });

  it("classifies 30/60/90 day expiry thresholds accurately", () => {
    expect(classifyExpirySeverity("2026-12-22", "2026-12-22").severity).toBe("VENCIDO");
    expect(classifyExpirySeverity("2027-01-10", "2026-12-22").severity).toBe("CRITICO");
    expect(classifyExpirySeverity("2027-02-10", "2026-12-22").severity).toBe("ATENCAO");
    expect(classifyExpirySeverity("2027-03-10", "2026-12-22").severity).toBe("INFORMATIVO");
    expect(classifyExpirySeverity("2027-06-01", "2026-12-22").severity).toBe("OK");
  });
});
