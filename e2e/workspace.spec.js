import { test, expect } from "@playwright/test";
import { PERSONAS } from "../app/src/lib/demo-data.js";

async function openReceipt(page, title) {
  await page.getByRole("button", { name: `Open ${title}` }).click();
  return page.getByRole("dialog");
}
async function confirmAction(dialog, name) {
  await dialog.getByRole("button", { name, exact: true }).click();
  await dialog.getByRole("button", { name: "Confirm action" }).click();
}

test("fund accept and cancel a protected demo payment across roles", async ({
  page,
}) => {
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Good to see you, Alex." }),
  ).toBeVisible();
  await expect(page.getByText("Brand identity & design")).toBeVisible();
  await page.getByRole("button", { name: "New payment", exact: true }).click();
  let dialog = page.getByRole("dialog");
  await dialog.getByLabel("Payment title").fill("E2E project invoice");
  await dialog.getByLabel("Recipient wallet").selectOption(PERSONAS[1].address);
  await dialog.getByLabel("Amount", { exact: true }).fill("125.50");
  await dialog.getByLabel("Invoice reference").fill("E2E-001");
  await dialog
    .getByLabel("Terms / description")
    .fill("Design deliverables and source files");
  await dialog.getByRole("button", { name: "Review payment" }).click();
  await dialog.getByRole("checkbox").check();
  await dialog.getByRole("button", { name: "Fund protected payment" }).click();
  await expect(
    dialog.getByText("Awaiting acceptance", { exact: true }),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Close dialog" }).click();
  await page.getByLabel("Demo participant").selectOption(PERSONAS[1].address);
  dialog = await openReceipt(page, "E2E project invoice");
  await confirmAction(dialog, "Accept payment");
  await expect(dialog.getByText("In review", { exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: "Close dialog" }).click();
  await page.getByLabel("Demo participant").selectOption(PERSONAS[0].address);
  dialog = await openReceipt(page, "E2E project invoice");
  await confirmAction(dialog, "Cancel & refund");
  await expect(dialog.getByText("Cancelled", { exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: "Close dialog" }).click();
  await page.reload();
  await expect(
    page.getByRole("row").filter({ hasText: "E2E project invoice" }),
  ).toContainText("Cancelled");
  expect(pageErrors).toEqual([]);
});

test("fast-forward demo clock and recover an unaccepted payment", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Demo lab", exact: true }).click();
  await page.getByRole("button", { name: "+2 days", exact: true }).click();
  await page.getByRole("button", { name: "Payments", exact: true }).click();
  const dialog = await openReceipt(page, "December supplier order");
  await expect(
    dialog.getByText("Refund available", { exact: true }),
  ).toBeVisible();
  await confirmAction(dialog, "Recover funds");
  await expect(
    dialog.getByText("Refunded · expired", { exact: true }),
  ).toBeVisible();
});

test("evidence verifier detects altered amount", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("Brand identity & design")).toBeVisible();
  await page
    .getByRole("button", { name: "Verify evidence", exact: true })
    .click();
  await page
    .getByLabel("Payment receipt")
    .selectOption({ label: "Brand identity & design" });
  await page.getByRole("button", { name: "Verify commitment" }).click();
  await expect(
    page.getByRole("heading", { name: "Evidence matches" }),
  ).toBeVisible();
  const input = page.getByLabel("Invoice JSON");
  const invoice = JSON.parse(await input.inputValue());
  invoice.amount = "2401";
  await input.fill(JSON.stringify(invoice));
  await page.getByRole("button", { name: "Verify commitment" }).click();
  await expect(
    page.getByRole("heading", { name: "Evidence has changed" }),
  ).toBeVisible();
});

test("mobile navigation and overview remain usable without page-width overflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Good to see you, Alex." }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Create protected payment" }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page.getByRole("button", { name: "Demo lab", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Demo lab." })).toBeVisible();
});

test("browser verifies a real signed incoming invoice request", async ({
  page,
}) => {
  const { Keypair } = await import("@solana/web3.js");
  const { ed25519 } = await import("@noble/curves/ed25519");
  const { signRequest, encodeRequest, DEFAULT_PROGRAM_ID } =
    await import("@tandem/sdk");
  const recipient = Keypair.generate(),
    mint = Keypair.generate();
  const signed = await signRequest(
    {
      network: "localnet",
      program: DEFAULT_PROGRAM_ID.toBase58(),
      expiresAt: Math.floor(Date.now() / 1000) + 3600,
      reviewSeconds: 60,
      invoice: {
        title: "Signed browser invoice",
        reference: "REQ-1",
        receiver: recipient.publicKey.toBase58(),
        mint: mint.publicKey.toBase58(),
        decimals: 6,
        amount: "100",
      },
    },
    {
      publicKey: recipient.publicKey,
      signMessage: async (bytes) =>
        ed25519.sign(bytes, recipient.secretKey.slice(0, 32)),
    },
  );
  await page.goto("/#request=" + encodeRequest(signed));
  await expect(
    page.getByRole("heading", { name: "Signature valid" }),
  ).toBeVisible();
  await expect(page.getByText("Signed browser invoice · 100")).toBeVisible();
});
