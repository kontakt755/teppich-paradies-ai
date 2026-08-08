import { describe, expect, test } from "vitest";
import { mapLabelsToCanonicalKeys, parseLabelValuePairs } from "../../../src/suppliers/jordanshop/fields.js";

const ODENSE_PANEL_TEXT = [
  "Stärke (mm): 5 mm",
  "Nutzschicht: 0,40 mm",
  "Gewicht: 9 kg/m²",
  "Material: PVC",
  "Brandverhalten: Bfl-s1",
  "Nutzungsklasse: 32",
  "Fußbodenheizung: Ja, Warmwasser",
  "Treppeneignung: Ja",
  "Raumeignung: Wohnraum, Gewerbe",
  "Verpackung: 1,77 m² / Paket · 106,2 m² / Palette · 60 Stück / Palette",
].join("\n");

describe("parseLabelValuePairs", () => {
  test("splits 'Label: Wert' lines into a lookup object", () => {
    const result = parseLabelValuePairs(ODENSE_PANEL_TEXT);
    expect(result["Stärke (mm)"]).toBe("5 mm");
    expect(result["Fußbodenheizung"]).toBe("Ja, Warmwasser");
  });

  test("ignores lines without a colon", () => {
    const result = parseLabelValuePairs("Kein Doppelpunkt hier\nMaterial: PVC");
    expect(Object.keys(result)).toEqual(["Material"]);
  });
});

describe("mapLabelsToCanonicalKeys", () => {
  test("maps only known German labels to canonical keys", () => {
    const labelValues = parseLabelValuePairs(ODENSE_PANEL_TEXT);
    const canonical = mapLabelsToCanonicalKeys(labelValues);
    expect(canonical).toEqual({
      gesamtstaerke: "5 mm",
      nutzschicht: "0,40 mm",
      material: "PVC",
      brandverhalten: "Bfl-s1",
      nutzungsklasse: "32",
      fussbodenheizung: "Ja, Warmwasser",
      raumeignung: "Wohnraum, Gewerbe",
      verpackung: "1,77 m² / Paket · 106,2 m² / Palette · 60 Stück / Palette",
    });
  });

  test("labels not present on the page are simply absent from the result (not guessed)", () => {
    const canonical = mapLabelsToCanonicalKeys({ Material: "PVC" });
    expect(canonical).toEqual({ material: "PVC" });
    expect(canonical.nutzungsklasse).toBeUndefined();
  });
});
