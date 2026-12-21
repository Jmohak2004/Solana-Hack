import { formatAmount } from "@tandem/sdk";
import { demoPerson } from "./demo-engine.js";

export const short = (address = "", size = 5) =>
  address.length > size * 2 + 3
    ? `${address.slice(0, size)}…${address.slice(-size)}`
    : address;
export const personName = (address, mode) =>
  (mode === "demo" && demoPerson(address)?.name) || short(address);
export const date = (seconds) =>
  seconds
    ? new Date(seconds * 1000).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "—";
export const datetime = (seconds) =>
  seconds
    ? new Date(seconds * 1000).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })
    : "—";
export const duration = (seconds) => {
  if (seconds <= 0) return "Now";
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.ceil(seconds / 60)}m`;
  if (seconds < 86400)
    return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
  return `${Math.floor(seconds / 86400)}d ${Math.floor((seconds % 86400) / 3600)}h`;
};
export function money(amount, decimals = 6, symbol = "USDC") {
  const raw = formatAmount(amount, decimals),
    [whole, fraction = ""] = raw.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${grouped}.${fraction.padEnd(2, "0")} ${symbol}`;
}
export const tokenLabel = (payment) =>
  payment.demo ? "demo USD" : short(payment.mint, 4);
