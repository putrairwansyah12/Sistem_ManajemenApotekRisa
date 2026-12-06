import { describe, expect, it } from "vitest";
import { isLowStock, LOW_STOCK_THRESHOLD } from "./product-stock";

describe("isLowStock", () => {
  it("uses 10 as the inclusive low-stock threshold", () => {
    expect(LOW_STOCK_THRESHOLD).toBe(10);
    expect(isLowStock(10)).toBe(true);
    expect(isLowStock(11)).toBe(false);
  });
});
