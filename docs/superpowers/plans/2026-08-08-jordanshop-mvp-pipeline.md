# Jordanshop MVP-Pipeline (Research → Normalize → Validate) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eine einzige jordanshop.de-Produktlinie (alle Farbvarianten) per Playwright auslesen, auf ein kanonisches internes Produktschema normalisieren, validieren und als eine saubere JSON-Datei speichern — end-to-end, ohne Shopify-Anlage.

**Architecture:** Fünf pure-function-Module (`schema`, `rules/images`, `rules/pricing`, `rules/validate`, `pipeline/normalize`) sind vollständig unit-testbar ohne Netzwerk/Browser. Ein Playwright-basierter Jordanshop-Adapter (`suppliers/jordanshop/*`) implementiert ein generisches `SupplierAdapter`-Interface und liefert Rohdaten. Ein CLI-Orchestrator (`pipeline/run.ts`) verbindet beides: `research (Playwright) → normalize (pure) → validate (pure) → Zod-Schema-Parse → JSON-Datei`.

**Tech Stack:** Node.js (>=18), TypeScript (strict, ESM), Playwright, Zod (Schema/finale Validierung), Vitest (Unit-Tests), tsx (TS-Scripts direkt ausführen), Node built-in `node:util.parseArgs` (kein CLI-Framework nötig).

## Global Constraints

- Nur jordanshop.de, nur eine einzige Produktlinie im MVP — kein Multi-Supplier, kein Multi-Linien-Crawling.
- Playwright nutzt eine bestehende, manuell erstellte Login-Session (gespeicherter Browser-State) — keine Zugangsdaten werden je in Code/Config gespeichert oder eingegeben.
- Generisches `SupplierAdapter`-Interface wird definiert, aber nur für jordanshop.de implementiert.
- Pipeline hat genau die Stufen `research → normalize → validate` und endet mit einer finalen JSON-Datei — keine weiteren Stufen.
- Keine Shopify-API-Anbindung, keine Shopify-Mutationen, kein Enrich-Schritt (Markenname/Beschreibung/SEO) — bewusst außerhalb dieses Plans.
- Keine API-Keys/Secrets werden angelegt. Keine produktiven Änderungen an Shopify oder jordanshop.de.
- Fehlende oder unsichere Daten werden markiert (`missingFields`, `warnings`, `blockers`), niemals erraten.
- Jede Task endet mit einem lauffähigen, testbaren Zwischenstand und einem Commit.

---

## Kontext & bekannte Referenzdaten

Als Ground Truth für Tests/Fixtures und den finalen Testlauf dient die bereits vollständig von Hand recherchierte Linie „DESIGN 340 Click" (Marke „Odense", siehe `RESEARCH/odense.md` und `SHOPIFY_PROGRESS.md`):

- Parent-URL: `https://www.jordanshop.de/de-DE/product/645682`
- Artikelnummer-Präfix: `LVTDESC4`
- 22 Farbvarianten, Preis 39,95 €/m², Paketgröße 1,77 m² → Paketpreis 70,71 €
- Referenz-Einzelseite: Farbe 812 „Pure Oak", `https://www.jordanshop.de/de-DE/product/450161`, Bild-ID `450161-8FXC-prod.JPG`
- Technische Daten (gelten für alle 22 Farben): Gesamtstärke 5 mm, Nutzschicht 0,40 mm, Material PVC, Brandverhalten Bfl-s1, Nutzungsklasse 32, Fußbodenheizung Ja (Warmwasser), Raumeignung Wohnraum/Gewerbe, Verpackung „1,77 m² / Paket · 106,2 m² / Palette · 60 Stück / Palette"

Diese Werte werden in mehreren Tasks als reale (nicht erfundene) Testfixtures verwendet.

---

### Task 1: Projekt-Setup (Node/TypeScript-Grundgerüst)

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `.env.example`
- Modify: `.gitignore`
- Create: `data/raw/jordanshop/.gitkeep`
- Create: `data/validated/jordanshop/.gitkeep`

