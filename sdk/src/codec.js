import { Buffer } from "buffer";
import { PublicKey } from "@solana/web3.js";
import {
  ACTIONS,
  MAGIC,
  PAYMENT_SIZE,
  STATUSES,
  MAX_ACCEPT_SECONDS,
  MAX_REVIEW_SECONDS,
} from "./constants.js";

export function encodeFund({
  nonce,
  evidence,
  amount,
  acceptDeadline,
  reviewSeconds,
}) {
  const id = Buffer.from(nonce),
    digest = Buffer.from(evidence);
  if (id.length !== 16 || id.every((x) => x === 0))
    throw new Error("Invalid nonce");
  if (digest.length !== 32 || digest.every((x) => x === 0))
    throw new Error("Invalid evidence hash");
  const units = BigInt(amount);
  if (units <= 0n || units >= 1n << 64n) throw new Error("Invalid amount");
  if (!Number.isSafeInteger(acceptDeadline) || acceptDeadline <= 0)
    throw new Error("Invalid deadline");
  if (
    !Number.isInteger(reviewSeconds) ||
    reviewSeconds < 1 ||
    reviewSeconds > MAX_REVIEW_SECONDS
  )
    throw new Error("Invalid review period");
  const data = Buffer.alloc(73);
  id.copy(data, 1);
  digest.copy(data, 17);
  data.writeBigUInt64LE(units, 49);
  data.writeBigInt64LE(BigInt(acceptDeadline), 57);
  data.writeBigInt64LE(BigInt(reviewSeconds), 65);
  return data;
}

export function encodeAction(action) {
  if (!Object.hasOwn(ACTIONS, action))
    throw new Error("Unknown payment action");
  return Buffer.from([ACTIONS[action]]);
}

export function decodePayment(data, address) {
  const bytes = Buffer.from(data);
  if (
    bytes.length !== PAYMENT_SIZE ||
    bytes.subarray(0, 8).toString() !== MAGIC ||
    bytes[11] !== 0 ||
    !STATUSES[bytes[10]]
  )
    throw new Error("Invalid Tandem payment account");
  const pubkey = (offset) =>
    new PublicKey(bytes.subarray(offset, offset + 32)).toBase58();
  const timestamp = (offset) => {
    const value = Number(bytes.readBigInt64LE(offset));
    if (!Number.isSafeInteger(value)) throw new Error("Invalid timestamp");
    return value;
  };
  return {
    address: address ? new PublicKey(address).toBase58() : undefined,
    bump: bytes[8],
    vaultBump: bytes[9],
    status: STATUSES[bytes[10]],
    sender: pubkey(12),
    receiver: pubkey(44),
    mint: pubkey(76),
    nonce: bytes.subarray(108, 124).toString("hex"),
    evidence: bytes.subarray(124, 156).toString("hex"),
    amount: bytes.readBigUInt64LE(156).toString(),
    createdAt: timestamp(164),
    acceptDeadline: timestamp(172),
    reviewSeconds: timestamp(180),
    acceptedAt: timestamp(188),
    unlockAt: timestamp(196),
    finalizedAt: timestamp(204),
  };
}

export function validateDeadline(deadline, now) {
  if (
    !Number.isInteger(deadline) ||
    deadline <= now ||
    deadline > now + MAX_ACCEPT_SECONDS
  )
    throw new Error("Choose an acceptance deadline between now and 30 days");
}
