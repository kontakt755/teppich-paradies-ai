export const TECHNICAL_FIELD_LABELS: Record<string, string> = {
  gesamtstaerke: "Gesamtstärke",
  nutzschicht: "Nutzschicht",
  material: "Material",
  brandverhalten: "Brandverhalten",
  nutzungsklasse: "Nutzungsklasse",
  fussbodenheizung: "Fußbodenheizung",
  raumeignung: "Raumeignung",
  verpackung: "Verpackung",
};

export function parseLabelValuePairs(panelText: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const line of panelText.split("\n")) {
    const separatorIndex = line.indexOf(":");
    if (separatorIndex === -1) continue;
    const label = line.slice(0, separatorIndex).trim();
    const value = line.slice(separatorIndex + 1).trim();
    if (!label || !value) continue;
    result[label] = value;
  }
  return result;
}

export function mapLabelsToCanonicalKeys(
  labelValues: Record<string, string>
): Record<string, string> {
  const canonical: Record<string, string> = {};
  for (const [key, label] of Object.entries(TECHNICAL_FIELD_LABELS)) {
    if (labelValues[label] !== undefined) {
      canonical[key] = labelValues[label];
    }
  }
  return canonical;
}
