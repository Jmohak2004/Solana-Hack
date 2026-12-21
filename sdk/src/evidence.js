import { Buffer } from "buffer";
import { PublicKey } from "@solana/web3.js";
import { parseAmount } from "./amounts.js";

export function normalizeInvoice(invoice) {
  const title = String(invoice.title ?? "").trim();
  const reference = String(invoice.reference ?? "").trim();
  const description = String(invoice.description ?? "").trim();
  if (
    !title ||
    title.length > 120 ||
    reference.length > 80 ||
    description.length > 2000
  )
    throw new Error(
      "Invoice fields exceed permitted lengths or title is missing",
    );
  const decimals = Number(invoice.decimals);
  const amount = parseAmount(invoice.amount, decimals).toString();
  const receiver = new PublicKey(invoice.receiver).toBase58();
  const mint = new PublicKey(invoice.mint).toBase58();
  return {
    version: 1,
    title,
    reference,
    description,
    receiver,
    mint,
    decimals,
    amount,
  };
}

export function canonicalInvoice(invoice) {
  return JSON.stringify(normalizeInvoice(invoice));
}

export async function hashInvoice(invoice) {
  const digest = await globalThis.crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(canonicalInvoice(invoice)),
  );
  return Buffer.from(digest).toString("hex");
}

export async function verifyInvoice(invoice, expected) {
  if (typeof expected !== "string" || !/^[0-9a-f]{64}$/i.test(expected))
    return false;
  try {
    return (await hashInvoice(invoice)) === expected.toLowerCase();
  } catch {
    return false;
  }
}
