function amount(value, label) {
  if ((typeof value !== "number" && typeof value !== "string") || (typeof value === "string" && !value.trim())) {
    throw new TypeError(`${label} wajib berupa angka.`);
  }
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 9999999999.99) {
    throw new RangeError(`${label} harus bernilai nol atau lebih.`);
  }
  return parsed;
}

function percentage(value, label) {
  const parsed = amount(value, label);
  if (Math.abs(parsed * 100 - Math.round(parsed * 100)) > 1e-8) {
    throw new RangeError(`${label} maksimal dua angka desimal.`);
  }
  return parsed;
}

function costComponent(value, mode, label) {
  if (mode !== "percent" && mode !== "rupiah") {
    throw new TypeError(`Mode satuan ${label} harus persen atau rupiah.`);
  }
  if (mode === "percent") {
    return { mode, pct: percentage(value, `Persentase ${label}`), rp: 0 };
  }
  return { mode, pct: 0, rp: amount(value, `Nominal ${label}`) };
}

export function getCalculatorHpp(product) {
  const hpp = Number(product?.hpp);
  if (Number.isFinite(hpp) && hpp > 0) return { value: hpp, source: "hpp" };

  const hargaBeli = Number(product?.hargaBeli);
  if (Number.isFinite(hargaBeli) && hargaBeli >= 0) return { value: hargaBeli, source: "hargaBeli" };

  return { value: 0, source: "hpp" };
}

export function calculatePrice(input) {
  const hpp = amount(input.hpp, "HPP");
  const admin = costComponent(input.persenBiayaAdmin, input.biayaAdminMode || "percent", "biaya admin");
  const pajak = costComponent(input.persenPajak ?? 0, input.pajakMode || "percent", "pajak");
  const pengemasan = costComponent(input.biayaPengemasan, input.pengemasanMode || "rupiah", "biaya pengemasan");
  const layanan = costComponent(input.biayaLayanan, input.layananMode || "rupiah", "biaya layanan");
  const gratisOngkir = costComponent(input.biayaGratisOngkir ?? 0, input.gratisOngkirMode || "rupiah", "biaya gratis ongkir");
  const targetLaba = costComponent(input.persenTargetLaba, input.targetLabaMode || "percent", "target laba");

  const totalPercent =
    admin.pct + pajak.pct + pengemasan.pct + layanan.pct + gratisOngkir.pct + targetLaba.pct;
  const denominator = 1 - totalPercent / 100;

  if (denominator <= 0) {
    throw new RangeError("Jumlah persentase biaya dan target laba harus kurang dari 100%.");
  }

  const totalFixedCosts =
    admin.rp + pajak.rp + pengemasan.rp + layanan.rp + gratisOngkir.rp + targetLaba.rp;
  const hargaJual = Math.ceil((hpp + totalFixedCosts) / denominator);
  if (!Number.isSafeInteger(hargaJual) || hargaJual > 9999999999.99) {
    throw new RangeError("Hasil harga jual melebihi batas database.");
  }

  const labaKotor = Number((hargaJual - hpp).toFixed(2));
  const totalFeePercent = admin.pct + pajak.pct + pengemasan.pct + layanan.pct + gratisOngkir.pct;
  const totalFeeRupiah = admin.rp + pajak.rp + pengemasan.rp + layanan.rp + gratisOngkir.rp;
  const labaBersih = Number((labaKotor - (hargaJual * totalFeePercent) / 100 - totalFeeRupiah).toFixed(2));

  const toEffectivePct = (rp) =>
    hargaJual > 0 ? Math.min(999.99, Number(((rp / hargaJual) * 100).toFixed(2))) : 0;
  const toResolvedRp = (pct) => Number(((hargaJual * pct) / 100).toFixed(2));

  return {
    hpp,
    persenBiayaAdmin: admin.mode === "percent" ? admin.pct : toEffectivePct(admin.rp),
    persenPajak: pajak.mode === "percent" ? pajak.pct : toEffectivePct(pajak.rp),
    biayaPengemasan: pengemasan.mode === "rupiah" ? pengemasan.rp : toResolvedRp(pengemasan.pct),
    biayaLayanan: layanan.mode === "rupiah" ? layanan.rp : toResolvedRp(layanan.pct),
    biayaGratisOngkir: gratisOngkir.mode === "rupiah" ? gratisOngkir.rp : toResolvedRp(gratisOngkir.pct),
    persenTargetLaba: targetLaba.mode === "percent" ? targetLaba.pct : toEffectivePct(targetLaba.rp),
    hargaJual,
    labaKotor,
    labaBersih,
  };
}
