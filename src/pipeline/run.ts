// src/pipeline/run.ts
import { parseArgs } from "node:util";
import { mkdirSync, writeFileSync } from "node:fs";
import { JordanshopScraper } from "../suppliers/jordanshop/scraper.js";
import { researchProductLine } from "./research.js";
import { normalizeProductLine } from "./normalize.js";
import { validateProductLine } from "../rules/validate.js";
import { ValidatedProductLineSchema, ProductTypeSchema } from "../schema/product-line.js";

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

  const productTypeResult = ProductTypeSchema.safeParse(values["product-type"]);
  if (!productTypeResult.success) {
    console.error(
      `Ungueltiger --product-type "${values["product-type"]}". ` +
        `Erlaubt: teppichboden, vinyl-rolle, klick-vinyl, klebevinyl`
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

  const core = normalizeProductLine(raw, productTypeResult.data);
  const validation = validateProductLine(core);

  if (core.variants.length === 0) {
    console.error(`Abbruch: keine Varianten gefunden fuer Linie "${raw.lineId}".`);
    console.error("Blocker:", validation.blockers);
    console.error(`Rohdaten wurden trotzdem gespeichert: data/raw/jordanshop/${raw.lineId}.json`);
    process.exitCode = 1;
    return;
  }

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
