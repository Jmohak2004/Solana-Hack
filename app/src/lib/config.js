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

// Cluster identities are published in Solana's cluster documentation.
export async function verifyNetwork(connection, network) {
  const genesis = await connection.getGenesisHash();
  const devnet = "EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG";
  const mainnet = "5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d";
  const testnet = "4uhcVJyU9pJkvQyS88uRDiswHXSCkY3zQawwpjk2NsNY";
  if (network === "devnet" && genesis !== devnet)
    throw new Error("RPC genesis does not match Solana devnet");
  if (network === "localnet" && [devnet, mainnet, testnet].includes(genesis))
    throw new Error("Localnet RPC points to a public Solana cluster");
}
