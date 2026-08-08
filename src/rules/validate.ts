import type { ProductLineCore } from "../schema/product-line.js";

export interface ValidationResult {
  missingFields: string[];
  warnings: string[];
  blockers: string[];
  isValid: boolean;
}

export function validateProductLine(line: ProductLineCore): ValidationResult {
  const missingFields: string[] = [];
  const warnings: string[] = [];
  const blockers: string[] = [];

  for (const [key, value] of Object.entries(line.technicalData)) {
    if (value === null) missingFields.push(`technicalData.${key}`);
  }

  if (line.pricePerSqm === null || line.pricePerSqm <= 0 || Number.isNaN(line.pricePerSqm)) {
    blockers.push("pricePerSqm fehlt oder ist ungueltig");
  }

  if (line.variants.length === 0) {
    blockers.push("keine Varianten gefunden");
  }

  const idCounts = new Map<string, number>();
  for (const variant of line.variants) {
    idCounts.set(variant.supplierProductId, (idCounts.get(variant.supplierProductId) ?? 0) + 1);
  }
  for (const [id, count] of idCounts) {
    if (count > 1) {
      blockers.push(
        `supplierProductId "${id}" ist ${count}x vergeben - moeglicher Parent-ID-Fehler, manuell pruefen`
      );
    }
  }

  for (const variant of line.variants) {
    if (variant.imageStatus === "missing") {
      warnings.push(`Variante ${variant.code}: kein Bild gefunden`);
    } else if (variant.imageStatus === "placeholder") {
      warnings.push(
        `Variante ${variant.code}: nur Platzhalterbild gefunden, vor Shopify-Import ausschliessen`
      );
    }
  }

  if (line.packaging.qmProPaket === null) {
    warnings.push(
      "keine Paket-m2-Angabe gefunden - packagePrice wird nicht berechnet (siehe PRODUCT_RULES.md)"
    );
  }

  return { missingFields, warnings, blockers, isValid: blockers.length === 0 };
}
