import { ApiError, apiError, jsonBody, requireUser } from "../../../../lib/auth";
import { withBusinessDate } from "../../../../lib/finance";
import { prisma } from "../../../../lib/prisma";

export async function PATCH(request, { params }) {
  try {
    await requireUser(["PEMILIK"]);
    const id = Number((await params).id);
    if (!Number.isInteger(id) || id < 1) throw new ApiError("ID transaksi tidak valid.");

    const body = await jsonBody(request);
    if (!body || typeof body !== "object" || Array.isArray(body) || typeof body.tanggal !== "string") {
      throw new ApiError("Tanggal transaksi tidak valid.");
    }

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
