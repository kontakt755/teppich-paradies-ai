import { describe, expect, test } from "vitest";
import { validateProductLine } from "../../src/rules/validate.js";
import type { ProductLineCore } from "../../src/schema/product-line.js";

function buildLine(overrides: Partial<ProductLineCore> = {}): ProductLineCore {
  return {
    lineId: "design-340-click",
    supplier: "jordanshop",
    sourceUrl: "https://www.jordanshop.de/de-DE/product/645682",
    articleNumberPrefix: "LVTDESC4",
    productType: "klick-vinyl",
    technicalData: {
      gesamtstaerkeMm: 5,
      nutzschichtMm: 0.4,
      material: "PVC",
      nutzungsklasse: "32",
      brandverhalten: "Bfl-s1",
      fussbodenheizung: "ja",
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
        imageStatus: "ok",
      },
    ],
    scrapedAt: "2026-08-08T10:00:00.000Z",
    ...overrides,
  };
}

describe("validateProductLine", () => {
  test("a fully complete line has no missing fields, warnings or blockers", () => {
    const result = validateProductLine(buildLine());
    expect(result).toEqual({ missingFields: [], warnings: [], blockers: [], isValid: true });
  });

  test("a null technicalData field is reported as missing but does not block", () => {
    const line = buildLine();
    line.technicalData.nutzungsklasse = null;
    const result = validateProductLine(line);
    expect(result.missingFields).toContain("technicalData.nutzungsklasse");
    expect(result.isValid).toBe(true);
  });

  test("a missing price blocks validity", () => {
    const result = validateProductLine(buildLine({ pricePerSqm: null }));
    expect(result.blockers.length).toBeGreaterThan(0);
    expect(result.isValid).toBe(false);
  });

  test("zero variants blocks validity", () => {
    const line = buildLine();
    line.variants = [];
    const result = validateProductLine(line);
    expect(result.blockers).toContain("keine Varianten gefunden");
    expect(result.isValid).toBe(false);
  });

  test("duplicate supplierProductId across variants blocks validity (known parent-ID bug)", () => {
    const line = buildLine();
    const [firstVariant] = line.variants;
    if (!firstVariant) throw new Error("fixture must include a variant");
    line.variants = [...line.variants, { ...firstVariant, code: "813" }];
    const result = validateProductLine(line);
    expect(result.isValid).toBe(false);
    expect(result.blockers.some((b: string) => b.includes("450161"))).toBe(true);
  });

  test("a placeholder image produces a warning, not a blocker", () => {
    const line = buildLine();
    const [variant] = line.variants;
    if (!variant) throw new Error("fixture must include a variant");
    variant.imageStatus = "placeholder";
    variant.imageUrl = null;
    const result = validateProductLine(line);
    expect(result.warnings.some((w: string) => w.includes("812"))).toBe(true);
    expect(result.isValid).toBe(true);
  });

  test("missing package m2 data produces a warning, not a blocker (documented Porto exception)", () => {
    const line = buildLine();
    line.packaging.qmProPaket = null;
    line.packagePrice = null;
    const result = validateProductLine(line);
    expect(result.warnings.some((w: string) => w.includes("Paket-m"))).toBe(true);
    expect(result.isValid).toBe(true);
  });
});
