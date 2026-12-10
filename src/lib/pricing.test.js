import { describe, expect, it } from "vitest";
import { calculatePrice, getCalculatorHpp } from "./pricing";

describe("calculatePrice", () => {
  it("uses the saved HPP before purchase price", () => {
    expect(getCalculatorHpp({ hpp: "1200.00", hargaBeli: "1000.00" })).toEqual({
      value: 1200,
      source: "hpp",
    });
  });

  it("falls back to purchase price when saved HPP is zero", () => {
    expect(getCalculatorHpp({ hpp: "0", hargaBeli: "1000.00" })).toEqual({
      value: 1000,
      source: "hargaBeli",
    });
  });

  it("calculates a whole-rupiah selling price and net profit", () => {
    expect(calculatePrice({
      hpp: 100,
      persenBiayaAdmin: 10,
      persenPajak: 0,
      biayaPengemasan: 20,
      biayaLayanan: 10,
      biayaGratisOngkir: 0,
      persenTargetLaba: 20,
    })).toEqual({
      hpp: 100,
      persenBiayaAdmin: 10,
      persenPajak: 0,
      biayaPengemasan: 20,
      biayaLayanan: 10,
      biayaGratisOngkir: 0,
      persenTargetLaba: 20,
      hargaJual: 186,
      labaKotor: 86,
      labaBersih: 37.4,
    });
  });

  it("includes tax and shipping in price and profit calculations", () => {
    expect(calculatePrice({
      hpp: 100,
      persenBiayaAdmin: 10,
      persenPajak: 5,
      biayaPengemasan: 10,
      biayaLayanan: 5,
      biayaGratisOngkir: 15,
      persenTargetLaba: 20,
    })).toEqual({
      hpp: 100,
      persenBiayaAdmin: 10,
      persenPajak: 5,
      biayaPengemasan: 10,
      biayaLayanan: 5,
      biayaGratisOngkir: 15,
      persenTargetLaba: 20,
      hargaJual: 200,
      labaKotor: 100,
      labaBersih: 40,
    });
  });

  it("rejects combined admin, tax, and profit target of 100 percent", () => {
    expect(() => calculatePrice({
      hpp: 100,
      persenBiayaAdmin: 80,
      persenPajak: 0,
      biayaPengemasan: 0,
      biayaLayanan: 0,
      biayaGratisOngkir: 0,
      persenTargetLaba: 20,
    })).toThrow(/kurang dari 100%/);
  });

  it("rejects negative values and percentages with excess precision", () => {
    const input = {
      hpp: 100,
      persenBiayaAdmin: 10,
      persenPajak: 0,
      biayaPengemasan: 0,
      biayaLayanan: 0,
      biayaGratisOngkir: 0,
      persenTargetLaba: 10,
    };
    expect(() => calculatePrice({ ...input, hpp: -1 })).toThrow(/HPP/);
    expect(() => calculatePrice({ ...input, persenBiayaAdmin: 1.234 })).toThrow(/dua angka desimal/);
  });

  it("supports percentage mode for packaging, service, and free shipping", () => {
    const res = calculatePrice({
      hpp: 10000,
      persenBiayaAdmin: 5,
      biayaAdminMode: "percent",
      persenPajak: 0,
      pajakMode: "percent",
      biayaPengemasan: 5,
      pengemasanMode: "percent",
      biayaLayanan: 5,
      layananMode: "percent",
      biayaGratisOngkir: 5,
      gratisOngkirMode: "percent",
      persenTargetLaba: 30,
      targetLabaMode: "percent",
    });
    expect(res.hargaJual).toBe(20000);
    expect(res.biayaPengemasan).toBe(1000);
    expect(res.biayaLayanan).toBe(1000);
    expect(res.biayaGratisOngkir).toBe(1000);
    expect(res.labaBersih).toBe(6000);
  });

  it("supports rupiah mode for admin, tax, and target margin", () => {
    const res = calculatePrice({
      hpp: 10000,
      persenBiayaAdmin: 1250,
      biayaAdminMode: "rupiah",
      persenPajak: 250,
      pajakMode: "rupiah",
      biayaPengemasan: 500,
      pengemasanMode: "rupiah",
      biayaLayanan: 0,
      layananMode: "rupiah",
      biayaGratisOngkir: 0,
      gratisOngkirMode: "rupiah",
      persenTargetLaba: 3000,
      targetLabaMode: "rupiah",
    });
    expect(res.hargaJual).toBe(15000);
    expect(res.labaBersih).toBe(3000);
  });

  it("rejects combined percentages reaching 100 percent across any toggled fields", () => {
    expect(() => calculatePrice({
      hpp: 1000,
      persenBiayaAdmin: 50,
      biayaAdminMode: "percent",
      persenPajak: 0,
      pajakMode: "percent",
      biayaPengemasan: 25,
      pengemasanMode: "percent",
      biayaLayanan: 25,
      layananMode: "percent",
      biayaGratisOngkir: 0,
      gratisOngkirMode: "rupiah",
      persenTargetLaba: 0,
      targetLabaMode: "percent",
    })).toThrow(/kurang dari 100%/);
  });
});
