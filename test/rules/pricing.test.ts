import { describe, expect, test } from "vitest";
import { calculatePackagePrice } from "../../src/rules/pricing.js";

describe("calculatePackagePrice", () => {
  test("DESIGN 340 Click / Odense: 39,95 x 1,77 = 70,71", () => {
    expect(calculatePackagePrice(39.95, 1.77)).toBeCloseTo(70.71, 2);
  });

  test("DESIGN 555 Click / Bergen: 48,95 x 1,73 = 84,68", () => {
    expect(calculatePackagePrice(48.95, 1.73)).toBeCloseTo(84.68, 2);
  });

  test("Homeline 30 Click / Porto: keine Paket-m2-Angabe -> null, keine erfundene Multiplikation", () => {
    expect(calculatePackagePrice(34.95, null)).toBeNull();
  });

  test("fehlender Preis -> null", () => {
    expect(calculatePackagePrice(null, 1.77)).toBeNull();
  });
});
