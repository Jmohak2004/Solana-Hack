import { PublicKey } from "@solana/web3.js";

export function discoverWallets() {
  const candidates = [
    { name: "Phantom", provider: window.phantom?.solana },
    { name: "Solflare", provider: window.solflare },
    { name: "Browser wallet", provider: window.solana },
  ];
  const seen = new Set();
  return candidates.filter(({ provider }) => {
    if (!provider?.connect || !provider?.signTransaction || seen.has(provider))
      return false;
    seen.add(provider);
    return true;
  });
}

export async function connectWallet(provider) {
  const response = await provider.connect();
  const publicKey = new PublicKey(response?.publicKey ?? provider.publicKey);
  return {
    provider,
    publicKey,
    signTransaction: (tx) => provider.signTransaction(tx),
    signMessage: provider.signMessage
      ? async (bytes) => {
          const result = await provider.signMessage(bytes, "utf8");
          return result.signature ?? result;
        }
      : undefined,
  };
}