**Interfaces:**
- Produces: `npm test`, `npm run typecheck`, `npm run jordanshop:login-setup`, `npm run pipeline:run` als Script-Einstiegspunkte (Ziel-Dateien existieren erst in späteren Tasks — bis dahin schlagen die drei letzten Scripts erwartungsgemäß mit „Datei nicht gefunden" fehl).

- [ ] **Step 1: package.json anlegen**

```json
{
  "name": "teppich-paradies-ai",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "engines": { "node": ">=18" },
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest",
    "typecheck": "tsc --noEmit",
    "jordanshop:login-setup": "tsx src/suppliers/jordanshop/login-setup.ts",
    "pipeline:run": "tsx src/pipeline/run.ts"
  },
  "dependencies": {
    "playwright": "^1.47.0",
    "zod": "^3.23.0"
  },
  "devDependencies": {
    "typescript": "^5.5.0",
    "tsx": "^4.16.0",
    "vitest": "^2.0.0",
    "@types/node": "^20.14.0"
  }
}
```

- [ ] **Step 2: tsconfig.json anlegen**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "outDir": "dist",
    "noUncheckedIndexedAccess": true
  },
  "include": ["src", "test"]
}
```

- [ ] **Step 3: .env.example anlegen**

```
# Pfad zur lokal gespeicherten Playwright-Session (siehe Task 10, login-setup).
# Enthält KEINE Zugangsdaten, nur einen Dateipfad.
JORDANSHOP_SESSION_PATH=.auth/jordanshop.session.json
```

- [ ] **Step 4: .gitignore erweitern**

```
node_modules/
dist/
.auth/
data/raw/jordanshop/*.json
!data/raw/jordanshop/.gitkeep
.env
```

- [ ] **Step 5: Platzhalter-Ordner anlegen**

`data/raw/jordanshop/.gitkeep` und `data/validated/jordanshop/.gitkeep` als leere Dateien anlegen (Ordner müssen existieren, roh-JSON wird nicht committet, validierte JSON-Dateien schon — daher kein Ignore-Eintrag für `data/validated/`).

- [ ] **Step 6: Installieren und prüfen**

Run: `npm install`
Expected: Installation erfolgreich, `node_modules/` vorhanden.

Run: `npx playwright install chromium`
Expected: Chromium-Browser für Playwright wird heruntergeladen.

Run: `npm run typecheck`
Expected: PASS (keine `.ts`-Dateien vorhanden, tsc meldet keine Fehler).

- [ ] **Step 7: Commit**

```bash
git add package.json tsconfig.json .env.example .gitignore data/raw/jordanshop/.gitkeep data/validated/jordanshop/.gitkeep
git commit -m "chore: set up Node/TypeScript project scaffold for jordanshop pipeline"
```

---

### Task 2: Kanonisches Produktschema (Zod)

**Files:**
- Create: `src/schema/product-line.ts`
- Test: `test/schema/product-line.test.ts`

**Interfaces:**
- Produces: `ProductType`, `TechnicalDataSchema`, `PackagingSchema`, `ProductVariantSchema`, `ProductLineCoreSchema`, `ValidatedProductLineSchema` und die abgeleiteten Typen `TechnicalData`, `Packaging`, `ProductVariant`, `ProductLineCore`, `ValidatedProductLine`. Alle folgenden Tasks importieren ausschließlich diese Typen/Schemas aus `src/schema/product-line.ts`.

- [ ] **Step 1: Fehlschlagenden Test schreiben**

```typescript
// test/schema/product-line.test.ts
import { describe, expect, test } from "vitest";
import { ValidatedProductLineSchema } from "../../src/schema/product-line";

function buildValidLine() {
  return {
    lineId: "design-340-click",
    supplier: "jordanshop" as const,
    sourceUrl: "https://www.jordanshop.de/de-DE/product/645682",
    articleNumberPrefix: "LVTDESC4",
    productType: "klick-vinyl" as const,
    technicalData: {
      gesamtstaerkeMm: 5,
      nutzschichtMm: 0.4,
      material: "PVC",
      nutzungsklasse: "32",
      brandverhalten: "Bfl-s1",
      fussbodenheizung: "ja" as const,
      raumeignung: "Wohnraum, Gewerbe",
    },
    packaging: { qmProPaket: 1.77, stueckProPalette: 60 },
    pricePerSqm: 39.95,
    packagePrice: 70.71,
    variants: [
      {
        code: "812",
        supplierProductId: "450161",
        supplierColorName: "Pure Oak",
        imageUrl: "https://media.jordanshop.de/original/450161-8FXC-prod.JPG",
        imageStatus: "ok" as const,
      },
    ],
    scrapedAt: "2026-08-08T10:00:00.000Z",
    missingFields: [],
    warnings: [],
    blockers: [],
    isValid: true,
  };
}

describe("ValidatedProductLineSchema", () => {
  test("accepts a fully valid product line", () => {
    expect(() => ValidatedProductLineSchema.parse(buildValidLine())).not.toThrow();
  });

  test("rejects a line with an invalid sourceUrl", () => {
    const invalid = { ...buildValidLine(), sourceUrl: "not-a-url" };
    expect(() => ValidatedProductLineSchema.parse(invalid)).toThrow();
  });

  test("rejects a line missing variants entirely", () => {
    const { variants, ...rest } = buildValidLine();
    expect(() => ValidatedProductLineSchema.parse(rest)).toThrow();
  });

  test("accepts null technicalData fields (missing on source page)", () => {
    const line = buildValidLine();
    line.technicalData.nutzungsklasse = null as unknown as string;
    expect(() => ValidatedProductLineSchema.parse(line)).not.toThrow();
  });
});
```

- [ ] **Step 2: Test laufen lassen, Fehlschlag bestätigen**

Run: `npm test -- test/schema/product-line.test.ts`
Expected: FAIL mit „Cannot find module '../../src/schema/product-line'".

- [ ] **Step 3: Schema implementieren**

```typescript
// src/schema/product-line.ts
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
```

- [ ] **Step 4: Test laufen lassen, Erfolg bestätigen**

Run: `npm test -- test/schema/product-line.test.ts`
Expected: PASS (4 Tests).

- [ ] **Step 5: Commit**

```bash
git add src/schema/product-line.ts test/schema/product-line.test.ts
git commit -m "feat: add canonical product line schema (Zod)"
```

---

### Task 3: Generisches Supplier-Adapter-Interface

**Files:**
- Create: `src/suppliers/types.ts`
- Test: `test/suppliers/types.test.ts`

**Interfaces:**
- Consumes: nichts (nur Node-Standardtypen).
- Produces: `RawProductVariant`, `RawProductLine`, `SupplierAdapter`. Task 7 (normalize), Task 11 (Jordanshop-Scraper) und Task 12 (Pipeline-Orchestrierung) importieren diese Typen aus `src/suppliers/types.ts`.

- [ ] **Step 1: Fehlschlagenden Test schreiben**

```typescript
// test/suppliers/types.test.ts
import { describe, expect, test } from "vitest";
import type { RawProductLine, SupplierAdapter } from "../../src/suppliers/types";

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
    expect(result.variants[0].supplierProductId).toBe("450161");
  });
});
```

- [ ] **Step 2: Test laufen lassen, Fehlschlag bestätigen**

Run: `npm test -- test/suppliers/types.test.ts`
Expected: FAIL mit „Cannot find module '../../src/suppliers/types'".

- [ ] **Step 3: Interface implementieren**

```typescript
// src/suppliers/types.ts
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
```

- [ ] **Step 4: Test laufen lassen, Erfolg bestätigen**

Run: `npm test -- test/suppliers/types.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/suppliers/types.ts test/suppliers/types.test.ts
git commit -m "feat: add generic SupplierAdapter interface and RawProductLine type"
```

---

### Task 4: Bild-URL-Decodierung (`rules/images.ts`)

**Files:**
- Create: `src/rules/images.ts`
- Test: `test/rules/images.test.ts`

**Interfaces:**
- Produces: `resolveImage(rawSrc: string | null): { imageUrl: string | null; imageStatus: "ok" | "missing" | "placeholder" }`, `decodeImageUrl(rawSrc: string): string | null`. Task 7 (normalize) konsumiert `resolveImage`.

- [ ] **Step 1: Fehlschlagenden Test schreiben**

```typescript
// test/rules/images.test.ts
import { describe, expect, test } from "vitest";
import { decodeImageUrl, resolveImage } from "../../src/rules/images";

describe("decodeImageUrl", () => {
  test("round-trips a base64url-encoded original image URL", () => {
    const original = "https://media.jordanshop.de/original/450161-8FXC-prod.JPG";
    const encoded = Buffer.from(original).toString("base64url");
    expect(decodeImageUrl(`/_ipx/w_800/${encoded}`)).toBe(original);
  });

  test("returns null for garbage input that does not decode to a URL", () => {
    expect(decodeImageUrl("/path/not-base64-!!!")).toBeNull();
  });
});

describe("resolveImage", () => {
  test("marks a missing src as missing", () => {
    expect(resolveImage(null)).toEqual({ imageUrl: null, imageStatus: "missing" });
  });

  test("marks jordanshop's default-image placeholder as placeholder", () => {
    const raw = "https://media.jordanshop.de/default-image/gallery_preview.jpg";
    expect(resolveImage(raw)).toEqual({ imageUrl: null, imageStatus: "placeholder" });
  });

  test("resolves a valid encoded src to ok with the decoded URL", () => {
    const original = "https://media.jordanshop.de/original/450161-8FXC-prod.JPG";
    const encoded = Buffer.from(original).toString("base64url");
    expect(resolveImage(`/_ipx/w_800/${encoded}`)).toEqual({
      imageUrl: original,
      imageStatus: "ok",
    });
  });
});
```

- [ ] **Step 2: Test laufen lassen, Fehlschlag bestätigen**

Run: `npm test -- test/rules/images.test.ts`
Expected: FAIL mit „Cannot find module '../../src/rules/images'".

- [ ] **Step 3: Implementieren**

```typescript
// src/rules/images.ts
export type ImageStatus = "ok" | "missing" | "placeholder";

const PLACEHOLDER_MARKERS = ["default-image", "gallery_preview"];

export function decodeImageUrl(rawSrc: string): string | null {
  const segment = rawSrc.split("/").pop();
  if (!segment) return null;
  try {
    const padded = segment + "=".repeat((4 - (segment.length % 4)) % 4);
    const decoded = Buffer.from(padded, "base64url").toString("utf-8");
    return decoded.startsWith("http") ? decoded : null;
  } catch {
    return null;
  }
}

export function resolveImage(rawSrc: string | null): {
  imageUrl: string | null;
  imageStatus: ImageStatus;
} {
  if (!rawSrc) return { imageUrl: null, imageStatus: "missing" };
  if (PLACEHOLDER_MARKERS.some((marker) => rawSrc.includes(marker))) {
    return { imageUrl: null, imageStatus: "placeholder" };
  }
  const imageUrl = decodeImageUrl(rawSrc);
  return imageUrl ? { imageUrl, imageStatus: "ok" } : { imageUrl: null, imageStatus: "missing" };
}
```

- [ ] **Step 4: Test laufen lassen, Erfolg bestätigen**

Run: `npm test -- test/rules/images.test.ts`
Expected: PASS (5 Tests).

- [ ] **Step 5: Commit**

```bash
git add src/rules/images.ts test/rules/images.test.ts
git commit -m "feat: add jordanshop image URL decoding and placeholder detection"
```

---

### Task 5: Paketpreis-Berechnung (`rules/pricing.ts`)

**Files:**
- Create: `src/rules/pricing.ts`
- Test: `test/rules/pricing.test.ts`

**Interfaces:**
- Produces: `calculatePackagePrice(pricePerSqm: number | null, qmProPaket: number | null): number | null`. Task 7 (normalize) konsumiert diese Funktion.

- [ ] **Step 1: Fehlschlagenden Test schreiben**

```typescript
// test/rules/pricing.test.ts
import { describe, expect, test } from "vitest";
import { calculatePackagePrice } from "../../src/rules/pricing";

describe("calculatePackagePrice", () => {
  test("DESIGN 340 Click / Odense: 39,95 x 1,77 = 70,71", () => {
    expect(calculatePackagePrice(39.95, 1.77)).toBeCloseTo(70.71, 2);
  });

  test("DESIGN 555 Click / Bergen: 48,95 x 1,73 = 84,68", () => {
    expect(calculatePackagePrice(48.95, 1.73)).toBeCloseTo(84.68, 2);
  });

  test("Homeline 30 Click / Porto: keine Paket-m2-Angabe -> null, keine erfundene Multiplikation", () => {
    expect(calculatePackagePrice(34.95, null)).toBeNull();
  });

  test("fehlender Preis -> null", () => {
    expect(calculatePackagePrice(null, 1.77)).toBeNull();
  });
});
```

- [ ] **Step 2: Test laufen lassen, Fehlschlag bestätigen**

Run: `npm test -- test/rules/pricing.test.ts`
Expected: FAIL mit „Cannot find module '../../src/rules/pricing'".

- [ ] **Step 3: Implementieren**

```typescript
// src/rules/pricing.ts
export function calculatePackagePrice(
  pricePerSqm: number | null,
  qmProPaket: number | null
): number | null {
  if (pricePerSqm === null || qmProPaket === null) return null;
  return Math.round(pricePerSqm * qmProPaket * 100) / 100;
}
```

- [ ] **Step 4: Test laufen lassen, Erfolg bestätigen**

Run: `npm test -- test/rules/pricing.test.ts`
Expected: PASS (4 Tests).

- [ ] **Step 5: Commit**

```bash
git add src/rules/pricing.ts test/rules/pricing.test.ts
git commit -m "feat: add package price calculation with documented rounding/fallback rules"
```

---

### Task 6: Geschäftsregel-Validierung (`rules/validate.ts`)

**Files:**
- Create: `src/rules/validate.ts`
- Test: `test/rules/validate.test.ts`

**Interfaces:**
- Consumes: `ProductLineCore` aus `src/schema/product-line.ts`.
- Produces: `validateProductLine(line: ProductLineCore): { missingFields: string[]; warnings: string[]; blockers: string[]; isValid: boolean }`. Task 12 (Pipeline-Orchestrierung) konsumiert diese Funktion.

- [ ] **Step 1: Fehlschlagenden Test schreiben**

```typescript
// test/rules/validate.test.ts
import { describe, expect, test } from "vitest";
import { validateProductLine } from "../../src/rules/validate";
import type { ProductLineCore } from "../../src/schema/product-line";

function buildLine(overrides: Partial<ProductLineCore> = {}): ProductLineCore {
  return {
    lineId: "design-340-click",
    supplier: "jordanshop",
    sourceUrl: "https://www.jordanshop.de/de-DE/product/645682",
    articleNumberPrefix: "LVTDESC4",
    productType: "klick-vinyl",
    technicalData: {
      gesamtstaerkeMm: 5,
      nutzschichtMm: 0.4,
      material: "PVC",
      nutzungsklasse: "32",
      brandverhalten: "Bfl-s1",
      fussbodenheizung: "ja",
      raumeignung: "Wohnraum, Gewerbe",
    },
    packaging: { qmProPaket: 1.77, stueckProPalette: 60 },
    pricePerSqm: 39.95,
    packagePrice: 70.71,
    variants: [
      {
        code: "812",
        supplierProductId: "450161",
        supplierColorName: "Pure Oak",
        imageUrl: "https://media.jordanshop.de/original/450161-8FXC-prod.JPG",
        imageStatus: "ok",
      },
    ],
    scrapedAt: "2026-08-08T10:00:00.000Z",
    ...overrides,
  };
}

describe("validateProductLine", () => {
  test("a fully complete line has no missing fields, warnings or blockers", () => {
    const result = validateProductLine(buildLine());
    expect(result).toEqual({ missingFields: [], warnings: [], blockers: [], isValid: true });
  });

  test("a null technicalData field is reported as missing but does not block", () => {
    const line = buildLine();
    line.technicalData.nutzungsklasse = null;
    const result = validateProductLine(line);
    expect(result.missingFields).toContain("technicalData.nutzungsklasse");
    expect(result.isValid).toBe(true);
  });

  test("a missing price blocks validity", () => {
    const result = validateProductLine(buildLine({ pricePerSqm: null }));
    expect(result.blockers.length).toBeGreaterThan(0);
    expect(result.isValid).toBe(false);
  });

  test("zero variants blocks validity", () => {
    const line = buildLine();
    // @ts-expect-error - intentionally testing the zero-variant edge case
    line.variants = [];
    const result = validateProductLine(line);
    expect(result.blockers).toContain("keine Varianten gefunden");
    expect(result.isValid).toBe(false);
  });

  test("duplicate supplierProductId across variants blocks validity (known parent-ID bug)", () => {
    const line = buildLine();
    line.variants = [...line.variants, { ...line.variants[0], code: "813" }];
    const result = validateProductLine(line);
    expect(result.isValid).toBe(false);
    expect(result.blockers.some((b) => b.includes("450161"))).toBe(true);
  });

  test("a placeholder image produces a warning, not a blocker", () => {
    const line = buildLine();
    line.variants[0].imageStatus = "placeholder";
    line.variants[0].imageUrl = null;
    const result = validateProductLine(line);
    expect(result.warnings.some((w) => w.includes("812"))).toBe(true);
    expect(result.isValid).toBe(true);
  });

  test("missing package m2 data produces a warning, not a blocker (documented Porto exception)", () => {
    const line = buildLine();
    line.packaging.qmProPaket = null;
    line.packagePrice = null;
    const result = validateProductLine(line);
    expect(result.warnings.some((w) => w.includes("Paket-m"))).toBe(true);
    expect(result.isValid).toBe(true);
  });
});
```

- [ ] **Step 2: Test laufen lassen, Fehlschlag bestätigen**

Run: `npm test -- test/rules/validate.test.ts`
Expected: FAIL mit „Cannot find module '../../src/rules/validate'".

- [ ] **Step 3: Implementieren**

```typescript
// src/rules/validate.ts
import type { ProductLineCore } from "../schema/product-line";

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
```

- [ ] **Step 4: Test laufen lassen, Erfolg bestätigen**

Run: `npm test -- test/rules/validate.test.ts`
Expected: PASS (7 Tests).

- [ ] **Step 5: Commit**

```bash
git add src/rules/validate.ts test/rules/validate.test.ts
git commit -m "feat: add business-rule validation flagging missing/uncertain data"
```

---

### Task 7: Normalisierung Roh- → Kern-Schema (`pipeline/normalize.ts`)

**Files:**
- Create: `src/pipeline/normalize.ts`
- Test: `test/pipeline/normalize.test.ts`

**Interfaces:**
- Consumes: `RawProductLine` (Task 3), `resolveImage` (Task 4), `calculatePackagePrice` (Task 5), `ProductType`/`ProductLineCore` (Task 2).
- Produces: `normalizeProductLine(raw: RawProductLine, productType: ProductType): ProductLineCore`. Task 12 (Pipeline-Orchestrierung) konsumiert diese Funktion.

- [ ] **Step 1: Fehlschlagenden Test schreiben**

```typescript
// test/pipeline/normalize.test.ts
import { describe, expect, test } from "vitest";
import { normalizeProductLine } from "../../src/pipeline/normalize";
import type { RawProductLine } from "../../src/suppliers/types";

function buildRawOdenseFixture(): RawProductLine {
  const originalImage = "https://media.jordanshop.de/original/450161-8FXC-prod.JPG";
  const encodedImage = Buffer.from(originalImage).toString("base64url");
  return {
    lineId: "design-340-click",
    supplier: "jordanshop",
    sourceUrl: "https://www.jordanshop.de/de-DE/product/645682",
    articleNumberPrefix: "LVTDESC4",
    priceText: "39,95 €/m²",
    technicalDataRaw: {
      gesamtstaerke: "5 mm",
      nutzschicht: "0,40 mm",
      material: "PVC",
      brandverhalten: "Bfl-s1",
      nutzungsklasse: "32",
      fussbodenheizung: "Ja, Warmwasser",
      raumeignung: "Wohnraum, Gewerbe",
      verpackung: "1,77 m² / Paket · 106,2 m² / Palette · 60 Stück / Palette",
    },
    variants: [
      {
        code: "812",
        supplierProductId: "450161",
        supplierColorName: "Pure Oak",
        pageUrl: "https://www.jordanshop.de/de-DE/product/450161",
        imageSrcRaw: `/_ipx/w_800/${encodedImage}`,
      },
    ],
    scrapedAt: "2026-08-08T10:00:00.000Z",
  };
}

describe("normalizeProductLine", () => {
  test("normalizes the documented DESIGN 340 Click / Odense reference data correctly", () => {
    const result = normalizeProductLine(buildRawOdenseFixture(), "klick-vinyl");

    expect(result.technicalData.gesamtstaerkeMm).toBe(5);
    expect(result.technicalData.nutzschichtMm).toBeCloseTo(0.4, 5);
    expect(result.technicalData.material).toBe("PVC");
    expect(result.technicalData.brandverhalten).toBe("Bfl-s1");
    expect(result.technicalData.nutzungsklasse).toBe("32");
    expect(result.technicalData.fussbodenheizung).toBe("ja");
    expect(result.packaging.qmProPaket).toBeCloseTo(1.77, 5);
    expect(result.packaging.stueckProPalette).toBe(60);
    expect(result.pricePerSqm).toBeCloseTo(39.95, 5);
    expect(result.packagePrice).toBeCloseTo(70.71, 2);
    expect(result.variants[0].imageUrl).toBe(
      "https://media.jordanshop.de/original/450161-8FXC-prod.JPG"
    );
    expect(result.variants[0].imageStatus).toBe("ok");
  });

  test("missing raw technical fields normalize to null, not guesses", () => {
    const raw = buildRawOdenseFixture();
    delete raw.technicalDataRaw.nutzungsklasse;
    const result = normalizeProductLine(raw, "klick-vinyl");
    expect(result.technicalData.nutzungsklasse).toBeNull();
  });

  test("packaging text without 'm2 / Paket' pattern normalizes qmProPaket to null (Porto case)", () => {
    const raw = buildRawOdenseFixture();
    raw.technicalDataRaw.verpackung = "60 Stück / Palette";
    raw.priceText = "34,95 €/m²";
    const result = normalizeProductLine(raw, "klick-vinyl");
    expect(result.packaging.qmProPaket).toBeNull();
    expect(result.packagePrice).toBeNull();
    expect(result.pricePerSqm).toBeCloseTo(34.95, 5);
  });
});
```

- [ ] **Step 2: Test laufen lassen, Fehlschlag bestätigen**

Run: `npm test -- test/pipeline/normalize.test.ts`
Expected: FAIL mit „Cannot find module '../../src/pipeline/normalize'".

- [ ] **Step 3: Implementieren**

```typescript
// src/pipeline/normalize.ts
import type { RawProductLine } from "../suppliers/types";
import type { ProductLineCore, ProductType } from "../schema/product-line";
import { resolveImage } from "../rules/images";
import { calculatePackagePrice } from "../rules/pricing";

function parseGermanNumber(text: string): number | null {
  const match = text.replace(",", ".").match(/-?\d+(\.\d+)?/);
  return match ? Number.parseFloat(match[0]) : null;
}

function parseMm(text: string | undefined): number | null {
  return text ? parseGermanNumber(text) : null;
}

function parseYesNo(text: string | undefined): "ja" | "nein" | null {
  if (!text) return null;
  const lower = text.trim().toLowerCase();
  if (lower.startsWith("ja")) return "ja";
  if (lower.startsWith("nein")) return "nein";
  return null;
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
```

- [ ] **Step 4: Test laufen lassen, Erfolg bestätigen**

Run: `npm test -- test/pipeline/normalize.test.ts`
Expected: PASS (3 Tests).

- [ ] **Step 5: Commit**

```bash
git add src/pipeline/normalize.ts test/pipeline/normalize.test.ts
git commit -m "feat: normalize raw jordanshop data to canonical product line schema"
```

---

### Task 8: Jordanshop Feld-Label-Parsing (`suppliers/jordanshop/fields.ts`)

**Files:**
- Create: `src/suppliers/jordanshop/fields.ts`
- Test: `test/suppliers/jordanshop/fields.test.ts`

**Interfaces:**
- Produces: `parseLabelValuePairs(panelText: string): Record<string, string>`, `mapLabelsToCanonicalKeys(labelValues: Record<string, string>): Record<string, string>`. Task 11 (Jordanshop-Scraper) konsumiert beide, um aus dem auf der Produktseite sichtbaren Text (`Label: Wert` pro Zeile) das `technicalDataRaw`-Objekt für `RawProductLine` zu bauen.

Die deutschen Feld-Labels (`Gesamtstärke`, `Nutzschicht`, `Material`, `Brandverhalten`, `Nutzungsklasse`, `Fußbodenheizung`, `Raumeignung`, `Verpackung`) stammen direkt aus der „Technische Daten"-Tabelle in `RESEARCH/odense.md`, die die reale jordanshop.de-Produktseite dokumentiert. Task 9 verifiziert diese Annahme live und passt sie bei Abweichungen an.

- [ ] **Step 1: Fehlschlagenden Test schreiben**

```typescript
// test/suppliers/jordanshop/fields.test.ts
import { describe, expect, test } from "vitest";
import { mapLabelsToCanonicalKeys, parseLabelValuePairs } from "../../../src/suppliers/jordanshop/fields";

const ODENSE_PANEL_TEXT = [
  "Gesamtstärke: 5 mm",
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
    expect(result["Gesamtstärke"]).toBe("5 mm");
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
```

- [ ] **Step 2: Test laufen lassen, Fehlschlag bestätigen**

Run: `npm test -- test/suppliers/jordanshop/fields.test.ts`
Expected: FAIL mit „Cannot find module '../../../src/suppliers/jordanshop/fields'".

- [ ] **Step 3: Implementieren**

```typescript
// src/suppliers/jordanshop/fields.ts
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
```

- [ ] **Step 4: Test laufen lassen, Erfolg bestätigen**

Run: `npm test -- test/suppliers/jordanshop/fields.test.ts`
Expected: PASS (4 Tests).

- [ ] **Step 5: Commit**

```bash
git add src/suppliers/jordanshop/fields.ts test/suppliers/jordanshop/fields.test.ts
git commit -m "feat: add jordanshop German label-to-canonical-field parsing"
```

---

### Task 9: Jordanshop Selektor-Recherche (`config/suppliers/jordanshop.json`)

Dies ist der einzige Task, dessen Ergebnis (die genauen CSS-Selektoren) nicht im Voraus bekannt ist — die bisherige Recherche (`PRODUCT_RULES.md`) dokumentiert Feldnamen und Preisformeln, aber keine CSS-Selektoren. Dieser Task verifiziert das mit echtem Seitenzugriff, statt Selektoren zu raten.

**Files:**
- Create: `config/suppliers/jordanshop.json`

**Interfaces:**
- Produces: die Konfigurationsdatei, die Task 10 (Login-Check) und Task 11 (Scraper) per `import` konsumieren. Erwartete Struktur (Werte werden in diesem Task ermittelt, Struktur steht fest):

```typescript
interface JordanshopConfig {
  baseUrl: string;
  locale: string;
  minDelayMsBetweenRequests: number;
  tabsToClick: string[];
  selectors: {
    variantSelect: string;
    price: string;
    mainImage: string;
    tabButton: string; // Platzhalter {label} wird durch den Tab-Namen ersetzt
    specPanel: string;
    loginIndicator: string; // z.B. Login-Link, der nur sichtbar ist wenn NICHT eingeloggt
  };
}
```

- [ ] **Step 1: Referenzseiten im Browser öffnen (mit bestehender, eingeloggter Session)**

Öffne im bereits eingeloggten Browser (Chrome-Extension oder ein manuell gestarteter `npx playwright codegen https://www.jordanshop.de/de-DE/product/645682`):
- Parent-Seite: `https://www.jordanshop.de/de-DE/product/645682` (DESIGN 340 Click, 22 Farben)
- Einzelseite: `https://www.jordanshop.de/de-DE/product/450161` (Pure Oak)

- [ ] **Step 2: Selektoren ermitteln und live verifizieren**

Für jeden der folgenden Punkte per Browser-DevTools (oder `page.locator(...).count()` in `playwright codegen`) einen Selektor finden, der auf **beiden** Referenzseiten funktioniert:

1. `variantSelect`: das `<select>`-Element mit den 22 Farb-`<option>`s auf der Parent-Seite (Wert jedes `<option>` = jordanshop Produkt-ID, laut `PRODUCT_RULES.md` bereits als zuverlässig bekannt).
2. `price`: Element mit dem €/m²-Preis auf der Einzelseite.
3. `mainImage`: Haupt-Produktbild — laut `PRODUCT_RULES.md` bereits bekannt als `main img`, hier nur bestätigen.
4. `tabButton`: die klickbaren Tab-Buttons (Technische Details/Verpackungsdetails/Einsatzbereiche und Vorteile/Produktübersicht/Zertifikate) — Selektor so wählen, dass er den sichtbaren Tab-Namen als Text enthält (z. B. über `getByRole('tab', { name: ... })` oder `text=...`).
5. `specPanel`: das Element, dessen Text nach jedem Tab-Klick neu ausgelesen wird (laut `PRODUCT_RULES.md`: nach JEDEM Einzel-Klick neu auslesen, nicht nur einmal).
6. `loginIndicator`: ein Element, das NUR sichtbar ist, wenn die Session NICHT eingeloggt ist (z. B. ein „Login"/„Anmelden"-Link im Header) — zum Erkennen einer abgelaufenen Session.

- [ ] **Step 3: Konfigurationsdatei schreiben**

```json
{
  "baseUrl": "https://www.jordanshop.de",
  "locale": "de-DE",
  "minDelayMsBetweenRequests": 3000,
  "tabsToClick": [
    "Technische Details",
    "Verpackungsdetails",
    "Einsatzbereiche und Vorteile",
    "Produktübersicht",
    "Zertifikate"
  ],
  "selectors": {
    "variantSelect": "REPLACE_WITH_VERIFIED_SELECTOR",
    "price": "REPLACE_WITH_VERIFIED_SELECTOR",
    "mainImage": "main img",
    "tabButton": "REPLACE_WITH_VERIFIED_SELECTOR",
    "specPanel": "REPLACE_WITH_VERIFIED_SELECTOR",
    "loginIndicator": "REPLACE_WITH_VERIFIED_SELECTOR"
  }
}
```

Jeden `REPLACE_WITH_VERIFIED_SELECTOR`-Wert durch den in Step 2 gefundenen, live getesteten Selektor ersetzen. Kein Wert darf ungetestet übernommen werden.

- [ ] **Step 4: Verifikation dokumentieren**

Run (Beispiel für einen Selektor-Check via Playwright REPL/codegen-Konsole):
```
await page.locator('<selectors.variantSelect> option').count()
```
Expected: `22` auf der Parent-Seite (bekannte Anzahl Farben laut `RESEARCH/odense.md`).

Für `tabButton`/`specPanel`: manuell einen Tab anklicken, prüfen, dass `specPanel`-Text sich sichtbar ändert.

- [ ] **Step 5: Commit**

```bash
git add config/suppliers/jordanshop.json
git commit -m "chore: document verified jordanshop.de selectors for scraping"
```

---

### Task 10: Login-Session sicher lokal speichern (`suppliers/jordanshop/auth.ts`)

**Files:**
- Create: `src/suppliers/jordanshop/auth.ts`
- Create: `src/suppliers/jordanshop/login-setup.ts`

**Interfaces:**
- Produces: `resolveSessionPath(): string`, `hasStoredSession(): boolean`, `loadSessionContext(): Promise<BrowserContext>`. Task 11 (Scraper) konsumiert `loadSessionContext`.

Wichtig: Es werden zu keinem Zeitpunkt Zugangsdaten (Benutzername/Passwort) in Code, Config oder Umgebungsvariablen abgelegt. `login-setup.ts` öffnet nur ein sichtbares Browserfenster, in dem der Mensch sich selbst einloggt; gespeichert wird ausschließlich der resultierende Browser-Session-State (Cookies/LocalStorage) in einer lokalen, per `.gitignore` ausgeschlossenen Datei.

- [ ] **Step 1: `auth.ts` implementieren**

```typescript
// src/suppliers/jordanshop/auth.ts
import { chromium, type BrowserContext } from "playwright";
import { existsSync } from "node:fs";

export function resolveSessionPath(): string {
  return process.env.JORDANSHOP_SESSION_PATH ?? ".auth/jordanshop.session.json";
}

export function hasStoredSession(): boolean {
  return existsSync(resolveSessionPath());
}

export async function loadSessionContext(): Promise<BrowserContext> {
  const sessionPath = resolveSessionPath();
  if (!hasStoredSession()) {
    throw new Error(
      `Keine gespeicherte jordanshop.de-Session gefunden unter "${sessionPath}". ` +
        `Zuerst ausfuehren: npm run jordanshop:login-setup`
    );
  }
  const browser = await chromium.launch();
  return browser.newContext({ storageState: sessionPath });
}
```

- [ ] **Step 2: `login-setup.ts` implementieren**

```typescript
// src/suppliers/jordanshop/login-setup.ts
import { chromium } from "playwright";
import { createInterface } from "node:readline/promises";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { resolveSessionPath } from "./auth.js";

async function main() {
  const sessionPath = resolveSessionPath();
  mkdirSync(dirname(sessionPath), { recursive: true });

  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto("https://www.jordanshop.de/de-DE/login");

  console.log("Bitte im geoeffneten Browserfenster manuell bei jordanshop.de einloggen.");
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  await rl.question("Wenn der Login erfolgreich war, Enter druecken...");
  rl.close();

  await context.storageState({ path: sessionPath });
  console.log(`Session gespeichert unter: ${sessionPath}`);
  await browser.close();
}

main();
```

- [ ] **Step 3: Manuell ausführen und Ergebnis prüfen**

Run: `npm run jordanshop:login-setup`
Erwartung: Browserfenster öffnet sich, nach manuellem Login und Enter-Druck erscheint „Session gespeichert unter: .auth/jordanshop.session.json".

Run: `git status --short`
Expected: `.auth/jordanshop.session.json` erscheint NICHT in der Ausgabe (durch `.gitignore` aus Task 1 ausgeschlossen).

- [ ] **Step 4: Ladbarkeit der Session bestätigen**

Kurzes Ad-hoc-Skript (nicht Teil des Repos, nur zur Verifikation) ausführen, z. B. via `node --input-type=module`:
```javascript
import { loadSessionContext } from "./src/suppliers/jordanshop/auth.js";
const context = await loadSessionContext();
console.log("Cookies geladen:", (await context.cookies()).length);
await context.close();
```
Expected: Ausgabe zeigt eine Cookie-Anzahl > 0.

- [ ] **Step 5: Commit**

```bash
git add src/suppliers/jordanshop/auth.ts src/suppliers/jordanshop/login-setup.ts
git commit -m "feat: add jordanshop Playwright login-session storage (no credentials in repo)"
```

---

### Task 11: Jordanshop-Scraper (`suppliers/jordanshop/scraper.ts`)

**Files:**
- Create: `src/suppliers/jordanshop/scraper.ts`

**Interfaces:**
- Consumes: `SupplierAdapter`, `RawProductLine`, `RawProductVariant` (Task 3), `loadSessionContext` (Task 10), `parseLabelValuePairs`/`mapLabelsToCanonicalKeys` (Task 8), `config/suppliers/jordanshop.json` (Task 9).
- Produces: `class JordanshopScraper implements SupplierAdapter`. Task 12 (Pipeline-Orchestrierung) instanziiert diese Klasse.

Dieser Task hat keinen automatisierten Unit-Test (er braucht echten Netzwerk-/Browserzugriff mit Login) — er wird in Task 13 end-to-end gegen die reale Seite verifiziert. Stattdessen: Code-Review-Kriterium unten.

- [ ] **Step 1: Implementieren**

```typescript
// src/suppliers/jordanshop/scraper.ts
import type { Page } from "playwright";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import type { RawProductLine, RawProductVariant, SupplierAdapter } from "../types.js";
import { loadSessionContext } from "./auth.js";
import { mapLabelsToCanonicalKeys, parseLabelValuePairs } from "./fields.js";

interface JordanshopConfig {
  baseUrl: string;
  locale: string;
  minDelayMsBetweenRequests: number;
  tabsToClick: string[];
  selectors: {
    variantSelect: string;
    price: string;
    mainImage: string;
    tabButton: string;
    specPanel: string;
    loginIndicator: string;
  };
}

// fs.readFileSync statt JSON-Import-Assertion, da "with { type: 'json' }" erst ab
// neueren Node-Versionen zuverlässig unterstützt wird (Projekt zielt auf Node >=18).
const __dirname = dirname(fileURLToPath(import.meta.url));
const jordanshopConfig: JordanshopConfig = JSON.parse(
  readFileSync(join(__dirname, "../../../config/suppliers/jordanshop.json"), "utf-8")
);

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class JordanshopScraper implements SupplierAdapter {
  async fetchProductLine(
    lineUrl: string,
    meta: { lineId: string; articleNumberPrefix: string }
  ): Promise<RawProductLine> {
    const context = await loadSessionContext();
    const page = await context.newPage();
    await page.goto(lineUrl);
    await this.assertLoggedIn(page);

    const options = await page.locator(`${jordanshopConfig.selectors.variantSelect} option`).all();
    const variants: RawProductVariant[] = [];
    let technicalDataRaw: Record<string, string> = {};
    let priceText: string | null = null;

    for (const option of options) {
      const supplierProductId = await option.getAttribute("value");
      const supplierColorName = (await option.textContent())?.trim() ?? "";
      if (!supplierProductId) continue;

      const pageUrl = `${jordanshopConfig.baseUrl}/${jordanshopConfig.locale}/product/${supplierProductId}`;
      await page.goto(pageUrl);
      await delay(jordanshopConfig.minDelayMsBetweenRequests);
      await this.assertLoggedIn(page);

      const panelText = await this.readAllTabPanels(page);
      const canonicalFields = mapLabelsToCanonicalKeys(parseLabelValuePairs(panelText));
      if (Object.keys(technicalDataRaw).length === 0) {
        technicalDataRaw = canonicalFields;
      }
      if (!priceText) {
        priceText = await page.locator(jordanshopConfig.selectors.price).first().textContent();
      }

      const imageSrcRaw = await page
        .locator(jordanshopConfig.selectors.mainImage)
        .first()
        .getAttribute("src");

      variants.push({
        code: this.extractColorCode(supplierColorName),
        supplierProductId,
        supplierColorName,
        pageUrl,
        imageSrcRaw,
      });
    }

    await context.close();

    return {
      lineId: meta.lineId,
      supplier: "jordanshop",
      sourceUrl: lineUrl,
      articleNumberPrefix: meta.articleNumberPrefix,
      priceText,
      technicalDataRaw,
      variants,
      scrapedAt: new Date().toISOString(),
    };
  }

  private async readAllTabPanels(page: Page): Promise<string> {
    const texts: string[] = [];
    for (const tabName of jordanshopConfig.tabsToClick) {
      const tabButton = page.locator(jordanshopConfig.selectors.tabButton.replace("{label}", tabName));
      if ((await tabButton.count()) === 0) continue;
      await tabButton.first().click();
      const panelText = await page.locator(jordanshopConfig.selectors.specPanel).first().textContent();
      if (panelText) texts.push(panelText);
    }
    return texts.join("\n");
  }

  private extractColorCode(supplierColorName: string): string {
    const match = supplierColorName.match(/^\d+/);
    return match ? match[0] : supplierColorName;
  }

  private async assertLoggedIn(page: Page): Promise<void> {
    const loginIndicator = page.locator(jordanshopConfig.selectors.loginIndicator);
    if ((await loginIndicator.count()) > 0) {
      throw new Error(
        "jordanshop.de-Session ist abgelaufen oder ungueltig (Login-Element sichtbar). " +
          "Bitte 'npm run jordanshop:login-setup' erneut ausfuehren."
      );
    }
  }
}
```

- [ ] **Step 2: Typecheck**

Run: `npm run typecheck`
Expected: PASS. Falls die tatsächlichen Selektor-Strings aus Task 9 abweichende Optional-Chaining-Fälle erzwingen, hier anpassen (kein Verhaltenswechsel, nur Typkorrektheit).

- [ ] **Step 3: Commit**

```bash
git add src/suppliers/jordanshop/scraper.ts
git commit -m "feat: implement jordanshop Playwright scraper against verified selectors"
```

---

### Task 12: Pipeline-Orchestrierung (`pipeline/research.ts`, `pipeline/run.ts`)

**Files:**
- Create: `src/pipeline/research.ts`
- Create: `src/pipeline/run.ts`

**Interfaces:**
- Consumes: `JordanshopScraper` (Task 11), `normalizeProductLine` (Task 7), `validateProductLine` (Task 6), `ValidatedProductLineSchema` (Task 2).
- Produces: CLI-Skript, ausführbar über `npm run pipeline:run -- --url <url> --line-id <id> --article-prefix <prefix> --product-type <type>`. Schreibt `data/raw/jordanshop/<line-id>.json` und `data/validated/jordanshop/<line-id>.json`.

- [ ] **Step 1: `research.ts` implementieren (dünner Wrapper um den Adapter)**

```typescript
// src/pipeline/research.ts
import type { RawProductLine, SupplierAdapter } from "../suppliers/types.js";

export async function researchProductLine(
  adapter: SupplierAdapter,
  lineUrl: string,
  meta: { lineId: string; articleNumberPrefix: string }
): Promise<RawProductLine> {
  return adapter.fetchProductLine(lineUrl, meta);
}
```

- [ ] **Step 2: `run.ts` implementieren**

```typescript
// src/pipeline/run.ts
import { parseArgs } from "node:util";
import { mkdirSync, writeFileSync } from "node:fs";
import { JordanshopScraper } from "../suppliers/jordanshop/scraper.js";
import { researchProductLine } from "./research.js";
import { normalizeProductLine } from "./normalize.js";
import { validateProductLine } from "../rules/validate.js";
import { ValidatedProductLineSchema, type ProductType } from "../schema/product-line.js";

async function main() {
  const { values } = parseArgs({
    options: {
      url: { type: "string" },
      "line-id": { type: "string" },
      "article-prefix": { type: "string" },
      "product-type": { type: "string" },
    },
  });

  if (!values.url || !values["line-id"] || !values["article-prefix"] || !values["product-type"]) {
    console.error(
      "Nutzung: npm run pipeline:run -- --url <lineUrl> --line-id <id> " +
        "--article-prefix <prefix> --product-type <teppichboden|vinyl-rolle|klick-vinyl|klebevinyl>"
    );
    process.exitCode = 1;
    return;
  }

  const scraper = new JordanshopScraper();
  const raw = await researchProductLine(scraper, values.url, {
    lineId: values["line-id"],
    articleNumberPrefix: values["article-prefix"],
  });

  mkdirSync("data/raw/jordanshop", { recursive: true });
  writeFileSync(`data/raw/jordanshop/${raw.lineId}.json`, JSON.stringify(raw, null, 2));

  const core = normalizeProductLine(raw, values["product-type"] as ProductType);
  const validation = validateProductLine(core);
  const validated = ValidatedProductLineSchema.parse({ ...core, ...validation });

  mkdirSync("data/validated/jordanshop", { recursive: true });
  writeFileSync(
    `data/validated/jordanshop/${raw.lineId}.json`,
    JSON.stringify(validated, null, 2)
  );

  console.log(`Fertig: ${validated.variants.length} Varianten, isValid=${validated.isValid}`);
  if (validated.blockers.length > 0) console.log("Blocker:", validated.blockers);
  if (validated.warnings.length > 0) console.log("Warnungen:", validated.warnings);
  if (validated.missingFields.length > 0) console.log("Fehlende Felder:", validated.missingFields);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
```

- [ ] **Step 3: Typecheck**

Run: `npm run typecheck`
Expected: PASS.

- [ ] **Step 4: Alle bisherigen Unit-Tests laufen lassen**

Run: `npm test`
Expected: PASS, alle bisherigen Test-Dateien aus Task 2-8 grün (keine Regression durch die Orchestrierung).

- [ ] **Step 5: Commit**

```bash
git add src/pipeline/research.ts src/pipeline/run.ts
git commit -m "feat: wire up research -> normalize -> validate CLI pipeline"
```

---

### Task 13: Testlauf mit einer echten Jordan-Produktlinie

Kein neuer Code — Verifikation des gesamten Systems gegen die echte, eingeloggte jordanshop.de-Session.

**Voraussetzung:** Task 9 (Selektoren verifiziert) und Task 10 (Login-Session gespeichert) abgeschlossen.

- [ ] **Step 1: Pipeline gegen die bekannte Referenzlinie ausführen**

Run:
```bash
npm run pipeline:run -- \
  --url https://www.jordanshop.de/de-DE/product/645682 \
  --line-id design-340-click \
  --article-prefix LVTDESC4 \
  --product-type klick-vinyl
```

Expected: Konsolenausgabe `Fertig: 22 Varianten, isValid=true` (22 laut `RESEARCH/odense.md`).

- [ ] **Step 2: Bei Fehlern iterieren**

Falls der Lauf fehlschlägt (falscher Selektor, Rate-Limit, Session abgelaufen): Fehlermeldung lesen, betroffenen Selektor in `config/suppliers/jordanshop.json` (Task 9) oder `minDelayMsBetweenRequests` korrigieren, erneut ausführen. Das ist ein normaler, erwarteter Teil dieses Tasks — kein Plan-Fehler.

- [ ] **Step 3: Ergebnisdatei inhaltlich prüfen**

Datei öffnen: `data/validated/jordanshop/design-340-click.json`

Prüfen:
- `variants.length === 22`
- `pricePerSqm` ≈ `39.95`
- `packagePrice` ≈ `70.71`
- `technicalData.gesamtstaerkeMm === 5`, `nutzschichtMm ≈ 0.4`, `nutzungsklasse === "32"`, `fussbodenheizung === "ja"`
- `blockers` ist leer (`isValid: true`)

- [ ] **Step 4: Validierte Ausgabedatei committen**

```bash
git add data/validated/jordanshop/design-340-click.json
git commit -m "test: run MVP pipeline end-to-end against DESIGN 340 Click (jordanshop)"
```

(Die zugehörige `data/raw/jordanshop/design-340-click.json` bleibt laut `.gitignore` aus Task 1 unversioniert — sie ist ein reproduzierbares Zwischenergebnis, kein Artefakt.)

---

### Task 14: Vergleichsreport — Automatisiert vs. bisherige manuelle Claude-Recherche

**Files:**
- Create: `docs/mvp-comparison-report.md`

- [ ] **Step 1: Feld-für-Feld-Vergleich durchführen**

`data/validated/jordanshop/design-340-click.json` gegen die Tabelle in `RESEARCH/odense.md` (22 Zeilen: Code, jordanshop-ID, technische Daten, Preis) abgleichen:
- Für jede der 22 Varianten: `supplierProductId` gegen die dokumentierte jordanshop Produkt-ID vergleichen (muss exakt übereinstimmen).
- `pricePerSqm`/`packagePrice` gegen die dokumentierten 39,95 €/70,71 € vergleichen.
- `technicalData`-Felder gegen die "gelten für alle 22 Farben"-Tabelle vergleichen.
- Prüfen, ob Bild-URLs (`imageUrl`) plausibel dem Muster `https://media.jordanshop.de/original/{ID}-8FXC-prod.JPG` entsprechen.

- [ ] **Step 2: Report schreiben**

```markdown
# MVP-Vergleichsreport: Automatisierte Pipeline vs. manuelle Claude-Recherche

Referenzlinie: DESIGN 340 Click / Odense (`data/validated/jordanshop/design-340-click.json` vs. `RESEARCH/odense.md`)

## Datenabgleich

| Prüfpunkt | Manuell (RESEARCH/odense.md) | Automatisiert (Pipeline) | Übereinstimmung |
|---|---|---|---|
| Anzahl Varianten | 22 | [tatsächlicher Wert] | [ja/nein] |
| supplierProductId je Farbe | siehe Tabelle | siehe JSON | [ja/nein, Abweichungen auflisten] |
| pricePerSqm | 39,95 | [tatsächlicher Wert] | [ja/nein] |
| packagePrice | 70,71 | [tatsächlicher Wert] | [ja/nein] |
| Gesamtstärke | 5 mm | [tatsächlicher Wert] | [ja/nein] |
| Nutzschicht | 0,40 mm | [tatsächlicher Wert] | [ja/nein] |
| Nutzungsklasse | 32 | [tatsächlicher Wert] | [ja/nein] |
| Fußbodenheizung | Ja | [tatsächlicher Wert] | [ja/nein] |
| Bild-URLs auflösbar | manuell pro Farbe geholt | [Anzahl ok/missing/placeholder] | [ja/nein] |

## Abweichungen

[Jede Abweichung einzeln auflisten mit Ursache — Parser-Bug, Selektor-Problem oder echte Datenänderung auf jordanshop.de seit der manuellen Recherche.]

## Aufwandsvergleich

- Manuell (bisheriger Workflow laut PRODUCT_RULES.md): 1 interaktive Claude-Session pro Linie, pro Farbe eigene Seiten-Navigation + mehrere Tab-Klicks, Preisrechnung und Bild-URL-Decodierung im Kopf/manuell.
- Automatisiert (dieser MVP): 1 CLI-Aufruf (`npm run pipeline:run`) nach einmaliger Selektor-Recherche (Task 9) und einmaligem Login-Setup (Task 10); keine Claude-Tokens für Datenextraktion/-berechnung.

## Fazit

[Kurzes Fazit: MVP-Ziel erreicht ja/nein, größte verbleibende Lücke, empfohlener nächster Schritt laut Phase-2-Abschnitt des Ausbauplans (`docs/superpowers/specs/2026-08-08-shopify-ai-ausbauplan-design.md`).]
```

Die eckigen Klammern im Template werden beim Ausführen dieses Tasks mit den tatsächlich beobachteten Werten aus Task 13 gefüllt — nicht mit Platzhaltertext im fertigen Report.

- [ ] **Step 3: Commit**

```bash
git add docs/mvp-comparison-report.md
git commit -m "docs: compare automated MVP pipeline output against manual research baseline"
```

---

## Nicht Teil dieses Plans

Shopify-Produktanlage, Enrich-Schritt (Markenname/Übersetzung/Beschreibung/SEO), Shopify-API-Zugangsdaten, mehrere Lieferanten, mehrere Produktlinien gleichzeitig, Preisänderungs-Monitoring, Ads-Automatisierung, Multi-Agent-Orchestrierung. Siehe `docs/superpowers/specs/2026-08-08-shopify-ai-ausbauplan-design.md`, Abschnitte „Phase 2" und „Phase 3", für den vorgesehenen Anschluss.
