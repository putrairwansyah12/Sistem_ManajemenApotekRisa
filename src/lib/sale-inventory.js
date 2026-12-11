import { getStockAvailability } from "./inventory";

const MAX_PRODUCT_STOCK = 2147483647;

export async function restoreSaleStock(tx, product, quantity) {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new TypeError("Jumlah stok yang dikembalikan tidak valid.");
  }
  if (product.stok > MAX_PRODUCT_STOCK - quantity) {
    throw new RangeError(`Stok ${product.namaProduk} akan melebihi batas database.`);
  }

  const restored = await tx.produk.updateMany({
    where: { id: product.id, stok: { lte: MAX_PRODUCT_STOCK - quantity } },
    data: { stok: { increment: quantity } },
  });
  if (restored.count !== 1) {
    throw new RangeError("Stok produk berubah. Muat ulang data dan coba lagi.");
  }
}

export async function consumeSaleStock(tx, product, quantity, now = new Date()) {
  const batches = await tx.batchProduk.findMany({
    where: { produkId: product.id, jumlah: { gt: 0 } },
    orderBy: { tanggalKedaluwarsa: "asc" },
    select: { id: true, jumlah: true, tanggalKedaluwarsa: true },
  });
  const availability = getStockAvailability(product.stok, batches, now);
  if (quantity > availability.sellableStock) {
    throw new RangeError(`Stok batch yang belum kedaluwarsa untuk ${product.namaProduk} tidak mencukupi.`);
  }

  const updated = await tx.produk.updateMany({
    where: { id: product.id, aktif: true, stok: { gte: quantity } },
    data: { stok: { decrement: quantity } },
  });
  if (updated.count !== 1) {
    throw new RangeError("Stok berubah atau tidak lagi mencukupi. Muat ulang data.");
  }

  let remaining = Math.min(quantity, availability.sellableBatchStock);
  const today = new Date(now);
  today.setUTCHours(0, 0, 0, 0);
  for (const batch of batches) {
    if (remaining === 0) break;
    if (new Date(batch.tanggalKedaluwarsa) < today) continue;
    const taken = Math.min(remaining, batch.jumlah);
    const batchUpdate = await tx.batchProduk.updateMany({
      where: { id: batch.id, jumlah: { gte: taken } },
      data: { jumlah: { decrement: taken } },
    });
    if (batchUpdate.count !== 1) {
      throw new RangeError("Stok batch berubah. Muat ulang dan coba lagi.");
    }
    remaining -= taken;
  }

  if (remaining !== 0) {
    throw new RangeError("Stok batch berubah. Muat ulang dan coba lagi.");
  }
}
