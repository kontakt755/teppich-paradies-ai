import { z } from "zod";

export const ProductTypeSchema = z.enum([
  "teppichboden",
  "vinyl-rolle",
  "klick-vinyl",
  "klebevinyl",
]);
export type ProductType = z.infer<typeof ProductTypeSchema>;

export const TechnicalDataSchema = z.object({
  gesamtstaerkeMm: z.number().nullable(),
  nutzschichtMm: z.number().nullable(),
  material: z.string().nullable(),
  nutzungsklasse: z.string().nullable(),
  brandverhalten: z.string().nullable(),
  fussbodenheizung: z.enum(["ja", "nein"]).nullable(),
  raumeignung: z.string().nullable(),
});
export type TechnicalData = z.infer<typeof TechnicalDataSchema>;

export const PackagingSchema = z.object({
  qmProPaket: z.number().nullable(),
  stueckProPalette: z.number().nullable(),
});
export type Packaging = z.infer<typeof PackagingSchema>;

export const ProductVariantSchema = z.object({
  code: z.string(),
  supplierProductId: z.string(),
  supplierColorName: z.string(),
  imageUrl: z.string().url().nullable(),
  imageStatus: z.enum(["ok", "missing", "placeholder"]),
});
export type ProductVariant = z.infer<typeof ProductVariantSchema>;

export const ProductLineCoreSchema = z.object({
  lineId: z.string(),
  supplier: z.literal("jordanshop"),
  sourceUrl: z.string().url(),
  articleNumberPrefix: z.string(),
  productType: ProductTypeSchema,
  technicalData: TechnicalDataSchema,
  packaging: PackagingSchema,
  pricePerSqm: z.number().nullable(),
  packagePrice: z.number().nullable(),
  variants: z.array(ProductVariantSchema).min(1),
  scrapedAt: z.string(),
});
export type ProductLineCore = z.infer<typeof ProductLineCoreSchema>;

export const ValidatedProductLineSchema = ProductLineCoreSchema.extend({
  missingFields: z.array(z.string()),
  warnings: z.array(z.string()),
  blockers: z.array(z.string()),
  isValid: z.boolean(),
});
export type ValidatedProductLine = z.infer<typeof ValidatedProductLineSchema>;
