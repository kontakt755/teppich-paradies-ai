// src/suppliers/jordanshop/scraper.ts
import type { Page } from "playwright";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import type { RawProductLine, RawProductVariant, SupplierAdapter } from "../types.js";
import { loadSessionContext } from "./auth.js";
import { mapLabelsToCanonicalKeys } from "./fields.js";

interface JordanshopConfig {
  baseUrl: string;
  locale: string;
  minDelayMsBetweenRequests: number;
  selectors: {
    variantSelect: string;
    price: string;
    mainImage: string;
    attributeRow: string;
    attributeLabel: string;
    attributeValue: string;
    loginIndicator: string;
  };
}

const __dirname = dirname(fileURLToPath(import.meta.url));
const jordanshopConfig: JordanshopConfig = JSON.parse(
  readFileSync(join(__dirname, "../../../config/suppliers/jordanshop.json"), "utf-8")
);

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class JordanshopScraper implements SupplierAdapter {
  async fetchProductLine(
    lineUrl: string,
    meta: { lineId: string; articleNumberPrefix: string }
  ): Promise<RawProductLine> {
    const context = await loadSessionContext();
    try {
      const page = await context.newPage();
      await page.goto(lineUrl);
      await this.assertLoggedIn(page);

      const optionValues = await page
        .locator(`${jordanshopConfig.selectors.variantSelect} option`)
        .evaluateAll((options) =>
          options
            .map((option) => {
              const opt = option as HTMLOptionElement;
              return { value: opt.value, label: opt.textContent?.trim() ?? "" };
            })
            .filter((option) => option.value !== "")
        );

      const variants: RawProductVariant[] = [];
      let technicalDataRaw: Record<string, string> = {};
      let priceText: string | null = null;
      const packagingValuesSeen = new Set<string>();

      for (const option of optionValues) {
        const pageUrl = option.value;
        await page.goto(pageUrl);
        await delay(jordanshopConfig.minDelayMsBetweenRequests);
        await this.assertLoggedIn(page);

        const labelValues = await this.extractAttributeLabelValues(page);

        if (Object.keys(technicalDataRaw).length === 0) {
          technicalDataRaw = this.buildTechnicalDataRaw(labelValues);
        }

        const packagingComposite = this.extractPackagingComposite(labelValues);
        if (packagingComposite) packagingValuesSeen.add(packagingComposite);

        if (!priceText) {
          const priceLocator = page.locator(jordanshopConfig.selectors.price);
          if ((await priceLocator.count()) > 0) {
            priceText = await priceLocator.first().textContent();
          }
        }

        const imageSrcRaw = await page
          .locator(jordanshopConfig.selectors.mainImage)
          .first()
          .getAttribute("src");

        variants.push({
          code: this.extractColorCode(option.label),
          supplierProductId: this.extractProductId(pageUrl),
          supplierColorName: option.label,
          pageUrl,
          imageSrcRaw,
        });
      }

      if (packagingValuesSeen.size === 1) {
        // size === 1 guarantees the iterator yields exactly one defined value.
        technicalDataRaw.verpackung = packagingValuesSeen.values().next().value as string;
      } else if (packagingValuesSeen.size > 1) {
        console.warn(
          `Warnung: Verpackungsangaben unterscheiden sich zwischen Varianten dieser Linie (${packagingValuesSeen.size} unterschiedliche Werte gefunden) - packagePrice wird NICHT gesetzt, manuell pruefen.`
        );
      }

      return {
        lineId: meta.lineId,
        supplier: "jordanshop",
        sourceUrl: lineUrl,
        articleNumberPrefix: meta.articleNumberPrefix,
        priceText,
        technicalDataRaw,
        variants,
        scrapedAt: new Date().toISOString(),
      };
    } finally {
      const browser = context.browser();
      await context.close();
      await browser?.close();
    }
  }

  private async extractAttributeLabelValues(page: Page): Promise<Record<string, string>> {
    return page.evaluate(
      ({ rowSel, labelSel, valueSel }) => {
        const rows = Array.from(document.querySelectorAll(rowSel));
        const result: Record<string, string> = {};
        for (const row of rows) {
          const label = row.querySelector(labelSel)?.textContent?.trim();
          const value = row.querySelector(valueSel)?.textContent?.trim();
          if (label && value) result[label] = value;
        }
        return result;
      },
      {
        rowSel: jordanshopConfig.selectors.attributeRow,
        labelSel: jordanshopConfig.selectors.attributeLabel,
        valueSel: jordanshopConfig.selectors.attributeValue,
      }
    );
  }

  private buildTechnicalDataRaw(labelValues: Record<string, string>): Record<string, string> {
    return mapLabelsToCanonicalKeys(labelValues);
  }

  private extractPackagingComposite(labelValues: Record<string, string>): string | null {
    const qmProPaket = labelValues["Inhalt m² pro Paket"];
    const stueckProPalette = labelValues["Stück pro Palette"];
    if (!qmProPaket && !stueckProPalette) return null;
    const parts: string[] = [];
    if (qmProPaket) parts.push(`${qmProPaket} / Paket`);
    if (stueckProPalette) parts.push(`${stueckProPalette} / Palette`);
    return parts.join(" · ");
  }

  private extractColorCode(label: string): string {
    const match = label.match(/^\d+/);
    return match ? match[0] : label;
  }

  private extractProductId(pageUrl: string): string {
    const match = pageUrl.match(/\/product\/(\d+)/);
    return match?.[1] ?? pageUrl;
  }

  private async assertLoggedIn(page: Page): Promise<void> {
    const loginIndicator = page.locator(jordanshopConfig.selectors.loginIndicator);
    if ((await loginIndicator.count()) > 0) {
      throw new Error(
        "jordanshop.de-Session ist abgelaufen oder ungueltig (Login-Element sichtbar). " +
          "Bitte 'npm run jordanshop:login-setup' erneut ausfuehren."
      );
    }
  }
}
