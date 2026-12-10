import { ApiError, apiError, jsonBody, requireUser } from "../../../lib/auth";
import { calculatePrice } from "../../../lib/pricing";
import { prisma } from "../../../lib/prisma";

export async function POST(request) {
  try {
    const user = await requireUser(["PEMILIK"]);
    const body = await jsonBody(request);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      throw new ApiError("Format data kalkulasi tidak valid.");
    }

    // -------------------------------------------------------------
    // 1. BULK / MASSAL MODE
    // -------------------------------------------------------------
    if (body.bulk === true) {
      if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 1000) {
        throw new ApiError("Daftar item untuk kalkulasi massal tidak valid (maksimal 1.000 produk per batch).");
      }

      const params = body.parameters || {};
      const simpan = body.simpan === true;
      const simpanHpp = body.simpanHpp === true;

      const items = body.items.map((item) => {
        if (!item || typeof item !== "object" || Array.isArray(item)) {
          throw new ApiError("Terdapat produk yang tidak valid dalam daftar massal.");
        }
        const produkId = Number(item.produkId);
        if (!Number.isInteger(produkId) || produkId < 1) {
          throw new ApiError("Terdapat produk yang tidak valid dalam daftar massal.");
        }
        return { ...item, produkId };
      });
      const productIds = items.map((item) => item.produkId);
      if (new Set(productIds).size !== productIds.length) {
        throw new ApiError("Terdapat produk yang tidak valid dalam daftar massal.");
      }

      const calculations = items.map((item) => {
        let calculation;
        try {
          calculation = calculatePrice({
            hpp: Number(item.hpp || 0),
            persenBiayaAdmin: params.persenBiayaAdmin,
            biayaAdminMode: params.biayaAdminMode,
            persenPajak: params.persenPajak,
            pajakMode: params.pajakMode,
            biayaPengemasan: params.biayaPengemasan,
            pengemasanMode: params.pengemasanMode,
            biayaLayanan: params.biayaLayanan,
            layananMode: params.layananMode,
            biayaGratisOngkir: params.biayaGratisOngkir,
            gratisOngkirMode: params.gratisOngkirMode,
            persenTargetLaba: params.persenTargetLaba,
            targetLabaMode: params.targetLabaMode,
          });
        } catch (error) {
          if (error instanceof TypeError || error instanceof RangeError) {
            throw new ApiError(`Kalkulasi produk ${item.produkId} gagal: ${error.message}`);
          }
          throw error;
        }
        return { produkId: item.produkId, calculation };
      });

      if (!simpan) {
        return Response.json({ calculations });
      }

      // Save bulk prices in transaction
      const result = await prisma.$transaction(async (tx) => {
        const currentProducts = await tx.produk.findMany({
          where: { id: { in: productIds }, aktif: true },
          select: { id: true, hargaJual: true, hpp: true, namaProduk: true },
        });
        const currentMap = new Map(currentProducts.map((p) => [p.id, p]));
        if (currentMap.size !== productIds.length) {
          throw new ApiError("Satu atau lebih produk tidak tersedia.", 404);
        }

        for (const item of calculations) {
          const current = currentMap.get(item.produkId);
          const calc = item.calculation;

          const savedCalc = await tx.kalkulasiHarga.create({
            data: {
              produkId: item.produkId,
              userId: user.id,
              ...calc,
            },
          });

          await tx.produk.update({
            where: { id: item.produkId },
            data: {
              ...(simpanHpp ? { hpp: calc.hpp } : {}),
              hargaJual: calc.hargaJual,
            },
          });

          if (Number(current.hargaJual) !== calc.hargaJual) {
            await tx.riwayatHarga.create({
              data: {
                produkId: item.produkId,
                userId: user.id,
                kalkulasiId: savedCalc.id,
                jenisHarga: "JUAL",
                hargaLama: current.hargaJual,
                hargaBaru: calc.hargaJual,
              },
            });
          }

          if (simpanHpp && Number(current.hpp) !== calc.hpp) {
            await tx.riwayatHarga.create({
              data: {
                produkId: item.produkId,
                userId: user.id,
                kalkulasiId: savedCalc.id,
                jenisHarga: "HPP",
                hargaLama: current.hpp,
                hargaBaru: calc.hpp,
              },
            });
          }
        }

        return { count: calculations.length };
      });

      return Response.json({ success: true, count: result.count });
    }

    // -------------------------------------------------------------
    // 2. SINGLE MODE (Original Behavior)
    // -------------------------------------------------------------
    const produkId = Number(body.produkId);
    if (!Number.isInteger(produkId) || produkId < 1) throw new ApiError("Produk tidak valid.");

    let calculation;
    try {
      calculation = calculatePrice(body);
    } catch (error) {
      if (error instanceof TypeError || error instanceof RangeError) throw new ApiError(error.message);
      throw error;
    }

    const product = await prisma.produk.findFirst({
      where: { id: produkId, aktif: true },
      select: { id: true, hargaJual: true, hpp: true },
    });
    if (!product) throw new ApiError("Produk tidak ditemukan.", 404);

    if (body.simpan !== true) return Response.json({ calculation });
    const simpanHpp = body.simpanHpp !== false;

    const result = await prisma.$transaction(async (tx) => {
      const current = await tx.produk.findFirst({ where: { id: produkId, aktif: true } });
      if (!current) throw new ApiError("Produk tidak ditemukan.", 404);

      const saved = await tx.kalkulasiHarga.create({
        data: {
          produkId,
          userId: user.id,
          ...calculation,
        },
      });
      const updatedProduct = await tx.produk.update({
        where: { id: produkId },
        data: { ...(simpanHpp ? { hpp: calculation.hpp } : {}), hargaJual: calculation.hargaJual },
        include: { kategori: true, satuan: true },
      });

      if (Number(current.hargaJual) !== calculation.hargaJual) {
        await tx.riwayatHarga.create({
          data: {
            produkId,
            userId: user.id,
            kalkulasiId: saved.id,
            jenisHarga: "JUAL",
            hargaLama: current.hargaJual,
            hargaBaru: calculation.hargaJual,
          },
        });
      }
      if (simpanHpp && Number(current.hpp) !== calculation.hpp) {
        await tx.riwayatHarga.create({
          data: {
            produkId,
            userId: user.id,
            kalkulasiId: saved.id,
            jenisHarga: "HPP",
            hargaLama: current.hpp,
            hargaBaru: calculation.hpp,
          },
        });
      }

      return { calculation: saved, product: updatedProduct };
    });

    return Response.json(result);
  } catch (error) {
    return apiError(error);
  }
}
