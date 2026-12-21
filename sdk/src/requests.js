import { Buffer } from "buffer";
import { PublicKey } from "@solana/web3.js";
import { ed25519 } from "@noble/curves/ed25519";
import { normalizeInvoice } from "./evidence.js";
import { formatAmount } from "./amounts.js";
import { MAX_REVIEW_SECONDS } from "./constants.js";

const toUrlBase64 = (value) =>
  Buffer.from(value)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
const fromUrlBase64 = (value) =>
  Buffer.from(value.replace(/-/g, "+").replace(/_/g, "/"), "base64");

function normalRequest(request) {
  const invoice = normalizeInvoice(request.invoice);
  const program = new PublicKey(request.program).toBase58();
  const network = String(request.network);
  if (!["devnet", "localnet", "demo"].includes(network))
    throw new Error("Unsupported request network");
  const expiresAt = Number(request.expiresAt),
    reviewSeconds = Number(request.reviewSeconds);
  if (
    !Number.isSafeInteger(expiresAt) ||
    expiresAt <= 0 ||
    !Number.isInteger(reviewSeconds) ||
    reviewSeconds < 1 ||
    reviewSeconds > MAX_REVIEW_SECONDS
  )
    throw new Error("Invalid payment request deadlines");
  return {
    version: 1,
    network,
    program,
    expiresAt,
    reviewSeconds,
    invoice: {
      ...invoice,
      amount: formatAmount(invoice.amount, invoice.decimals),
    },
  };
}

export function requestMessage(request) {
  return new TextEncoder().encode(
    "Tandem payment request v1\n" + JSON.stringify(normalRequest(request)),
  );
}

export async function signRequest(request, wallet) {
  const normalized = normalRequest(request);
  if (
    new PublicKey(wallet.publicKey).toBase58() !== normalized.invoice.receiver
  )
    throw new Error("Only the invoice recipient can sign the request");
  const signature = await wallet.signMessage(requestMessage(normalized));
  return { ...normalized, signature: toUrlBase64(signature) };
}

export function verifyRequest(request, now = Math.floor(Date.now() / 1000)) {
  try {
    if (request.version !== 1)
      return { valid: false, reason: "Unsupported request version" };
    const normalized = normalRequest(request);
    if (normalized.expiresAt <= now)
      return { valid: false, reason: "Request expired" };
    const signature = fromUrlBase64(request.signature);
    const valid = ed25519.verify(
      signature,
      requestMessage(normalized),
      new PublicKey(normalized.invoice.receiver).toBytes(),
    );
    return valid
      ? { valid: true, request: normalized }
      : { valid: false, reason: "Signature invalid" };
  } catch {
    return { valid: false, reason: "Malformed payment request" };
  }
}

export function encodeRequest(request) {
  return toUrlBase64(Buffer.from(JSON.stringify(request), "utf8"));
}

export function decodeRequest(value) {
  if (
    typeof value !== "string" ||
    value.length > 16000 ||
    !/^[A-Za-z0-9_-]+$/.test(value)
  )
    throw new Error("Invalid request link");
  return JSON.parse(fromUrlBase64(value).toString("utf8"));
}
