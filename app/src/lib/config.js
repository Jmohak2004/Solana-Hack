import { DEFAULT_PROGRAM_ID } from "@tandem/sdk";
export const DEFAULT_CONFIG = {
  network: "localnet",
  rpc: "http://127.0.0.1:8899",
  program: DEFAULT_PROGRAM_ID.toBase58(),
  mint: "",
};
export const RPC_URLS = {
  localnet: "http://127.0.0.1:8899",
  devnet: "https://api.devnet.solana.com",
};
export const NETWORK_NAMES = {
  demo: "Interactive demo",
  localnet: "Local validator",
  devnet: "Solana devnet",
};
export function explorerLink(address, network, type = "address") {
  if (network !== "devnet") return null;
  return `https://explorer.solana.com/${type}/${encodeURIComponent(address)}?cluster=devnet`;
}

export function validateNetwork(config) {
  const url = new URL(config.rpc);
  if (!["http:", "https:"].includes(url.protocol))
    throw new Error("Use an HTTP(S) RPC endpoint");
  if (
    config.network === "localnet" &&
    !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
  )
    throw new Error("Localnet requires a loopback RPC endpoint");
  if (config.network === "devnet" && url.protocol !== "https:")
    throw new Error("Devnet requires HTTPS");
  if (!["localnet", "devnet"].includes(config.network))
    throw new Error("Select a test network");
}
