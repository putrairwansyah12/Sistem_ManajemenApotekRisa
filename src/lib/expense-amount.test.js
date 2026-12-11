import { describe, expect, it } from "vitest";
import { parseExpenseAmount } from "./expense-amount";

describe("parseExpenseAmount", () => {
  it("accepts full Rupiah amounts with or without thousands separators", () => {
    expect(parseExpenseAmount("100.000")).toBe(100000);
    expect(parseExpenseAmount("100000")).toBe(100000);
    expect(parseExpenseAmount("1.000,25")).toBe(1000.25);
  });

  it("rejects malformed separators and more than two decimal places", () => {
    expect(() => parseExpenseAmount("10.00")).toThrow(RangeError);
    expect(() => parseExpenseAmount("1.234,567")).toThrow(RangeError);
  });
});
