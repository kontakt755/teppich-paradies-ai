export function calculatePackagePrice(
  pricePerSqm: number | null,
  qmProPaket: number | null
): number | null {
  if (pricePerSqm === null || qmProPaket === null) return null;
  return Math.round(pricePerSqm * qmProPaket * 100) / 100;
}
