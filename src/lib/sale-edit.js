const MAX_SALE_LINES = 100;
const MAX_PRODUCT_QUANTITY = 10000;
const MAX_AMOUNT = 999999999999.99;

function roundMoney(value) {
  return Number(value.toFixed(2));
}

export function parseSaleItems(items) {
  if (!Array.isArray(items) || items.length < 1 || items.length > MAX_SALE_LINES) {
    throw new RangeError("Transaksi harus memiliki 1–100 baris barang.");
  }

  const quantities = new Map();
  for (const item of items) {
    const produkId = Number(item?.produkId);
    const jumlah = Number(item?.jumlah);
    if (!Number.isInteger(produkId) || produkId < 1 || !Number.isInteger(jumlah) || jumlah < 1 || jumlah > MAX_PRODUCT_QUANTITY) {
      throw new RangeError("Produk atau jumlah barang pada transaksi tidak valid.");
    }

    const combinedQuantity = (quantities.get(produkId) || 0) + jumlah;
    if (combinedQuantity > MAX_PRODUCT_QUANTITY) {
      throw new RangeError("Jumlah produk dalam transaksi melebihi batas.");
    }
    quantities.set(produkId, combinedQuantity);
  }

  return [...quantities].map(([produkId, jumlah]) => ({ produkId, jumlah }));
}

export function calculateSaleStockDeltas(previousDetails, items) {
  const previousQuantities = new Map();
  for (const detail of previousDetails) {
    previousQuantities.set(
      detail.produkId,
      (previousQuantities.get(detail.produkId) || 0) + detail.jumlah
    );
  }

  const nextQuantities = new Map(items.map(({ produkId, jumlah }) => [produkId, jumlah]));
  const productIds = new Set([...previousQuantities.keys(), ...nextQuantities.keys()]);

  return [...productIds].map((produkId) => {
    const oldQuantity = previousQuantities.get(produkId) || 0;
    const newQuantity = nextQuantities.get(produkId) || 0;
    return {
      produkId,
      oldQuantity,
      newQuantity,
      delta: newQuantity - oldQuantity,
    };
  });
}

export function buildEditedSaleDetails(items, previousDetails, productsById) {
  const previousByProductId = new Map(
    previousDetails.map((detail) => [detail.produkId, detail])
  );

  return items.map(({ produkId, jumlah }) => {
    const product = productsById.get(produkId);
    if (!product) throw new RangeError("Satu atau lebih produk tidak tersedia.");

    const previous = previousByProductId.get(produkId);
    const hargaSatuan = Number(previous ? previous.hargaSatuan : product.hargaJual);
    const hppSatuan = Number(previous ? previous.hppSatuan : product.hpp);
    const subtotal = roundMoney(hargaSatuan * jumlah);
    if (
      !Number.isFinite(hargaSatuan) ||
      hargaSatuan < 0 ||
      !Number.isFinite(hppSatuan) ||
      hppSatuan < 0 ||
      !Number.isFinite(subtotal) ||
      subtotal > MAX_AMOUNT
    ) {
      throw new RangeError("Nilai barang melebihi batas transaksi.");
    }

    return { produkId, jumlah, hargaSatuan, hppSatuan, subtotal };
  });
}

export function calculateEditedSaleAmounts(details, potongan) {
  const subtotal = roundMoney(details.reduce((sum, detail) => sum + detail.subtotal, 0));
  const discount = Number(potongan);
  if (!Number.isFinite(subtotal) || subtotal > MAX_AMOUNT) {
    throw new RangeError("Nilai transaksi melebihi batas database.");
  }
  if (!Number.isFinite(discount) || discount < 0 || discount > subtotal) {
    throw new RangeError("Diskon transaksi melebihi subtotal barang yang baru.");
  }

  return { subtotal, total: roundMoney(subtotal - discount) };
}
