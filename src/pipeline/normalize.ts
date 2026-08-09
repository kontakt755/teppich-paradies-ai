import type { RawProductLine, RawProductVariant } from "../suppliers/types.js";
import type { ProductLineCore, ProductType } from "../schema/product-line.js";
import { resolveImage } from "../rules/images.js";
import { calculatePackagePrice } from "../rules/pricing.js";

function parseGermanNumber(text: string): number | null {
  const cleaned = text.replace(/\./g, "").replace(",", ".");
  const match = cleaned.match(/-?\d+(\.\d+)?/);
  return match ? Number.parseFloat(match[0]) : null;
}

function parseMm(text: string | undefined): number | null {
  return text ? parseGermanNumber(text) : null;
}

function parseYesNo(text: string | undefined): "ja" | "nein" | null {
  if (!text) return null;
  const lower = text.trim().toLowerCase();
  // Explicit denylist for known negative values
  if (
    lower.startsWith("nein") ||
    lower.startsWith("nicht") ||
    lower === "keine" ||
    lower === "-" ||
    lower === "k.a."
  ) {
    return "nein";
  }
  // Explicit allowlist for known affirmative values
  if (
    lower.startsWith("ja") ||
    lower.includes("warmwasser") ||
    lower.includes("elektro") ||
    lower.includes("geeignet")
  ) {
    return "ja";
  }
  // Unrecognized values return null, not a guess
  return null;
}

function parsePackaging(text: string | undefined): {
  qmProPaket: number | null;
  stueckProPalette: number | null;
} {
  if (!text) return { qmProPaket: null, stueckProPalette: null };
  const qmMatch = text.match(/([\d,.]+)\s*m²\s*\/\s*Paket/i);
  const stueckMatch = text.match(/(\d+)\s*Stück\s*\/\s*Palette/i);
  const qmValue = qmMatch?.[1];
  const stueckValue = stueckMatch?.[1];
  return {
    qmProPaket: qmValue ? parseGermanNumber(qmValue) : null,
    stueckProPalette: stueckValue ? Number.parseInt(stueckValue, 10) : null,
  };
}

export function normalizeProductLine(
  raw: RawProductLine,
  productType: ProductType
): ProductLineCore {
  const technicalData = {
    gesamtstaerkeMm: parseMm(raw.technicalDataRaw.gesamtstaerke),
    nutzschichtMm: parseMm(raw.technicalDataRaw.nutzschicht),
    material: raw.technicalDataRaw.material ?? null,
    nutzungsklasse: raw.technicalDataRaw.nutzungsklasse ?? null,
    brandverhalten: raw.technicalDataRaw.brandverhalten ?? null,
    fussbodenheizung: parseYesNo(raw.technicalDataRaw.fussbodenheizung),
    raumeignung: raw.technicalDataRaw.raumeignung ?? null,
  };

  const packaging = parsePackaging(raw.technicalDataRaw.verpackung);
  const pricePerSqm = raw.priceText ? parseGermanNumber(raw.priceText) : null;
  const packagePrice = calculatePackagePrice(pricePerSqm, packaging.qmProPaket);

  const variants = raw.variants.map((variant: RawProductVariant) => {
    const { imageUrl, imageStatus } = resolveImage(variant.imageSrcRaw);
    return {
      code: variant.code,
      supplierProductId: variant.supplierProductId,
      supplierColorName: variant.supplierColorName,
      imageUrl,
      imageStatus,
    };
  });

  return {
    lineId: raw.lineId,
    supplier: "jordanshop",
    sourceUrl: raw.sourceUrl,
    articleNumberPrefix: raw.articleNumberPrefix,
    productType,
    technicalData,
    packaging,
    pricePerSqm,
    packagePrice,
    variants,
    scrapedAt: raw.scrapedAt,
  };
}
