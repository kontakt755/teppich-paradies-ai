import type { RawProductLine } from "../suppliers/types";
import type { ProductLineCore, ProductType } from "../schema/product-line";
import { resolveImage } from "../rules/images";
import { calculatePackagePrice } from "../rules/pricing";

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
  if (lower.startsWith("nein")) return "nein";
  return "ja"; // Any other non-empty value (e.g., "Warmwasser", "Ja", "Ja, Warmwasser") is treated as "ja"
}

function parsePackaging(text: string | undefined): {
  qmProPaket: number | null;
  stueckProPalette: number | null;
} {
  if (!text) return { qmProPaket: null, stueckProPalette: null };
  const qmMatch = text.match(/([\d,.]+)\s*m²\s*\/\s*Paket/i);
  const stueckMatch = text.match(/(\d+)\s*Stück\s*\/\s*Palette/i);
  return {
    qmProPaket: qmMatch ? parseGermanNumber(qmMatch[1]) : null,
    stueckProPalette: stueckMatch ? Number.parseInt(stueckMatch[1], 10) : null,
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

  const variants = raw.variants.map((variant) => {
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
