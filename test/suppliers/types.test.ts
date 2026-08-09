import { describe, expect, test } from "vitest";
import type { RawProductLine, SupplierAdapter } from "../../src/suppliers/types.js";

class FakeAdapter implements SupplierAdapter {
  async fetchProductLine(
    lineUrl: string,
    meta: { lineId: string; articleNumberPrefix: string }
  ): Promise<RawProductLine> {
    return {
      lineId: meta.lineId,
      supplier: "jordanshop",
      sourceUrl: lineUrl,
      articleNumberPrefix: meta.articleNumberPrefix,
      priceText: "39,95 €/m²",
      technicalDataRaw: { gesamtstaerke: "5 mm" },
      variants: [
        {
          code: "812",
          supplierProductId: "450161",
          supplierColorName: "Pure Oak",
          pageUrl: `${lineUrl}/450161`,
          imageSrcRaw: null,
        },
      ],
      scrapedAt: new Date().toISOString(),
    };
  }
}

describe("SupplierAdapter interface", () => {
  test("a concrete adapter implementation is usable and type-correct", async () => {
    const adapter = new FakeAdapter();
    const result = await adapter.fetchProductLine("https://example.test/line", {
      lineId: "test-line",
      articleNumberPrefix: "TEST1",
    });
    expect(result.lineId).toBe("test-line");
    expect(result.variants).toHaveLength(1);
    const [variant] = result.variants;
    expect(variant?.supplierProductId).toBe("450161");
  });
});
