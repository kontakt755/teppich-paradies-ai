// src/pipeline/research.ts
import type { RawProductLine, SupplierAdapter } from "../suppliers/types.js";

export async function researchProductLine(
  adapter: SupplierAdapter,
  lineUrl: string,
  meta: { lineId: string; articleNumberPrefix: string }
): Promise<RawProductLine> {
  return adapter.fetchProductLine(lineUrl, meta);
}
