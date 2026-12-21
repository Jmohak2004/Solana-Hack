import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";

const port = 4174;
const origin = `http://127.0.0.1:${port}`;
const server = spawn(
  process.execPath,
  [
    resolve("node_modules/vite/bin/vite.js"),
    "--host",
    "127.0.0.1",
    "--port",
    String(port),
    "--strictPort",
  ],
  { cwd: resolve("app"), stdio: "inherit" },
);
let browser;
try {
  let ready = false;
  for (let attempt = 0; attempt < 40; attempt++) {
    try {
      if ((await fetch(origin)).ok) {
        ready = true;
        break;
      }
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  if (!ready) throw new Error("Screenshot server unavailable");
  await mkdir("docs/screenshots", { recursive: true });
  browser = await chromium.launch({ headless: true });
  const desktop = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    deviceScaleFactor: 1,
  });
  await desktop.goto(origin);
  await desktop.getByText("Brand identity & design").waitFor();
  await desktop.screenshot({
    path: "docs/screenshots/overview.png",
    fullPage: true,
  });
  await desktop
    .getByRole("button", { name: "Open Brand identity & design" })
    .click();
  await desktop.getByRole("dialog").waitFor();
  await desktop.screenshot({ path: "docs/screenshots/receipt.png" });
  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
  });
  await mobile.goto(origin);
  await mobile.getByText("Brand identity & design").waitFor();
  await mobile.screenshot({
    path: "docs/screenshots/mobile.png",
    fullPage: true,
  });
  console.log("Captured overview, payment receipt and mobile workspace.");
} finally {
  await browser?.close();
  server.kill();
}
