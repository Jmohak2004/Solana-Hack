import test from "node:test";
import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { Keypair } from "@solana/web3.js";
import { ed25519 } from "@noble/curves/ed25519";
import {
  ACTIONS,
  DEFAULT_PROGRAM_ID,
  PAYMENT_SIZE,
  availableActions,
  decodePayment,
  decodeRequest,
  effectiveStatus,
  encodeAction,
  encodeFund,
  encodeRequest,
  formatAmount,
  fundInstruction,
  hashInvoice,
  parseAmount,
  paymentAddress,
  requestMessage,
  signRequest,
  verifyInvoice,
  verifyRequest,
  vaultAddress,
} from "@tandem/sdk";

const sender = Keypair.generate(),
  receiver = Keypair.generate(),
  mint = Keypair.generate();
const invoice = {
  title: "Test invoice",
  reference: "INV-40",
  description: "Agreed deliverables",
  receiver: receiver.publicKey.toBase58(),
  mint: mint.publicKey.toBase58(),
  amount: "19.95",
  decimals: 6,
};

test("amount conversion is exact and rejects precision loss and u64 overflow", () => {
  assert.equal(parseAmount("19.950000", 6), 19_950_000n);
  assert.equal(formatAmount(19_950_000n, 6), "19.95");
  assert.equal(parseAmount("18446744073709551615", 0), 18446744073709551615n);
  for (const value of [
    "0",
    "-1",
    "1e3",
    "NaN",
    "1.0000001",
    "18446744073709551616",
  ])
    assert.throws(() => parseAmount(value, value.length > 15 ? 0 : 6));
  assert.equal(formatAmount(1n, 6), "0.000001");
});

test("PDA derivation is deterministic and scoped to sender and nonce", () => {
  const nonce = new Uint8Array(16).fill(1);
  const [address] = paymentAddress(sender.publicKey, nonce);
  assert.ok(address.equals(paymentAddress(sender.publicKey, nonce)[0]));
  assert.ok(!address.equals(paymentAddress(receiver.publicKey, nonce)[0]));
  assert.ok(!address.equals(vaultAddress(address)[0]));
  assert.throws(() => paymentAddress(sender.publicKey, new Uint8Array(15)));
});

test("wire encoding matches the program layout", () => {
  const nonce = new Uint8Array(16).fill(5),
    evidence = new Uint8Array(32).fill(8);
  const data = encodeFund({
    nonce,
    evidence,
    amount: 123n,
    acceptDeadline: 1000,
    reviewSeconds: 30,
  });
  assert.equal(data.length, 73);
  assert.equal(data[0], 0);
  assert.equal(data.readBigUInt64LE(49), 123n);
  assert.equal(data.readBigInt64LE(57), 1000n);
  assert.equal(data.readBigInt64LE(65), 30n);
  assert.deepEqual([...encodeAction("settle")], [ACTIONS.settle]);
  assert.throws(() => encodeAction("toString"));
  const decoded = Buffer.alloc(PAYMENT_SIZE);
  decoded.write("TANDEM01");
  decoded[10] = 1;
  sender.publicKey.toBuffer().copy(decoded, 12);
  receiver.publicKey.toBuffer().copy(decoded, 44);
  mint.publicKey.toBuffer().copy(decoded, 76);
  decoded.writeBigUInt64LE(123n, 156);
  decoded.writeBigInt64LE(1000n, 172);
  const receipt = decodePayment(decoded);
  assert.equal(receipt.sender, sender.publicKey.toBase58());
  assert.equal(receipt.amount, "123");
  assert.equal(receipt.acceptDeadline, 1000);
  assert.throws(() => decodePayment(decoded.subarray(0, 55)));
  decoded[10] = 255;
  assert.throws(() => decodePayment(decoded));
});

