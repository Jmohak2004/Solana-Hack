import { test, expect } from "@playwright/test";
import { Transaction } from "@solana/web3.js";
import { fixture } from "../scripts/chain-fixture.js";

// Uses an injected test-only wallet bridge; the test private key never enters the browser.
test("wallet-backed browser funds and recovers actual program tokens", async ({
  page,
}) => {
  test.skip(
    process.env.TANDEM_LIVE_BROWSER !== "1",
    "Requires a running local validator",
  );
  const f = await fixture();
  const before = await f.balance(f.source);
  await page.exposeFunction("signLocalTransaction", (bytes) => {
    const tx = Transaction.from(Buffer.from(bytes));
    tx.partialSign(f.sender);
    return [...tx.signature];
  });
  await page.addInitScript((address) => {
    window.phantom = {
      solana: {
        publicKey: address,
        connect: async () => ({ publicKey: address }),
        signTransaction: async (tx) => {
          const bytes = Array.from(
            tx.serialize({
              requireAllSignatures: false,
              verifySignatures: false,
            }),
          );
          const signature = await window.signLocalTransaction(bytes);
          tx.addSignature(tx.feePayer, window.Buffer.from(signature));
          return tx;
        },
        disconnect: async () => {},
      },
    };
  }, f.sender.publicKey.toBase58());
  await page.goto("/");
  await page
    .getByRole("button", { name: "Network settings", exact: true })
    .click();
  await page.getByLabel("Classic SPL token mint").fill(f.mint.toBase58());
  await page
    .getByLabel("Tandem program address")
    .fill(f.client.programId.toBase58());
  await page.getByRole("button", { name: "Validate & save" }).click();
  await expect(page.getByText(/Connected · Solana/)).toBeVisible();
  await page.getByRole("button", { name: "Connect", exact: true }).click();
  await page.getByRole("button", { name: "Phantom", exact: true }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await page.getByRole("button", { name: "New payment", exact: true }).click();
  let dialog = page.getByRole("dialog");
  await dialog.getByLabel("Payment title").fill("Live validator deposit");
  await dialog
    .getByLabel("Recipient wallet")
    .fill(f.receiver.publicKey.toBase58());
  await dialog.getByLabel("Amount", { exact: true }).fill("10");
  await dialog.getByRole("button", { name: "Review payment" }).click();
  await dialog.getByRole("checkbox").check();
  await dialog.getByRole("button", { name: "Fund protected payment" }).click();
  await expect(
    dialog.getByText("Awaiting acceptance", { exact: true }),
  ).toBeVisible({ timeout: 15000 });
  expect(await f.balance(f.source)).toBe(before - 10_000_000n);
  await dialog.getByRole("button", { name: "Cancel & refund" }).click();
  await dialog.getByRole("button", { name: "Confirm action" }).click();
  await expect(dialog.getByText("Cancelled", { exact: true })).toBeVisible({
    timeout: 15000,
  });
  expect(await f.balance(f.source)).toBe(before);
  const receipts = await f.client.paymentsFor(f.sender.publicKey);
  expect(receipts).toHaveLength(1);
  expect(receipts[0].status).toBe("cancelled");
});
