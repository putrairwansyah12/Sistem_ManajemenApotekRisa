import { useState } from "react";
import { Plus, Save, Trash2, X } from "lucide-react";

const MAX_SALE_AMOUNT = 999999999999.99;

export function SaleEditModal({ sale, products, money, onClose, onSave }) {
  const [items, setItems] = useState(() =>
    sale.detail.map((detail) => ({
      produkId: String(detail.produkId),
      jumlah: String(detail.jumlah),
    }))
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const originalDetails = new Map(sale.detail.map((detail) => [detail.produkId, detail]));
  const productOptions = new Map(products.map((product) => [product.id, product]));
  for (const detail of sale.detail) {
    if (!productOptions.has(detail.produkId)) {
      productOptions.set(detail.produkId, {
        id: detail.produkId,
        namaProduk: detail.produk?.namaProduk || `Produk #${detail.produkId}`,
        hargaJual: detail.hargaSatuan,
        stok: 0,
        aktif: false,
        satuan: detail.produk?.satuan,
      });
    }
  }

  const subtotal = Number(items.reduce((sum, item) => {
    const productId = Number(item.produkId);
    const previous = originalDetails.get(productId);
    const product = productOptions.get(productId);
    const price = previous ? Number(previous.hargaSatuan) : Number(product?.hargaJual || 0);
    const quantity = Number(item.jumlah);
    return sum + (Number.isFinite(price) && Number.isFinite(quantity) ? price * quantity : 0);
  }, 0).toFixed(2));
  const discount = Number(sale.potongan || 0);
  const total = subtotal - discount;
  const invalidSubtotal = !Number.isFinite(subtotal) || subtotal > MAX_SALE_AMOUNT;
  const duplicateProducts = items.some((item, index) =>
    items.some((other, otherIndex) => otherIndex !== index && other.produkId === item.produkId)
  );
  const invalidRows = items.length === 0 || items.some((item) => {
    const productId = Number(item.produkId);
    const quantity = Number(item.jumlah);
    const product = productOptions.get(productId);
    const originalQuantity =
      sale.detail.find((detail) => detail.produkId === productId)?.jumlah || 0;
    const maximumQuantity = Math.min(
      10000,
      product?.aktif ? (product.stok || 0) + originalQuantity : originalQuantity
    );
    return (
      !productId ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > maximumQuantity ||
      (!product?.aktif && !originalDetails.has(productId))
    );
  });
  const invalidDiscount = !Number.isFinite(discount) || discount < 0 || discount > subtotal;

  function updateItem(index, changes) {
    setItems((current) =>
      current.map((item, itemIndex) => (itemIndex === index ? { ...item, ...changes } : item))
    );
    setError("");
  }

  function addItem() {
    setItems((current) => [...current, { produkId: "", jumlah: "1" }]);
    setError("");
  }

  function removeItem(index) {
    setItems((current) => current.filter((_, itemIndex) => itemIndex !== index));
    setError("");
  }

  async function submit(event) {
    event.preventDefault();
    if (invalidRows || duplicateProducts || invalidDiscount) {
      setError(
        invalidSubtotal
          ? "Subtotal baru melebihi batas transaksi."
          : duplicateProducts
          ? "Pilih produk yang berbeda pada setiap baris."
          : invalidDiscount
            ? "Diskon transaksi lebih besar dari subtotal baru."
            : "Pilih produk dan masukkan jumlah barang yang valid."
      );
      return;
    }

    setSaving(true);
    setError("");
    try {
      await onSave(
        sale,
        items.map((item) => ({ produkId: Number(item.produkId), jumlah: Number(item.jumlah) }))
      );
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-xs">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="sale-edit-title"
        className="my-auto max-h-[calc(100vh-2rem)] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:p-6"
      >
        <div className="mb-4 flex items-start justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 id="sale-edit-title" className="text-sm font-bold text-slate-900">
              Ubah Barang Transaksi
            </h2>
            <p className="mt-1 text-xs text-slate-500">{sale.kodeTransaksi}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Tutup"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <p className="text-xs leading-relaxed text-slate-500">
            Barang yang tetap sama memakai harga transaksi semula. Barang pengganti memakai harga jual saat ini.
            Stok dan total akan disesuaikan saat disimpan; diskon dan biaya lain tetap.
          </p>

          <div className="space-y-2">
            {items.map((item, index) => {
              const productId = Number(item.produkId);
              const product = productOptions.get(productId);
              const previous = originalDetails.get(productId);
              const unitPrice = previous
                ? Number(previous.hargaSatuan)
                : Number(product?.hargaJual || 0);
              const originalQuantity =
                sale.detail.find((detail) => detail.produkId === productId)?.jumlah || 0;
              const maximumQuantity = Math.min(
                10000,
                product?.aktif ? (product.stok || 0) + originalQuantity : originalQuantity
              );

              return (
                <div
                  key={index}
                  className="grid grid-cols-[minmax(0,1fr)_64px_32px] items-end gap-1.5 rounded-xl border border-slate-100 p-2 sm:grid-cols-[minmax(0,1fr)_88px_36px] sm:gap-2 sm:p-3"
                >
                  <div className="min-w-0">
                    <label
                      htmlFor={`sale-product-${index}`}
                      className="mb-1 block text-[11px] font-semibold text-slate-600"
                    >
                      Barang
                    </label>
                    <select
                      id={`sale-product-${index}`}
                      value={item.produkId}
                      onChange={(event) => updateItem(index, { produkId: event.target.value })}
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800"
                    >
                      <option value="">Pilih obat</option>
                      {[...productOptions.values()].map((option) => {
                        const duplicated = items.some(
                          (other, otherIndex) =>
                            otherIndex !== index && Number(other.produkId) === option.id
                        );
                        const isOriginal = originalDetails.has(option.id);
                        const disabled =
                          duplicated ||
                          (!option.aktif && option.id !== productId) ||
                          (option.stok < 1 && !isOriginal && option.id !== productId);
                        const price = isOriginal
                          ? Number(originalDetails.get(option.id).hargaSatuan)
                          : Number(option.hargaJual);

                        return (
                          <option key={option.id} value={option.id} disabled={disabled}>
                            {option.namaProduk} · {money(price)}
                            {!option.aktif ? " · nonaktif" : ""}
                          </option>
                        );
                      })}
                    </select>
                    {product && (
                      <p className="mt-1 text-[10px] text-slate-400">
                        {money(unitPrice)} / {product.satuan?.kode || "unit"} · stok saat ini{" "}
                        {product.stok || 0}, tersedia setelah koreksi hingga {maximumQuantity}
                      </p>
                    )}
                  </div>
                  <div>
                    <label
                      htmlFor={`sale-quantity-${index}`}
                      className="mb-1 block text-[11px] font-semibold text-slate-600"
                    >
                      Jumlah
                    </label>
                    <input
                      id={`sale-quantity-${index}`}
                      type="number"
                      min="1"
                      max={maximumQuantity}
                      step="1"
                      value={item.jumlah}
                      onChange={(event) => updateItem(index, { jumlah: event.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-2 py-2 text-xs text-slate-800"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(index)}
                    disabled={items.length === 1 || saving}
                    aria-label={`Hapus baris barang ${index + 1}`}
                    title="Hapus barang"
                    className="mb-px rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={addItem}
            disabled={items.length >= 100 || saving}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold text-[#5936A8] transition-colors hover:bg-purple-50 disabled:opacity-40"
          >
            <Plus size={14} />
            Tambah barang
          </button>

          <div className="rounded-xl bg-slate-50 p-3 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal baru</span>
              <span>{money(subtotal)}</span>
            </div>
            {discount > 0 && (
              <div className="mt-1 flex justify-between text-slate-600">
                <span>Diskon (tetap)</span>
                <span>-{money(discount)}</span>
              </div>
            )}
            <div className="mt-2 flex justify-between border-t border-slate-200 pt-2 font-bold text-slate-900">
              <span>Total baru</span>
              <span>{money(total)}</span>
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving || invalidRows || duplicateProducts || invalidDiscount || invalidSubtotal}
              className="inline-flex items-center gap-2 rounded-xl bg-[#5936A8] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#472985] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Save size={14} />
              {saving ? "Menyimpan..." : "Simpan perubahan"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
