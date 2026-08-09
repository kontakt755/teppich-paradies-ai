import { describe, expect, test } from "vitest";
import { ValidatedProductLineSchema } from "../../src/schema/product-line.js";

function buildValidLine() {
  return {
    lineId: "design-340-click",
    supplier: "jordanshop" as const,
    sourceUrl: "https://www.jordanshop.de/de-DE/product/645682",
    articleNumberPrefix: "LVTDESC4",
    productType: "klick-vinyl" as const,
    technicalData: {
      gesamtstaerkeMm: 5,
      nutzschichtMm: 0.4,
      material: "PVC",
      nutzungsklasse: "32",
      brandverhalten: "Bfl-s1",
      fussbodenheizung: "ja" as const,
      raumeignung: "Wohnraum, Gewerbe",
    },
    packaging: { qmProPaket: 1.77, stueckProPalette: 60 },
    pricePerSqm: 39.95,
    packagePrice: 70.71,
    variants: [
      {
        code: "812",
        supplierProductId: "450161",
        supplierColorName: "Pure Oak",
        imageUrl: "https://media.jordanshop.de/original/450161-8FXC-prod.JPG",
        imageStatus: "ok" as const,
      },
    ],
    scrapedAt: "2026-08-08T10:00:00.000Z",
    missingFields: [],
    warnings: [],
    blockers: [],
    isValid: true,
  };
}

describe("ValidatedProductLineSchema", () => {
  test("accepts a fully valid product line", () => {
    expect(() => ValidatedProductLineSchema.parse(buildValidLine())).not.toThrow();
  });

  test("rejects a line with an invalid sourceUrl", () => {
    const invalid = { ...buildValidLine(), sourceUrl: "not-a-url" };
    expect(() => ValidatedProductLineSchema.parse(invalid)).toThrow();
  });

  test("rejects a line missing variants entirely", () => {
    const { variants, ...rest } = buildValidLine();
    expect(() => ValidatedProductLineSchema.parse(rest)).toThrow();
  });

  test("accepts null technicalData fields (missing on source page)", () => {
    const line = buildValidLine();
    line.technicalData.nutzungsklasse = null as unknown as string;
    expect(() => ValidatedProductLineSchema.parse(line)).not.toThrow();
  });
});
