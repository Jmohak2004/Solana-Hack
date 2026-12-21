import assert from "node:assert/strict";
import { Transaction, SystemProgram } from "@solana/web3.js";
import { transfer as splTransfer } from "@solana/spl-token";
import { actionInstruction, randomNonce } from "@tandem/sdk";
import { fixture, chainTime, waitUntil } from "./chain-fixture.js";
import { randomBytes } from "node:crypto";

const f = await fixture();
const {
  connection,
  sender,
  receiver,
  outsider,
  mint,
  source,
  target,
  foreign,
  client,
  balance,
  send,
  action,
} = f;
async function fund({
  reviewSeconds = 15,
  acceptsIn = 90,
  amount = 2_000_000n,
  nonce = randomNonce(),
  preFund = false,
} = {}) {
  const terms = {
    nonce,
    evidence: randomBytes(32),
    amount,
    acceptDeadline: (await chainTime(connection)) + acceptsIn,
    reviewSeconds,
  };
  const { transaction, payment, vault } = client.funding({
    sender: sender.publicKey,
    receiver: receiver.publicKey,
    mint,
    terms,
  });
  if (preFund) {
    const rent = await connection.getMinimumBalanceForRentExemption(0);
    await send(
      new Transaction().add(
        SystemProgram.transfer({
          fromPubkey: sender.publicKey,
          toPubkey: payment,
          lamports: rent,
        }),
        SystemProgram.transfer({
          fromPubkey: sender.publicKey,
          toPubkey: vault,
          lamports: rent,
        }),
      ),
      sender,
    );
  }
  await send(transaction, sender);
  const receipt = await client.payment(payment);
  assert.equal(receipt.status, "funded");
  assert.equal(await balance(vault), amount);
  return { receipt, vault, terms, transaction };
}

async function reject(promise, label) {
  await assert.rejects(promise, undefined, label);
  console.log(`PASS ${label}`);
}

const initial = await balance(source);
const first = await fund({ preFund: true });
assert.equal(await balance(source), initial - 2_000_000n);
await reject(
  action("accept", outsider, first.receipt),
  "unrelated signer cannot accept",
);
await reject(
  action("settle", outsider, first.receipt),
  "unaccepted payment cannot settle",
);
await reject(
  action("refundExpired", outsider, first.receipt),
  "unexpired payment cannot be recovered",
);
await action("accept", receiver, first.receipt);
let accepted = await client.payment(first.receipt.address);
assert.equal(accepted.status, "accepted");
assert.equal(accepted.unlockAt - accepted.acceptedAt, 15);
await reject(
  action("settle", outsider, accepted),
  "review-period settlement rejected",
);
const fakeDestination = actionInstruction({
  action: "release",
  actor: sender.publicKey,
  payment: accepted,
  destination: foreign.address,
});
await reject(
  send(new Transaction().add(fakeDestination), sender),
  "destination substitution rejected",
);
await reject(
  action("release", outsider, accepted),
  "unrelated signer cannot release",
);
await action("release", sender, accepted);
assert.equal((await client.payment(first.receipt.address)).status, "settled");
assert.equal(await balance(target), 2_000_000n);
assert.equal(await connection.getAccountInfo(first.vault), null);
await reject(
  action("release", sender, accepted),
  "terminal receipt cannot pay twice",
);
await reject(
  send(first.transaction, sender),
  "duplicate payment nonce cannot reopen terminal receipt",
);
console.log(
  "PASS pre-funded PDA handling, acceptance, early release, vault closure and receipt preservation",
);

const cancelled = await fund();
await action("cancel", sender, cancelled.receipt);
assert.equal(
  (await client.payment(cancelled.receipt.address)).status,
  "cancelled",
);
assert.equal(await balance(source), initial - 2_000_000n);
console.log("PASS sender cancellation returns principal");

const declined = await fund();
await action("decline", receiver, declined.receipt);
assert.equal(
  (await client.payment(declined.receipt.address)).status,
  "declined",
);
assert.equal(await balance(source), initial - 2_000_000n);
console.log("PASS recipient decline returns principal");

const reviewed = await fund({ reviewSeconds: 3 });
await action("accept", receiver, reviewed.receipt);
accepted = await client.payment(reviewed.receipt.address);
await waitUntil(connection, accepted.unlockAt);
await reject(
  action("cancel", sender, accepted),
  "cancellation rejected after review boundary",
);
await action("settle", outsider, accepted);
assert.equal(
  (await client.payment(reviewed.receipt.address)).status,
  "settled",
);
assert.equal(await balance(target), 4_000_000n);
console.log("PASS permissionless settlement pays fixed recipient");

const expired = await fund({ acceptsIn: 4 });
await waitUntil(connection, expired.receipt.acceptDeadline);
await reject(
  action("accept", receiver, expired.receipt),
  "late acceptance rejected",
);
await action("refundExpired", outsider, expired.receipt);
assert.equal((await client.payment(expired.receipt.address)).status, "expired");
assert.equal(await balance(source), initial - 4_000_000n);
console.log("PASS permissionless expiry refund returns original principal");

const dust = await fund();
await splTransfer(connection, sender, source.address, dust.vault, sender, 1n);
await action("cancel", sender, dust.receipt);
assert.equal(await connection.getAccountInfo(dust.vault), null);
assert.equal(await balance(source), initial - 4_000_000n);
console.log("PASS unsolicited token dust cannot block vault closure");

const discovered = await client.paymentsFor(sender.publicKey);
assert.equal(discovered.length, 6);
assert.ok(
  discovered.every((p) =>
    ["settled", "cancelled", "declined", "expired"].includes(p.status),
  ),
);
console.log("PASS RPC account discovery and exact receipt decoding");
console.log(`All chain scenarios passed. Test mint: ${mint.toBase58()}`);
