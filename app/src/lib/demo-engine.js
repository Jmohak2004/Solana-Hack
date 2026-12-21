import {
  availableActions,
  hashInvoice,
  parseAmount,
  paymentAddress,
  randomNonce,
  validateDeadline,
} from "@tandem/sdk";
import { PublicKey } from "@solana/web3.js";
import { DEMO_MINT, DEMO_BALANCE, PERSONAS } from "./demo-data.js";

export function demoBalance(payments, actor) {
  return payments.reduce((balance, payment) => {
    const amount = BigInt(payment.amount);
    if (
      payment.sender === actor &&
      ["funded", "accepted", "settled"].includes(payment.status)
    )
      return balance - amount;
    if (payment.receiver === actor && payment.status === "settled")
      return balance + amount;
    return balance;
  }, DEMO_BALANCE);
}

export async function createDemoPayment(payments, form, actor, now) {
  const receiver = new PublicKey(form.receiver).toBase58();
  if (receiver === actor) throw new Error("Choose a different recipient");
  if (form.mint !== DEMO_MINT)
    throw new Error("Use the demo USD token in the sandbox");
  const amount = parseAmount(form.amount, 6);
  if (amount > demoBalance(payments, actor))
    throw new Error("Insufficient demo token balance");
  validateDeadline(form.acceptDeadline, now);
  if (
    !Number.isInteger(form.reviewSeconds) ||
    form.reviewSeconds < 1 ||
    form.reviewSeconds > 604800
  )
    throw new Error("Choose a valid review window");
  const invoice = {
    title: form.title,
    reference: form.reference,
    description: form.description,
    receiver,
    mint: DEMO_MINT,
    decimals: 6,
    amount: form.amount,
  };
  const evidence = await hashInvoice(invoice);
  const [address] = paymentAddress(actor, randomNonce());
  return {
    address: address.toBase58(),
    sender: actor,
    receiver,
    mint: DEMO_MINT,
    decimals: 6,
    amount: amount.toString(),
    evidence,
    invoice,
    status: "funded",
    createdAt: now,
    acceptDeadline: form.acceptDeadline,
    reviewSeconds: form.reviewSeconds,
    acceptedAt: 0,
    unlockAt: 0,
    finalizedAt: 0,
    history: [{ action: "fund", actor, at: now }],
    demo: true,
  };
}

export function transitionDemo(payment, action, actor, now) {
  if (!availableActions(payment, actor, now).includes(action))
    throw new Error(
      "This action is unavailable for the selected participant or time",
    );
  const history = [...(payment.history ?? []), { action, actor, at: now }];
  if (action === "accept")
    return {
      ...payment,
      status: "accepted",
      acceptedAt: now,
      unlockAt: now + payment.reviewSeconds,
      history,
    };
  const status = {
    cancel: "cancelled",
    decline: "declined",
    release: "settled",
    settle: "settled",
    refundExpired: "expired",
  }[action];
  return { ...payment, status, finalizedAt: now, history };
}

export function demoPerson(address) {
  return PERSONAS.find((person) => person.address === address);
}
