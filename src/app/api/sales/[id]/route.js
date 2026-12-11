import { ApiError, apiError, jsonBody, requireUser } from "../../../../lib/auth";
import { withBusinessDate } from "../../../../lib/finance";
import {
  buildEditedSaleDetails,
  calculateEditedSaleAmounts,
  calculateSaleStockDeltas,
  parseSaleItems,
} from "../../../../lib/sale-edit";
import { consumeSaleStock, restoreSaleStock } from "../../../../lib/sale-inventory";
import { prisma } from "../../../../lib/prisma";

async function updateSaleItems(id, rawItems) {
  let items;
  try {
    items = parseSaleItems(rawItems);
  } catch (error) {
    if (error instanceof RangeError) throw new ApiError(error.message);
    throw error;
  }

  return prisma.$transaction(async (tx) => {
    const existing = await tx.transaksiPenjualan.findFirst({
      where: { id, diarsipkan: false },
      include: { detail: true },
    });
    if (!existing) throw new ApiError("Transaksi tidak ditemukan atau sudah diarsipkan.", 404);

    const stockDeltas = calculateSaleStockDeltas(existing.detail, items);
    const products = await tx.produk.findMany({
      where: { id: { in: stockDeltas.map(({ produkId }) => produkId) } },
    });
    const productsById = new Map(products.map((product) => [product.id, product]));
    if (productsById.size !== stockDeltas.length) {
      throw new ApiError("Satu atau lebih produk transaksi tidak ditemukan.", 404);
    }

    let details;
    let amounts;
    try {
      details = buildEditedSaleDetails(items, existing.detail, productsById);
      amounts = calculateEditedSaleAmounts(details, existing.potongan);
    } catch (error) {
      if (error instanceof RangeError) throw new ApiError(error.message);
      throw error;
    }

    for (const { produkId, delta } of stockDeltas) {
      if (delta === 0) continue;

      const product = productsById.get(produkId);
      if (delta > 0) {
        if (!product.aktif) {
          throw new ApiError(`Produk ${product.namaProduk} sudah tidak aktif dan stoknya tidak dapat ditambah ke transaksi.`);
        }
        try {
          await consumeSaleStock(tx, product, delta);
        } catch (error) {
          if (error instanceof RangeError || error instanceof TypeError) {
            throw new ApiError(error.message, 409);
          }
          throw error;
        }
        continue;
      }

      const restoredQuantity = -delta;
      try {
        await restoreSaleStock(tx, product, restoredQuantity);
      } catch (error) {
        if (error instanceof RangeError || error instanceof TypeError) {
          throw new ApiError(error.message, 409);
        }
        throw error;
      }
    }

    await tx.detailPenjualan.deleteMany({ where: { transaksiId: id } });
    await tx.detailPenjualan.createMany({
      data: details.map((detail) => ({ ...detail, transaksiId: id })),
    });

    const updated = await tx.transaksiPenjualan.updateMany({
      where: { id, diarsipkan: false },
      data: { total: amounts.total },
    });
    if (updated.count !== 1) {
      throw new ApiError("Transaksi tidak ditemukan atau sudah diarsipkan.", 404);
    }

    return { ok: true, ...amounts };
  });
}

export async function PATCH(request, { params }) {
  try {
    await requireUser(["PEMILIK"]);
    const id = Number((await params).id);
    if (!Number.isInteger(id) || id < 1) throw new ApiError("ID transaksi tidak valid.");

    const body = await jsonBody(request);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new ApiError("Data transaksi tidak valid.");
    }

    if (Object.prototype.hasOwnProperty.call(body, "items")) {
      return Response.json(await updateSaleItems(id, body.items));
    }
    if (typeof body.tanggal !== "string") throw new ApiError("Tanggal transaksi tidak valid.");

    const existing = await prisma.transaksiPenjualan.findFirst({
      where: { id, diarsipkan: false },
      select: { tanggal: true },
    });
    if (!existing) throw new ApiError("Transaksi tidak ditemukan atau sudah diarsipkan.", 404);

    let tanggal;
    try {
      tanggal = withBusinessDate(existing.tanggal, body.tanggal);
    } catch (error) {
      if (error instanceof RangeError) throw new ApiError(error.message);
      throw error;
    }

    const result = await prisma.transaksiPenjualan.updateMany({
      where: { id, diarsipkan: false },
      data: { tanggal },
    });
    if (result.count !== 1) throw new ApiError("Transaksi tidak ditemukan atau sudah diarsipkan.", 404);
    return Response.json({ ok: true, tanggal });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(_request, { params }) {
  try {
    await requireUser(["PEMILIK"]);
    const id = Number((await params).id);
    if (!Number.isInteger(id) || id < 1) throw new ApiError("ID transaksi tidak valid.");

    const result = await prisma.transaksiPenjualan.updateMany({
      where: { id, diarsipkan: false },
      data: { diarsipkan: true },
    });
    if (result.count !== 1) throw new ApiError("Transaksi tidak ditemukan atau sudah diarsipkan.", 404);
    return Response.json({ ok: true });
  } catch (error) {
    return apiError(error);
  }
}
