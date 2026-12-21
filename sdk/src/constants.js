import { PublicKey } from "@solana/web3.js";

export const DEFAULT_PROGRAM_ID = new PublicKey(
  "9s5t6y1kg9DH7wSWhSt5Nb98h9BKjn2q3jHe4BVMZCKh",
);
export const PAYMENT_SEED = "payment-v1";
export const VAULT_SEED = "vault-v1";
export const PAYMENT_SIZE = 212;
export const MAGIC = "TANDEM01";
export const MAX_ACCEPT_SECONDS = 30 * 86400;
export const MAX_REVIEW_SECONDS = 7 * 86400;
export const STATUSES = Object.freeze({
  1: "funded",
  2: "accepted",
  3: "settled",
  4: "cancelled",
  5: "declined",
  6: "expired",
});
export const ACTIONS = Object.freeze({
  accept: 1,
  cancel: 2,
  decline: 3,
  release: 4,
  settle: 5,
  refundExpired: 6,
});
export const ERRORS = Object.freeze([
  "Invalid instruction",
  "Invalid payment terms",
  "Only the designated participant can do this",
  "This payment cannot perform that action",
  "The deadline has passed",
  "The review window is still open",
  "Invalid account",
  "Arithmetic overflow",
  "Invalid token account",
  "Vault balance is insufficient",
  "The deadline has not arrived",
]);
