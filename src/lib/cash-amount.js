export function parseCashAmount(value) {
  const amountText = typeof value === "string" ? value.trim() : "";
  const validFormat = /^\d+$/.test(amountText) || /^\d{1,3}(?:\.\d{3})+$/.test(amountText);
  if (!validFormat) return null;

  const amount = Number(amountText.replace(/\./g, ""));
  return Number.isSafeInteger(amount) ? amount : null;
}
