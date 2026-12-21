import { randomBytes } from "node:crypto";
import { hashInvoice, randomNonce } from "@tandem/sdk";
import { fixture, chainTime, waitUntil } from "./chain-fixture.js";

const f = await fixture();
const { connection, client, sender, receiver, outsider, source, target, mint } =
  f;
console.log("\nTANDEM • real SPL protected payment demonstration");
console.log(`Program: ${client.programId.toBase58()}`);
console.log(`Test token: ${mint.toBase58()}`);
console.log(`Sender: ${sender.publicKey.toBase58()}`);
console.log(`Recipient: ${receiver.publicKey.toBase58()}\n`);

async function create(title, amount, acceptance, review) {
  const invoice = {
    title,
    reference: `DEMO-${randomBytes(3).toString("hex")}`,
    description: "Test-network demo order",
    amount,
    decimals: 6,
    receiver: receiver.publicKey.toBase58(),
    mint: mint.toBase58(),
  };
  const evidence = await hashInvoice(invoice);
  const { payment, transaction } = client.funding({
    sender: sender.publicKey,
    receiver: receiver.publicKey,
    mint,
    terms: {
      nonce: randomNonce(),
      evidence: Buffer.from(evidence, "hex"),
      amount: BigInt(amount) * 1_000_000n,
      acceptDeadline: (await chainTime(connection)) + acceptance,
      reviewSeconds: review,
    },
  });
  const signature = await f.send(transaction, sender);
  console.log(`Funded ${title}: ${payment.toBase58()}\n  tx ${signature}`);
  return client.payment(payment);
}
async function execute(label, name, signer, receipt) {
  const signature = await f.action(name, signer, receipt);
  const updated = await client.payment(receipt.address);
  console.log(`  ${label} → ${updated.status}\n  tx ${signature}`);
  return updated;
}

console.log("SCENARIO 1 — legitimate payment");
let legitimate = await create("Website deposit", "30", 90, 3);
legitimate = await execute("Recipient accepts", "accept", receiver, legitimate);
await waitUntil(connection, legitimate.unlockAt);
legitimate = await execute(
  "Permissionless settlement",
  "settle",
  outsider,
  legitimate,
);
console.log("\nSCENARIO 2 — mistaken invoice");
let mistaken = await create("Wrong invoice", "20", 90, 30);
mistaken = await execute("Payer cancels", "cancel", sender, mistaken);
console.log("\nSCENARIO 3 — silent recipient");
let expired = await create("Unanswered request", "10", 4, 30);
await waitUntil(connection, expired.acceptDeadline);
expired = await execute(
  "Permissionless refund",
  "refundExpired",
  outsider,
  expired,
);
console.log("\nFINAL BALANCES (base units)");
console.log(
  `Sender: ${await f.balance(source)} | Recipient: ${await f.balance(target)}`,
);
console.log(
  `Receipts remain readable after each vault closes.\n${JSON.stringify([legitimate, mistaken, expired], null, 2)}`,
);
