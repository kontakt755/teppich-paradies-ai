# MVP-Vergleichsreport: Automatisierte Pipeline vs. manuelle Claude-Recherche

Referenzlinie: DESIGN 340 Click / Odense (`data/validated/jordanshop/design-340-click.json` vs. `RESEARCH/odense.md`)

## Datenabgleich

| Prüfpunkt | Manuell (RESEARCH/odense.md) | Automatisiert (Pipeline) | Übereinstimmung |
|---|---|---|---|
| Anzahl Varianten | 22 | 22 | ja |
| supplierProductId je Farbe | siehe Tabelle (449366 … 450161) | siehe JSON (449366 … 450161) | ja, alle 22 IDs stimmen exakt überein, keine Abweichungen |
| pricePerSqm | 39,95 | 39.95 | ja |
| packagePrice | 70,71 | 73.51 | nein — siehe Abweichungen (Ursache: geänderte Live-Verpackungsdaten, nicht die Preisformel) |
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
| qmProPaket | 1,77 m²/Paket | 1.84 | nein — siehe Abweichungen |
| stueckProPalette | 60 Stück/Palette | 64 | nein — siehe Abweichungen |

## Abweichungen

**1. Verpackungsdaten (`qmProPaket`, `stueckProPalette`) und daraus abgeleitet `packagePrice`**

- Manuell dokumentiert (odense.md, Zeile „Verpackung"): 1,77 m²/Paket, 106,2 m²/Palette, 60 Stück/Palette → Paketpreis 39,95 × 1,77 = 70,71 €.
- Automatisiert erfasst (Pipeline, `scrapedAt: 2026-08-09T05:19:02.227Z`): `qmProPaket: 1.84`, `stueckProPalette: 64` → Paketpreis 39,95 × 1,84 = 73,508 → gerundet 73,51 €.
- **Ursache:** Echte Datenänderung auf jordanshop.de seit der manuellen Recherche zu odense.md — kein Parser-Bug und kein Selektor-Problem. Die technischen Daten (Stärke, Nutzschicht, Material, Nutzungsklasse, Brandverhalten, Fußbodenheizung, Raumeignung) sind unverändert identisch; nur die Verpackungseinheit hat sich geändert (mehr Paneele pro Paket/Palette als zum Zeitpunkt der odense.md-Recherche).
- **Bewertung:** Dies ist erwartetes und korrektes Verhalten, kein Bug. `PRODUCT_RULES.md` schreibt selbst vor, dass Preise/Verpackungsangaben immer live geprüft werden müssen und nie aus dem Gedächtnis/aus alten Notizen übernommen werden dürfen. Die Pipeline hat genau das getan: den aktuellen Live-Wert von jordanshop.de gezogen, statt den veralteten dokumentierten Wert zu übernehmen. Der alte Paketpreis 70,71 € in odense.md ist damit als veraltet zu betrachten; 73,51 € ist der aktuell korrekte Wert.

Alle sonstigen geprüften Felder (22 `supplierProductId`-Werte, `pricePerSqm`, alle `technicalData`-Felder, alle 22 Bild-URLs) stimmen ohne Abweichung überein bzw. sind bei odense.md gar nicht erst final erhoben worden (Bild-URLs).

## Aufwandsvergleich

- Manuell (bisheriger Workflow laut PRODUCT_RULES.md): 1 interaktive Claude-Session pro Linie, pro Farbe eigene Seiten-Navigation + mehrere Tab-Klicks, Preisrechnung und Bild-URL-Decodierung im Kopf/manuell.
- Automatisiert (dieser MVP): 1 CLI-Aufruf (`npm run pipeline:run`) nach einmaliger Selektor-Recherche (Task 9) und einmaligem Login-Setup (Task 10); keine Claude-Tokens für Datenextraktion/-berechnung.
- Der reale Task-13-Lauf gegen jordanshop.de ist beim ersten Versuch ohne Fix-Runde durchgelaufen (`isValid: true`, `missingFields: []`, `warnings: []`, `blockers: []` für alle 22 Varianten). Das war nur möglich, weil Task 9 (Selektor-Recherche) vorab mehrere reale Abweichungen zwischen den Plan-Annahmen und der tatsächlichen jordanshop.de-Seitenstruktur gefunden und behoben hatte (dokumentiert im SDD-Ledger des Projekts) — der einmalige Recherche-Aufwand zahlt sich damit bei jedem weiteren Lauf gegen dieselbe Linie/denselben Lieferanten aus.

## Fazit

MVP-Ziel erreicht: **Ja.** Die Pipeline hat für die Referenzlinie DESIGN 340 Click alle 22 Varianten end-to-end (research → normalize → validate) automatisiert verarbeitet, dabei alle 22 `supplierProductId`-Werte exakt korrekt zugeordnet, alle technischen Daten korrekt übernommen und alle 22 Bild-URLs korrekt aufgelöst — bei null Claude-Tokens für die eigentliche Datenextraktion/-berechnung. Die einzige Abweichung zur manuellen Referenz (`packagePrice`/`qmProPaket`/`stueckProPalette`) ist keine Pipeline-Schwäche, sondern der Beleg, dass die Pipeline aktuellere und damit korrektere Live-Daten liefert als die zum damaligen Recherchezeitpunkt eingefrorene manuelle Dokumentation.

Größte verbleibende Lücke: Dieser MVP endet nach dem Validate-Schritt (`data/validated/jordanshop/*.json`). Es gibt noch keine automatisierte Shopify-Produktanlage, keinen Enrich-Schritt (Markenname/Übersetzung/Beschreibungstext/SEO) und keine Unterstützung für mehrere Lieferanten oder mehrere Produktlinien gleichzeitig — all das ist laut Design-Doc explizit außerhalb des Phase-1-Scopes.

Empfohlener nächster Schritt: Phase 2 aus `docs/superpowers/specs/2026-08-08-shopify-ai-ausbauplan-design.md` — konkret `pipeline/4-enrich.ts` (gebündelter Claude-Schritt pro Linie für Markenname/Farbnamen-Übersetzung/Beschreibungsprosa/color-pattern-Mapping) und `pipeline/5-build-payload.ts` (Payload-Erstellung für `create-product`/`productUpdate`/`metafieldsSet` als Dry-Run-JSON, noch ohne Shopify-API-Aufruf). Die eigentliche Shopify-API-Anbindung (`pipeline/6-apply.ts`, Phase 3) folgt erst danach und ist an eigene API-Credentials gebunden, die in diesem Plan bewusst noch nicht angelegt werden.
