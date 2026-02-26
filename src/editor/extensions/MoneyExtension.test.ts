import { describe, it, expect } from "vitest";
import { extractMoneyValues, sumMoneyValues } from "./MoneyExtension";

describe("extractMoneyValues", () => {
  it("extracts R$ values with comma decimal", () => {
    const values = extractMoneyValues("Paguei R$ 150,00 e R$ 80,50");
    expect(values).toEqual([150, 80.5]);
  });

  it("extracts R$ value without cents", () => {
    const values = extractMoneyValues("Total: R$500");
    expect(values).toEqual([500]);
  });

  it("extracts R$ with thousands separator", () => {
    const values = extractMoneyValues("Salário: R$ 5.000,00");
    expect(values).toEqual([5000]);
  });

  it("extracts $ USD values", () => {
    const values = extractMoneyValues("Price: $100.00 and $50.00");
    expect(values).toEqual([100, 50]);
  });

  it("returns empty array for text without values", () => {
    expect(extractMoneyValues("Texto sem valor monetário")).toEqual([]);
  });

  it("handles mixed BRL and USD", () => {
    const values = extractMoneyValues("R$ 100,00 and $50.00");
    expect(values.length).toBe(2);
    expect(values[0]).toBe(100);
    expect(values[1]).toBe(50);
  });
});

describe("sumMoneyValues", () => {
  it("sums correctly", () => {
    expect(sumMoneyValues([150, 80.5, 20])).toBeCloseTo(250.5);
  });

  it("returns 0 for empty array", () => {
    expect(sumMoneyValues([])).toBe(0);
  });
});
