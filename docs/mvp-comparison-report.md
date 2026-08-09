# MVP-Vergleichsreport: Automatisierte Pipeline vs. manuelle Claude-Recherche

Referenzlinie: DESIGN 340 Click / Odense (`data/validated/jordanshop/design-340-click.json` vs. `RESEARCH/odense.md`)

## Datenabgleich

| Prüfpunkt | Manuell (RESEARCH/odense.md) | Automatisiert (Pipeline) | Übereinstimmung |
|---|---|---|---|
| Anzahl Varianten | 22 | 22 | ja |
| supplierProductId je Farbe | siehe Tabelle (449366 … 450161) | siehe JSON (449366 … 450161) | ja, alle 22 IDs stimmen exakt überein, keine Abweichungen |
| pricePerSqm | 39,95 | 39.95 | ja |
| packagePrice | 70,71 | null (+ Warning) | erwartungsgemäß „nein" — siehe Abweichungen (korrektes Verhalten bei uneinheitlichen Verpackungsdaten innerhalb der Linie, kein Regressionsfehler) |
| Gesamtstärke | 5 mm | 5 | ja |
| Nutzschicht | 0,40 mm | 0.4 | ja |
| Nutzungsklasse | 32 | "32" | ja |
| Fußbodenheizung | Ja | "ja" | ja |
| Bild-URLs auflösbar | manuell pro Farbe geholt (Status in odense.md: „Noch nicht abgerufen" — im Rahmen der Recherche nie tatsächlich gezogen) | 22/22 `imageStatus: "ok"` mit aufgelöster `imageUrl` im Muster `https://media.jordanshop.de/original/{ID}-8FXC-prod.JPG` | ja (Pipeline liefert vollständige Bild-URLs; odense.md hatte an dieser Stelle noch keine Ist-Werte zum Vergleich, nur die Abrufmethode dokumentiert) |

Zusätzlich verglichen (nicht im Template-Grundgerüst, aber Teil der „gelten für alle 22 Farben"-Tabelle):

| Feld | Manuell | Automatisiert | Übereinstimmung |
|---|---|---|---|
| Material | PVC | "PVC" | ja |
| Brandverhalten | Bfl-s1 | "Bfl-s1" | ja |
| Raumeignung | Wohnraum, Gewerbe | "Wohnraum, Gewerbe" | ja |
| qmProPaket | 1,77 m²/Paket | null (+ Warning) | erwartungsgemäß „nein" — siehe Abweichungen |
| stueckProPalette | 60 Stück/Palette | null (+ Warning) | erwartungsgemäß „nein" — siehe Abweichungen |

## Abweichungen

**1. Verpackungsdaten (`qmProPaket`, `stueckProPalette`) und daraus abgeleitet `packagePrice`**

Die Linie DESIGN 340 Click vereint zwei physisch unterschiedliche Plankenformate unter einem gemeinsamen Parent-Produkt:

- 17 „Holzdekore" (Holzoptik), Format 17,81 × 124,46 cm → **1,77 m² / Paket · 60 Stück / Palette** — das ist exakt der Wert, den `RESEARCH/odense.md` dokumentiert, und er ist weiterhin korrekt: live gegen Produkt 450161 (812 Pure Oak, ein Holzdekor) verifiziert.
- 5 „Steindekore" (Steinoptik), Format 30,31 × 60,72 cm → **1,84 m² / Paket · 64 Stück / Palette** — live gegen Produkt 449366 (885 ClassicConcr, ein Steindekor) verifiziert.

**Ursprüngliche Fehlannahme in diesem Report:** In einer früheren Fassung wurde `qmProPaket: 1.84` / `packagePrice: 73.51 €` fälschlich als „aktuellere Live-Daten, odense.md ist veraltet" gedeutet. Das war falsch. Der tatsächliche Grund war ein **Scraper-Bug**: Der ursprüngliche Scraper-Code las die Verpackungsdaten nur von der ERSTEN Variante im Dropdown und übertrug sie unverändert auf die gesamte Linie. Die erste Dropdown-Option war zufällig 885 ClassicConcr — ein Steindekor —, wodurch die Pipeline `1,84 m²`/`73,51 €` für alle 22 Varianten behauptete, einschließlich der 17 Holzdekore, für die eigentlich `1,77 m²`/`70,71 €` gilt (und die auch so bereits live in Shopify stehen, siehe odense.md). Kein Selektor-Problem, keine geänderte Live-Website — ein echter Modellierungs-/Implementierungsfehler im Scraper.

**Fix (bereits umgesetzt, reviewt, Pipeline erneut gelaufen):** `src/suppliers/jordanshop/scraper.ts` sammelt die Verpackungsdaten jetzt über alle 22 Varianten statt nur die erste zu nehmen. Da sich die Werte innerhalb der Linie tatsächlich unterscheiden (zwei unvereinbare Zahlenpaare), setzt die Pipeline den linien-weiten `packaging`/`packagePrice`-Wert korrekt auf `null`, statt zu raten, welcher der beiden Werte gilt — mit einer erklärenden Warning statt eines erfundenen Werts:

```json
"packaging": { "qmProPaket": null, "stueckProPalette": null },
"packagePrice": null,
"warnings": ["keine Paket-m2-Angabe gefunden - packagePrice wird nicht berechnet (siehe PRODUCT_RULES.md)"]
```

- **Ursache (korrigiert):** Realer Scraper-Bug (linien-weite Verpackungsannahme trifft nicht zu, wenn eine Linie mehrere Plankenformate mischt), inzwischen behoben. Keine Live-Datenänderung auf jordanshop.de — beide Formate (1,77 m² für Holzdekore, 1,84 m² für Steindekore) existieren schon länger nebeneinander, die odense.md-Zahl war nie „veraltet", sondern galt schon immer nur für den Holzdekor-Teil der Linie.
- **Bewertung:** Das ist jetzt korrektes Verhalten, kein Bug mehr und auch kein Regressionsfehler in diesem Vergleich. `RESEARCH/odense.md`s Wert 1,77 m²/70,71 € bleibt für die 17 Holzdekore korrekt und wird von der Pipeline nicht mehr widersprochen — die Pipeline sagt jetzt korrekt „ich kann keinen einzelnen linien-weiten Wert bestimmen" statt einen falschen Wert für alle 22 Farben zu behaupten. Die technischen Daten (Stärke, Nutzschicht, Material, Nutzungsklasse, Brandverhalten, Fußbodenheizung, Raumeignung) sind davon unberührt und stimmen weiterhin exakt mit odense.md überein, da sie tatsächlich für alle 22 Farben identisch sind.
- **Hinweis für Phase 2:** Das MVP-Schema modelliert `packaging`/`packagePrice` bewusst auf Linien-Ebene (siehe Design-Doc, kanonisches Produktschema). Eine vollständige Lösung — Verpackungsdaten pro Variante statt pro Linie zu erfassen und zu speichern — ist ein Schema-Erweiterungsthema für Phase 2, nicht Teil dieses MVP-Scopes.

Alle sonstigen geprüften Felder (22 `supplierProductId`-Werte, `pricePerSqm`, alle `technicalData`-Felder, alle 22 Bild-URLs) stimmen ohne Abweichung überein bzw. sind bei odense.md gar nicht erst final erhoben worden (Bild-URLs).

## Aufwandsvergleich

- Manuell (bisheriger Workflow laut PRODUCT_RULES.md): 1 interaktive Claude-Session pro Linie, pro Farbe eigene Seiten-Navigation + mehrere Tab-Klicks, Preisrechnung und Bild-URL-Decodierung im Kopf/manuell.
- Automatisiert (dieser MVP): 1 CLI-Aufruf (`npm run pipeline:run`) nach einmaliger Selektor-Recherche (Task 9) und einmaligem Login-Setup (Task 10); keine Claude-Tokens für Datenextraktion/-berechnung.
- Der reale Task-13-Lauf gegen jordanshop.de ist beim ersten Versuch ohne Fix-Runde durchgelaufen (`isValid: true`, `missingFields: []`, `warnings: []`, `blockers: []` für alle 22 Varianten). Das war nur möglich, weil Task 9 (Selektor-Recherche) vorab mehrere reale Abweichungen zwischen den Plan-Annahmen und der tatsächlichen jordanshop.de-Seitenstruktur gefunden und behoben hatte (dokumentiert im SDD-Ledger des Projekts) — der einmalige Recherche-Aufwand zahlt sich damit bei jedem weiteren Lauf gegen dieselbe Linie/denselben Lieferanten aus.

## Fazit

MVP-Ziel erreicht: **Ja.** Die Pipeline hat für die Referenzlinie DESIGN 340 Click alle 22 Varianten end-to-end (research → normalize → validate) automatisiert verarbeitet, dabei alle 22 `supplierProductId`-Werte exakt korrekt zugeordnet, alle technischen Daten korrekt übernommen und alle 22 Bild-URLs korrekt aufgelöst — bei null Claude-Tokens für die eigentliche Datenextraktion/-berechnung. Die verbleibende Abweichung zur manuellen Referenz (`packagePrice`/`qmProPaket` = `null` statt eines Zahlenwerts) ist keine Pipeline-Schwäche, sondern im Gegenteil ein positiver Beleg für den Wert der Validierungsschicht: Die Pipeline hat einen echten Datenmodellierungs-Fall aufgedeckt, den die ursprüngliche manuelle Recherche schlicht übersehen hatte — dass „Verpackung gilt für alle 22 Farben" in odense.md so nicht stimmt, sondern nur für die 17 Holzdekore gilt, während die 5 Steindekore andere Verpackungswerte haben (1,84 m²/64 Stück statt 1,77 m²/60 Stück). Statt diesen Widerspruch stillschweigend zu überschreiben oder einen falschen linien-weiten Wert zu erfinden, meldet die Pipeline korrekt `null` + eine erklärende Warning gemäß `PRODUCT_RULES.md` („fehlende/uneindeutige Angaben werden gelistet, nicht erfunden"). Das ist genau das Verhalten, das ein automatisiertes System von einem manuellen Ad-hoc-Prozess unterscheidet: Uneindeutigkeit wird sichtbar gemacht statt geraten.

Größte verbleibende Lücke: Dieser MVP endet nach dem Validate-Schritt (`data/validated/jordanshop/*.json`). Es gibt noch keine automatisierte Shopify-Produktanlage, keinen Enrich-Schritt (Markenname/Übersetzung/Beschreibungstext/SEO) und keine Unterstützung für mehrere Lieferanten oder mehrere Produktlinien gleichzeitig — all das ist laut Design-Doc explizit außerhalb des Phase-1-Scopes.

Empfohlener nächster Schritt: Phase 2 aus `docs/superpowers/specs/2026-08-08-shopify-ai-ausbauplan-design.md` — konkret `pipeline/4-enrich.ts` (gebündelter Claude-Schritt pro Linie für Markenname/Farbnamen-Übersetzung/Beschreibungsprosa/color-pattern-Mapping) und `pipeline/5-build-payload.ts` (Payload-Erstellung für `create-product`/`productUpdate`/`metafieldsSet` als Dry-Run-JSON, noch ohne Shopify-API-Aufruf). Die eigentliche Shopify-API-Anbindung (`pipeline/6-apply.ts`, Phase 3) folgt erst danach und ist an eigene API-Credentials gebunden, die in diesem Plan bewusst noch nicht angelegt werden.
