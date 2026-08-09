// src/suppliers/jordanshop/auth.ts
import { chromium, type BrowserContext } from "playwright";
import { existsSync } from "node:fs";

export function resolveSessionPath(): string {
  return process.env.JORDANSHOP_SESSION_PATH ?? ".auth/jordanshop.session.json";
}

export function hasStoredSession(): boolean {
  return existsSync(resolveSessionPath());
}

export async function loadSessionContext(): Promise<BrowserContext> {
  const sessionPath = resolveSessionPath();
  if (!hasStoredSession()) {
    throw new Error(
      `Keine gespeicherte jordanshop.de-Session gefunden unter "${sessionPath}". ` +
        `Zuerst ausfuehren: npm run jordanshop:login-setup`
    );
  }
  const browser = await chromium.launch();
  return browser.newContext({ storageState: sessionPath });
}
