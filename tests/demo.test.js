import test from "node:test";
import assert from "node:assert/strict";
import {
  createDemoPayment,
  demoBalance,
  transitionDemo,
} from "../app/src/lib/demo-engine.js";
import {
  seedDemo,
  DEMO_MINT,
  PERSONAS,
  DEMO_BALANCE,
} from "../app/src/lib/demo-data.js";
import { summarize } from "../app/src/lib/metrics.js";
import { verifyInvoice } from "@tandem/sdk";

const now = 1_800_000_000;
const sender = PERSONAS[0].address,
  receiver = PERSONAS[1].address;
const form = {
  title: "Test",
  reference: "42",
  description: "Test payment",
  receiver,
  mint: DEMO_MINT,
  amount: "100",
  acceptDeadline: now + 3600,
  reviewSeconds: 60,
};

test("demo scenarios contain internally consistent cryptographic evidence", async () => {
  const demo = await seedDemo(now);
  assert.equal(demo.payments.length, 6);
  for (const payment of demo.payments)
    assert.ok(await verifyInvoice(payment.invoice, payment.evidence));
  const metrics = summarize(demo.payments, sender, DEMO_MINT, now);
  assert.equal(metrics.locked, "4250000000");
  assert.equal(metrics.recovered, "1155000000");
});

test("demo funding locks principal and cancellation returns it", async () => {
  const payment = await createDemoPayment([], form, sender, now);
  assert.equal(demoBalance([payment], sender), DEMO_BALANCE - 100_000_000n);
  const accepted = transitionDemo(payment, "accept", receiver, now + 1);
  const cancelled = transitionDemo(accepted, "cancel", sender, now + 2);
  assert.equal(demoBalance([cancelled], sender), DEMO_BALANCE);
  assert.throws(() => transitionDemo(cancelled, "settle", receiver, now + 100));
});

test("demo settlement conserves token supply and requires review boundary", async () => {
  const payment = await createDemoPayment([], form, sender, now);
  const accepted = transitionDemo(payment, "accept", receiver, now + 1);
  assert.throws(() => transitionDemo(accepted, "settle", receiver, now + 60));
  const settled = transitionDemo(accepted, "settle", receiver, now + 61);
  assert.equal(
    demoBalance([settled], sender) + demoBalance([settled], receiver),
    DEMO_BALANCE * 2n,
  );
  assert.equal(demoBalance([settled], receiver), DEMO_BALANCE + 100_000_000n);
});

test("demo rejects insufficient balance, self-payment and expired deadline", async () => {
  for (const change of [
    { amount: "25001" },
    { receiver: sender },
    { acceptDeadline: now },
    { reviewSeconds: 0 },
  ])
    await assert.rejects(
      createDemoPayment([], { ...form, ...change }, sender, now),
    );
  const payment = await createDemoPayment([], form, sender, now);
  assert.throws(() =>
    transitionDemo(payment, "accept", receiver, form.acceptDeadline),
  );
  assert.equal(
    transitionDemo(payment, "refundExpired", sender, form.acceptDeadline)
      .status,
    "expired",
  );
});
