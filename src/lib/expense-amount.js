const MAX_AMOUNT = 999999999999.99;
const INVALID_AMOUNT_MESSAGE =
  "Jumlah biaya harus lebih dari nol dan maksimal dua angka desimal.";

export function parseExpenseAmount(value) {
  if (
    (typeof value !== "number" && typeof value !== "string") ||
    (typeof value === "string" && !value.trim())
  ) {
    throw new RangeError("Jumlah biaya wajib berupa angka.");
  }

  const enteredAmount = Number(value);
  const validPrecision =
    typeof value === "string"
      ? /^\d+(?:\.\d{1,2})?$/.test(value.trim())
      : Number.isFinite(enteredAmount) &&
        Math.abs(enteredAmount - Number(enteredAmount.toFixed(2))) <= 0.0001;
  const amount = enteredAmount * 1000;

  if (
    !Number.isFinite(enteredAmount) ||
    enteredAmount <= 0 ||
    amount > MAX_AMOUNT ||
    !validPrecision
  ) {
    throw new RangeError(INVALID_AMOUNT_MESSAGE);
  }

  return Number(amount.toFixed(2));
}
