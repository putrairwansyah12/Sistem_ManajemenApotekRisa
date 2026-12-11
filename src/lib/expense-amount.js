const MAX_AMOUNT = 999999999999.99;
const INVALID_AMOUNT_MESSAGE =
  "Jumlah biaya harus lebih dari nol dan gunakan format Rupiah yang valid.";

export function parseExpenseAmount(value) {
  if (
    (typeof value !== "number" && typeof value !== "string") ||
    (typeof value === "string" && !value.trim())
  ) {
    throw new RangeError("Jumlah biaya wajib berupa angka.");
  }

  const amount =
    typeof value === "string"
      ? parseAmountText(value.trim())
      : value;

  if (
    !Number.isFinite(amount) ||
    amount <= 0 ||
    amount > MAX_AMOUNT ||
    Math.abs(amount - Number(amount.toFixed(2))) > 0.0001
  ) {
    throw new RangeError(INVALID_AMOUNT_MESSAGE);
  }

  return Number(amount.toFixed(2));
}

function parseAmountText(value) {
  const validFormat =
    /^\d+(?:,\d{1,2})?$/.test(value) ||
    /^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(value);

  if (!validFormat) return NaN;

  return Number(value.replace(/\./g, "").replace(",", "."));
}
