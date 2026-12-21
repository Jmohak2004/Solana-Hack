const MAX_U64 = (1n << 64n) - 1n;

export function parseAmount(value, decimals) {
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 18)
    throw new Error("Unsupported decimal precision");
  const text = String(value).trim();
  if (!/^\d+(\.\d+)?$/.test(text))
    throw new Error("Enter a positive decimal amount");
  const [whole, fraction = ""] = text.split(".");
  if (fraction.length > decimals)
    throw new Error(`Use at most ${decimals} decimal places`);
  const amount =
    BigInt(whole) * 10n ** BigInt(decimals) +
    BigInt(fraction.padEnd(decimals, "0") || "0");
  if (amount <= 0n || amount > MAX_U64)
    throw new Error("Amount is outside the supported range");
  return amount;
}

export function formatAmount(units, decimals) {
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 18)
    throw new Error("Unsupported decimal precision");
  const value = BigInt(units);
  const sign = value < 0n ? "-" : "";
  const digits = (value < 0n ? -value : value)
    .toString()
    .padStart(decimals + 1, "0");
  if (!decimals) return sign + digits;
  return (
    sign +
    digits.slice(0, -decimals) +
    (digits.slice(-decimals).replace(/0+$/, "")
      ? "." + digits.slice(-decimals).replace(/0+$/, "")
      : "")
  );
}
