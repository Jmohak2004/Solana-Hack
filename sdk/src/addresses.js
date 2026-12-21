import { PublicKey } from "@solana/web3.js";
import { Buffer } from "buffer";
import { DEFAULT_PROGRAM_ID, PAYMENT_SEED, VAULT_SEED } from "./constants.js";

export function paymentAddress(sender, nonce, programId = DEFAULT_PROGRAM_ID) {
  if (nonce.length !== 16)
    throw new Error("Payment nonce must contain 16 bytes");
  return PublicKey.findProgramAddressSync(
    [
      Buffer.from(PAYMENT_SEED),
      new PublicKey(sender).toBuffer(),
      Buffer.from(nonce),
    ],
    new PublicKey(programId),
  );
}

export function vaultAddress(payment, programId = DEFAULT_PROGRAM_ID) {
  return PublicKey.findProgramAddressSync(
    [Buffer.from(VAULT_SEED), new PublicKey(payment).toBuffer()],
    new PublicKey(programId),
  );
}

export function randomNonce() {
  return globalThis.crypto.getRandomValues(new Uint8Array(16));
}
