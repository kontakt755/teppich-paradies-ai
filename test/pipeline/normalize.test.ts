import { describe, expect, test } from "vitest";
import { normalizeProductLine } from "../../src/pipeline/normalize.js";
import type { RawProductLine } from "../../src/suppliers/types.js";

function buildRawOdenseFixture(): RawProductLine {
  const originalImage = "https://media.jordanshop.de/original/450161-8FXC-prod.JPG";
  const encodedImage = Buffer.from(originalImage).toString("base64url");
  return {
    lineId: "design-340-click",
    supplier: "jordanshop",
    sourceUrl: "https://www.jordanshop.de/de-DE/product/645682",
    articleNumberPrefix: "LVTDESC4",
    priceText: "39,95 €/m²",
    technicalDataRaw: {
      gesamtstaerke: "5 mm",
      nutzschicht: "0,40 mm",
      material: "PVC",
      brandverhalten: "Bfl-s1",
      nutzungsklasse: "32",
      fussbodenheizung: "Ja, Warmwasser",
      raumeignung: "Wohnraum, Gewerbe",
      verpackung: "1,77 m² / Paket · 106,2 m² / Palette · 60 Stück / Palette",
    },
    variants: [
      {
        code: "812",
        supplierProductId: "450161",
        supplierColorName: "Pure Oak",
        pageUrl: "https://www.jordanshop.de/de-DE/product/450161",
        imageSrcRaw: `/_ipx/w_800/${encodedImage}`,
      },
    ],
    scrapedAt: "2026-08-08T10:00:00.000Z",
  };
}

describe("normalizeProductLine", () => {
  test("normalizes the documented DESIGN 340 Click / Odense reference data correctly", () => {
    const result = normalizeProductLine(buildRawOdenseFixture(), "klick-vinyl");

    expect(result.technicalData.gesamtstaerkeMm).toBe(5);
    expect(result.technicalData.nutzschichtMm).toBeCloseTo(0.4, 5);
    expect(result.technicalData.material).toBe("PVC");
    expect(result.technicalData.brandverhalten).toBe("Bfl-s1");
    expect(result.technicalData.nutzungsklasse).toBe("32");
    expect(result.technicalData.fussbodenheizung).toBe("ja");
    expect(result.packaging.qmProPaket).toBeCloseTo(1.77, 5);
    expect(result.packaging.stueckProPalette).toBe(60);
    expect(result.pricePerSqm).toBeCloseTo(39.95, 5);
    expect(result.packagePrice).toBeCloseTo(70.71, 2);
    const [variant] = result.variants;
    expect(variant?.imageUrl).toBe(
      "https://media.jordanshop.de/original/450161-8FXC-prod.JPG"
    );
    expect(variant?.imageStatus).toBe("ok");
  });

  test("missing raw technical fields normalize to null, not guesses", () => {
    const raw = buildRawOdenseFixture();
    delete raw.technicalDataRaw.nutzungsklasse;
    const result = normalizeProductLine(raw, "klick-vinyl");
    expect(result.technicalData.nutzungsklasse).toBeNull();
  });

  test("packaging text without 'm2 / Paket' pattern normalizes qmProPaket to null (Porto case)", () => {
    const raw = buildRawOdenseFixture();
    raw.technicalDataRaw.verpackung = "60 Stück / Palette";
    raw.priceText = "34,95 €/m²";
    const result = normalizeProductLine(raw, "klick-vinyl");
    expect(result.packaging.qmProPaket).toBeNull();
    expect(result.packagePrice).toBeNull();
    expect(result.pricePerSqm).toBeCloseTo(34.95, 5);
  });

  test("prices with German thousands separators parse correctly", () => {
    const raw = buildRawOdenseFixture();
    raw.priceText = "1.299,00 €/m²";
    const result = normalizeProductLine(raw, "klick-vinyl");
    expect(result.pricePerSqm).toBeCloseTo(1299.0, 5);
  });

  test("fussbodenheizung value that is just a heating type name (e.g. 'Warmwasser') normalizes to 'ja'", () => {
    const raw = buildRawOdenseFixture();
    raw.technicalDataRaw.fussbodenheizung = "Warmwasser";
    const result = normalizeProductLine(raw, "klick-vinyl");
    expect(result.technicalData.fussbodenheizung).toBe("ja");
  });

  test("unrecognized fussbodenheizung values normalize to null, not guessed 'ja'", () => {
    const raw = buildRawOdenseFixture();
    raw.technicalDataRaw.fussbodenheizung = "Sonstiges";
    const result = normalizeProductLine(raw, "klick-vinyl");
    expect(result.technicalData.fussbodenheizung).toBeNull();
  });

  test("fussbodenheizung 'Nicht geeignet' normalizes to 'nein'", () => {
    const raw = buildRawOdenseFixture();
    raw.technicalDataRaw.fussbodenheizung = "Nicht geeignet";
    const result = normalizeProductLine(raw, "klick-vinyl");
    expect(result.technicalData.fussbodenheizung).toBe("nein");
  });
});
