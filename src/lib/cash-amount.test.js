import { describe, expect, it } from "vitest";
import { parseCashAmount } from "./cash-amount";

describe("parseCashAmount", () => {
  it("accepts plain and Indonesian thousands-separated amounts", () => {
    expect(parseCashAmount("200000")).toBe(200000);
    expect(parseCashAmount("200.000")).toBe(200000);
    expect(parseCashAmount("1.250.000")).toBe(1250000);
  });

  it("rejects malformed or unsafe amounts", () => {
    expect(parseCashAmount("200.00")).toBeNull();
    expect(parseCashAmount("Rp 200.000")).toBeNull();
    expect(parseCashAmount("9007199254740992")).toBeNull();
  });
});
