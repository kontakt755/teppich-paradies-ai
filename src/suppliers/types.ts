export interface RawProductVariant {
  code: string;
  supplierProductId: string;
  supplierColorName: string;
  pageUrl: string;
  imageSrcRaw: string | null;
}

export interface RawProductLine {
  lineId: string;
  supplier: "jordanshop";
  sourceUrl: string;
  articleNumberPrefix: string;
  priceText: string | null;
  technicalDataRaw: Record<string, string>;
  variants: RawProductVariant[];
  scrapedAt: string;
}

export interface SupplierAdapter {
  fetchProductLine(
    lineUrl: string,
    meta: { lineId: string; articleNumberPrefix: string }
  ): Promise<RawProductLine>;
}
