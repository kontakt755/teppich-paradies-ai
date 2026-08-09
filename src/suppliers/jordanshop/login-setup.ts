// src/suppliers/jordanshop/login-setup.ts
import { chromium } from "playwright";
import { createInterface } from "node:readline/promises";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { resolveSessionPath } from "./auth.js";

async function main() {
  const sessionPath = resolveSessionPath();
  mkdirSync(dirname(sessionPath), { recursive: true });

  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto("https://www.jordanshop.de/de-DE/login");

  console.log("Bitte im geoeffneten Browserfenster manuell bei jordanshop.de einloggen.");
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  await rl.question("Wenn der Login erfolgreich war, Enter druecken...");
  rl.close();

  await context.storageState({ path: sessionPath });
  console.log(`Session gespeichert unter: ${sessionPath}`);
  await browser.close();
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
