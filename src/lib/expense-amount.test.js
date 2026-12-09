import { describe, expect, it } from "vitest";
import { parseExpenseAmount } from "./expense-amount";

describe("parseExpenseAmount", () => {
  it("converts the entered thousands of rupiah to rupiah", () => {
    expect(parseExpenseAmount("100")).toBe(100000);
    expect(parseExpenseAmount("1.25")).toBe(1250);
  });

  it("rejects amounts with more than two decimal places", () => {
    expect(() => parseExpenseAmount("1.234")).toThrow(RangeError);
  });
});