test("fund instruction binds correct signers and canonical vault", () => {
  const nonce = new Uint8Array(16).fill(7),
    evidence = new Uint8Array(32).fill(8);
  const result = fundInstruction({
    sender: sender.publicKey,
    receiver: receiver.publicKey,
    mint: mint.publicKey,
    terms: {
      nonce,
      evidence,
      amount: 5n,
      acceptDeadline: 1000,
      reviewSeconds: 30,
    },
  });
  assert.ok(result.instruction.programId.equals(DEFAULT_PROGRAM_ID));
  assert.equal(result.instruction.keys.filter((k) => k.isSigner).length, 1);
  assert.ok(result.instruction.keys[0].pubkey.equals(sender.publicKey));
  assert.ok(result.instruction.keys[2].pubkey.equals(result.payment));
  assert.ok(result.instruction.keys[3].pubkey.equals(result.vault));
});

test("evidence commits all recipient and invoice terms", async () => {
  const hash = await hashInvoice(invoice);
  assert.ok(await verifyInvoice({ ...invoice, amount: "19.950000" }, hash));
  for (const change of [
    { amount: "20" },
    { description: "changed" },
    { receiver: sender.publicKey.toBase58() },
    { mint: sender.publicKey.toBase58() },
    { reference: "INV-41" },
  ])
    assert.equal(await verifyInvoice({ ...invoice, ...change }, hash), false);
  assert.equal(await verifyInvoice(invoice, "malformed"), false);
});

test("signed request verifies only the original network, amount, recipient and timing", async () => {
  const request = {
    invoice,
    network: "devnet",
    program: DEFAULT_PROGRAM_ID.toBase58(),
    expiresAt: 1000,
    reviewSeconds: 60,
  };
  const wallet = {
    publicKey: receiver.publicKey,
    signMessage: async (bytes) =>
      ed25519.sign(bytes, receiver.secretKey.slice(0, 32)),
  };
  const signed = await signRequest(request, wallet);
  const encoded = encodeRequest(signed);
  assert.match(encoded, /^[A-Za-z0-9_-]+$/);
  const decoded = decodeRequest(encoded);
  assert.equal(verifyRequest(decoded, 999).valid, true);
  assert.equal(verifyRequest(decoded, 1000).valid, false);
  for (const change of [
    { network: "localnet" },
    { reviewSeconds: 90 },
    { expiresAt: 1001 },
    { invoice: { ...invoice, amount: "99" } },
    { invoice: { ...invoice, receiver: sender.publicKey.toBase58() } },
  ])
    assert.equal(verifyRequest({ ...decoded, ...change }, 999).valid, false);
  assert.equal(
    ed25519.verify(
      Buffer.from(signed.signature, "base64url"),
      requestMessage(request),
      receiver.publicKey.toBytes(),
    ),
    true,
  );
  await assert.rejects(
    signRequest(request, { ...wallet, publicKey: sender.publicKey }),
  );
});

test("role-based eligibility uses exclusive deadline boundaries", () => {
  const payment = {
    sender: "alice",
    receiver: "bob",
    status: "funded",
    acceptDeadline: 100,
    unlockAt: 200,
  };
  assert.deepEqual(availableActions(payment, "alice", 99), ["cancel"]);
  assert.deepEqual(availableActions(payment, "bob", 99), ["accept", "decline"]);
  assert.deepEqual(availableActions(payment, "carol", 99), []);
  assert.deepEqual(availableActions(payment, "carol", 100), ["refundExpired"]);
  assert.equal(effectiveStatus(payment, 100), "refundable");
  payment.status = "accepted";
  assert.deepEqual(availableActions(payment, "alice", 199), [
    "release",
    "cancel",
  ]);
  assert.deepEqual(availableActions(payment, "alice", 200), [
    "release",
    "settle",
  ]);
  assert.deepEqual(availableActions(payment, "carol", 200), ["settle"]);
  assert.equal(effectiveStatus(payment, 200), "claimable");
  payment.status = "settled";
  assert.deepEqual(availableActions(payment, "alice", 201), []);
});
