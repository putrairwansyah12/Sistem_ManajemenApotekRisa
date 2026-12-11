import { describe, expect, it } from "vitest";
import {
  buildEditedSaleDetails,
  calculateEditedSaleAmounts,
  calculateSaleStockDeltas,
  parseSaleItems,
} from "./sale-edit";

describe("parseSaleItems", () => {
  it("combines repeated products and validates quantities", () => {
    expect(parseSaleItems([
      { produkId: "2", jumlah: "1" },
      { produkId: 2, jumlah: 2 },
    ])).toEqual([{ produkId: 2, jumlah: 3 }]);
    expect(() => parseSaleItems([{ produkId: 1, jumlah: 0 }])).toThrow(RangeError);
  });
});

describe("calculateSaleStockDeltas", () => {
  it("returns removed quantities and consumes only added quantities", () => {
    expect(calculateSaleStockDeltas(
      [{ produkId: 1, jumlah: 2 }, { produkId: 2, jumlah: 1 }],
      [{ produkId: 1, jumlah: 3 }, { produkId: 3, jumlah: 4 }]
    )).toEqual([
      { produkId: 1, oldQuantity: 2, newQuantity: 3, delta: 1 },
      { produkId: 2, oldQuantity: 1, newQuantity: 0, delta: -1 },
      { produkId: 3, oldQuantity: 0, newQuantity: 4, delta: 4 },
    ]);
  });
});

describe("buildEditedSaleDetails", () => {
  it("keeps historical prices for existing products and uses current prices for replacements", () => {
    const details = buildEditedSaleDetails(
      [{ produkId: 1, jumlah: 2 }, { produkId: 2, jumlah: 1 }],
      [{ produkId: 1, hargaSatuan: 100, hppSatuan: 70 }],
      new Map([
        [1, { hargaJual: 125, hpp: 80 }],
        [2, { hargaJual: 250, hpp: 150 }],
      ])
    );

    expect(details).toEqual([
      { produkId: 1, jumlah: 2, hargaSatuan: 100, hppSatuan: 70, subtotal: 200 },
      { produkId: 2, jumlah: 1, hargaSatuan: 250, hppSatuan: 150, subtotal: 250 },
    ]);
  });
});

describe("calculateEditedSaleAmounts", () => {
  it("recalculates the total while retaining the transaction discount", () => {
    expect(calculateEditedSaleAmounts([{ subtotal: 1250 }], 250)).toEqual({
      subtotal: 1250,
      total: 1000,
    });
    expect(() => calculateEditedSaleAmounts([{ subtotal: 100 }], 101)).toThrow(/Diskon transaksi/);
  });
});
