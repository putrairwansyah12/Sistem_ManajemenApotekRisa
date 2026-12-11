import { describe, expect, it } from "vitest";
import { consumeSaleStock, restoreSaleStock } from "./sale-inventory";

function createTransaction(product, batches) {
  return {
    batchProduk: {
      async findMany() {
        return batches;
      },
      async updateMany({ where, data }) {
        const batch = batches.find((item) => item.id === where.id);
        if (!batch || batch.jumlah < where.jumlah.gte) return { count: 0 };
        batch.jumlah -= data.jumlah.decrement;
        return { count: 1 };
      },
    },
    produk: {
      async updateMany({ where, data }) {
        if (data.stok.decrement !== undefined) {
          if (product.stok < where.stok.gte) return { count: 0 };
          product.stok -= data.stok.decrement;
        } else {
          if (product.stok > where.stok.lte) return { count: 0 };
          product.stok += data.stok.increment;
        }
        return { count: 1 };
      },
    },
  };
}

describe("consumeSaleStock", () => {
  it("decrements sellable batches by earliest expiry and product stock", async () => {
    const now = new Date("2026-12-11T12:00:00.000Z");
    const product = { id: 1, namaProduk: "Obat A", stok: 6 };
    const batches = [
      { id: 3, jumlah: 1, tanggalKedaluwarsa: "2026-12-01T00:00:00.000Z" },
      { id: 1, jumlah: 2, tanggalKedaluwarsa: "2026-12-15T00:00:00.000Z" },
      { id: 2, jumlah: 2, tanggalKedaluwarsa: "2027-01-15T00:00:00.000Z" },
    ];

    await consumeSaleStock(createTransaction(product, batches), product, 3, now);

    expect(product.stok).toBe(3);
    expect(batches.map(({ jumlah }) => jumlah)).toEqual([1, 0, 1]);
  });

  it("rejects quantities exceeding unexpired stock", async () => {
    const product = { id: 1, namaProduk: "Obat A", stok: 2 };
    const batches = [
      { id: 1, jumlah: 2, tanggalKedaluwarsa: "2026-12-01T00:00:00.000Z" },
    ];

    await expect(
      consumeSaleStock(
        createTransaction(product, batches),
        product,
        1,
        new Date("2026-12-11T12:00:00.000Z")
      )
    ).rejects.toThrow("Stok batch yang belum kedaluwarsa");
    expect(product.stok).toBe(2);
  });
});

describe("restoreSaleStock", () => {
  it("adds returned quantities to product stock", async () => {
    const product = { id: 1, namaProduk: "Obat A", stok: 3 };

    await restoreSaleStock(createTransaction(product, []), product, 2);

    expect(product.stok).toBe(5);
  });

  it("rejects stock values beyond the database integer limit", async () => {
    const product = { id: 1, namaProduk: "Obat A", stok: 2147483647 };

    await expect(
      restoreSaleStock(createTransaction(product, []), product, 1)
    ).rejects.toThrow("batas database");
    expect(product.stok).toBe(2147483647);
  });
});
