# TeppichParadies Shopify-AI-System — Technischer Ausbauplan

Status: Genehmigt (Design), Implementierung noch nicht gestartet.
Kontext: Ablöst den aktuellen, komplett manuellen/Claude-interaktiven Workflow (siehe `PRODUCT_RULES.md`, `SHOPIFY_PROGRESS.md`, `RESEARCH/`) schrittweise durch eine Pipeline aus deterministischen Scripts + gezielt eingesetzter KI.

## Ausgangslage

Heute läuft Recherche (jordanshop.de, per Chrome-Extension interaktiv) und Shopify-Anlage (per Shopify-MCP-Tools) komplett innerhalb einer Claude-Session. Alle Regeln (Preisformeln, Metaobject-IDs, HTML-Templates, Bild-URL-Decodierung) existieren nur als Markdown-Text in `PRODUCT_RULES.md`, den Claude jede Session neu liest und mechanisch anwendet. Das kostet unnötig Tokens/Zeit für Arbeit, die keine KI-Urteilsfähigkeit braucht, und ist fehleranfällig (bekannte Vorfälle: falsche Parent-ID, `fusbodenheizung`-Singular/List-Verwechslung).

## Architekturprinzip: Pipeline mit Datei-Handoff

Fünf Stufen mit klar definiertem JSON-Ein-/Ausgabeformat, jede einzeln lauffähig/testbar/ersetzbar:

```
1. research   → rohe Herstellerdaten holen (Playwright)
2. normalize  → auf internes Produktschema abbilden
3. validate   → Vollständigkeit/Konsistenz prüfen (Script, keine KI)
4. enrich     → Markenname, Übersetzung, Beschreibungstext (Claude, gebündelt) [Phase 2]
5. payload    → fertiges Shopify-Mutation-JSON bauen (Script, keine KI, keine API) [Phase 2]
6. apply      → tatsächlich an Shopify senden (Phase 3, gated) [Phase 3]
```

Nur Stufe „enrich" braucht KI-Urteilsvermögen (Markennamen-Diversität, Übersetzung, Prosa, mehrdeutiges color-pattern-Mapping). Alles andere ist deterministischer Code. Die Architektur ist von Anfang an generisch angelegt (Adapter-Interface für Lieferanten, kanonisches Produktschema), die **erste Implementierung deckt bewusst nur jordanshop.de + eine einzige Produktlinie ab** (MVP-Vorgabe).

## Ordnerstruktur

```
teppich-paradies-ai/
├── PRODUCT_RULES.md, SHOPIFY_PROGRESS.md   # bleiben als Human-readable Übersicht
├── config/
│   └── suppliers/jordanshop.json    # URL-Muster, Bild-Decode-Regel, Rate-Limit, Login-Config-Platzhalter
├── src/
│   ├── suppliers/
│   │   ├── _adapter-interface.ts    # gemeinsames Interface: RawProductLine (generisch, Multi-Supplier-ready)
│   │   └── jordanshop/
│   │       ├── scraper.ts           # Playwright: Login, Kategorie/Linie/Farben, Tab-Klicks, Extraktion
│   │       └── mapping.ts           # rohe Seite → RawProductLine
│   ├── schema/
│   │   └── product-line.ts          # kanonisches internes Produktschema (Rohdaten- und validierte Form)
│   ├── rules/
│   │   ├── pricing.ts               # €/m² × Paket-m², Rundung, Fallback ohne Paketdaten
│   │   ├── images.ts                # base64-Decode-Logik für Bild-URLs
│   │   └── validate.ts              # Pflichtfeld-/Konsistenzchecks, fehlende Angaben flaggen statt raten
│   └── pipeline/
│       ├── 1-research.ts            # ruft Supplier-Adapter auf
│       ├── 2-normalize.ts           # RawProductLine → ProductLine (internes Schema)
│       └── 3-validate.ts            # ProductLine → ValidatedProductLine + Fehlerreport
├── data/
│   ├── raw/jordanshop/{line-id}.json
│   └── validated/jordanshop/{line-id}.json   # MVP-Endergebnis
└── test/
    └── rules/                       # Unit-Tests für Preis-/Bild-/Validierungslogik
```

Nicht Teil des MVP-Ordnerbaums (kommt in Phase 2/3, hier nur als Ausblick genannt): `rules/title.ts`, `rules/description.ts`, `rules/seo.ts`, `pipeline/4-enrich.ts`, `pipeline/5-build-payload.ts`, `pipeline/6-apply.ts`, `config/metaobjects.json`, `config/collections.json`.

`RESEARCH/*.md` bleibt vorerst unangetastet; `data/validated/jordanshop/{line}.json` wird die neue, strukturierte Quelle für neu bearbeitete Linien.

## Kanonisches Produktschema (Kernstück)

Zentrale Design-Entscheidung: ein internes Schema, unabhängig vom Lieferantenformat, das später sowohl Shopify-Payload-Bau als auch einen zweiten Lieferanten-Adapter speist. Grobstruktur (Detailtypisierung folgt in der Implementierung, nicht in diesem Dokument):

- `lineId`, `supplier`, `sourceUrl`, `articleNumberPrefix`
- `productType` (`teppichboden` | `vinyl-rolle` | `klick-vinyl` | `klebevinyl` | ...)
- `technicalData` (Gesamtstärke, Nutzschicht, Material, Nutzungsklasse, Brandverhalten, Fußbodenheizung, ... — jedes Feld optional, `null` wenn Quelle nichts hergibt, NIE geraten)
- `packaging` (m²/Paket falls vorhanden, sonst `null`)
- `pricePerSqm` (roh von der Lieferantenseite)
- `variants[]`: je Farbe `{ code, supplierProductId, supplierColorName, imageUrl, colorFamily? }`

## MVP-Ziel (Phase 1)

**Scope: genau eine Jordan-Produktlinie, komplett end-to-end durch die ersten drei Pipelinestufen.**

Ablauf:
1. `pipeline/1-research.ts` ruft `suppliers/jordanshop/scraper.ts` mit einer Linien-/Parent-URL auf. Playwright loggt sich ein (Session-Config, siehe unten), liest die Farb-/Varianten-Liste aus dem Parent-Dropdown, öffnet jede Farbseite, klickt alle relevanten Tabs (Technische Details/Verpackungsdetails/etc.) und extrahiert Rohtext + Bild-URL-Rohwert. Ergebnis: `data/raw/jordanshop/{line-id}.json`.
2. `pipeline/2-normalize.ts` bildet die Rohdaten auf das kanonische Schema ab (inkl. `rules/pricing.ts` für die Preisformel und `rules/images.ts` für die Bild-URL-Decodierung).
3. `pipeline/3-validate.ts` prüft Pflichtfelder/Konsistenz (`rules/validate.ts`) und schreibt `data/validated/jordanshop/{line-id}.json` + einen Fehlerreport (fehlende technische Angaben werden gelistet, nicht erfunden).

**Empfehlung für die erste Testlinie:** „DESIGN 340 Click" (Odense) — bereits vollständig von Hand recherchiert und in `RESEARCH/odense.md` dokumentiert, dient als bekannte Referenz zum Verifizieren, dass der Scraper korrekte Werte liefert, bevor er auf eine neue, noch unbearbeitete Linie (z. B. „DESIGN 555 Wooden Styles Click" laut `SHOPIFY_PROGRESS.md`) angesetzt wird. Endgültige Wahl bleibt bei dir.

**Explizit NICHT im MVP:**
- Shopify-Produkte automatisch anlegen (keine Payload-Erstellung, keine API)
- mehrere Lieferanten gleichzeitig
- Preisänderungs-Monitoring
- Ads-/SEO-Automatisierung
- komplexe Multi-Agent-Logik
- Enrich-Stufe (Markenname/Beschreibung) — die Architektur sieht sie vor, sie wird aber nicht implementiert, solange nicht mindestens Normalisierung + Validierung für eine Linie sauber funktionieren

**Zugangsdaten-Hinweis:** Der Scraper braucht einen jordanshop.de-Login. In Phase 1 wird nur die Config-Struktur vorbereitet (`config/suppliers/jordanshop.json` + `.env.example` mit Platzhaltern) — echte Zugangsdaten trägst du erst ein, wenn die Implementierung ansteht; es werden jetzt keine Secrets angelegt.

## Phase 2 — Ausbau (weiterhin keine Shopify-API)

- `pipeline/4-enrich.ts`: Claude-Schritt, gebündelt pro Linie (ein Turn für alle Farben statt pro Produkt) — Markenname (Diversitätsregel), deutsche Farbnamen-Übersetzung, Beschreibungsprosa, color-pattern-Mapping bei Mehrdeutigkeit.
- `config/metaobjects.json`, `config/collections.json`: alle GIDs aus `PRODUCT_RULES.md` strukturiert statt als Markdown-Tabelle.
- `rules/title.ts`, `rules/description.ts`, `rules/seo.ts`: Templates aus `PRODUCT_RULES.md` als Funktionen.
- `pipeline/5-build-payload.ts`: baut komplette `create-product` + `productUpdate` + `metafieldsSet`-Payload als JSON (Dry-Run, wird nirgends hingeschickt).
- Kategorie-Übersichtsseiten-Crawler (z. B. `/produkte/Click-Varianten`) zum automatischen Auffinden aller Linien einer Kategorie, inkl. Script-Stichprobenverifikation gegen das bekannte Grouped-Parent-ID-Risiko.
- Rate-Limiting (90–120s) fest im Scraper statt als Merkregel in einem Dokument.

## Phase 3 — Shopify-API-Anbindung + Erweiterungen (gated, deutlich später)

- `pipeline/6-apply.ts`: liest `data/shopify-payload/*.json`, ruft die Shopify Admin GraphQL API auf. Default `--dry-run`, echte Schreibvorgänge nur mit explizitem `--commit`-Flag.
- Wird erst gebaut, wenn du eigene API-Credentials/App bereitstellst — keine Keys, kein Setup in diesem Plan.
- Danach erst, und nur bei Bedarf: zweiter Lieferanten-Adapter, Preisänderungs-Monitoring (Re-Scrape bereits importierter Linien), SEO-/Ads-Automatisierung, ggf. Multi-Agent-Orchestrierung.

## Maßnahmen gegen Claude-/Cowork-Verbrauch (querschnittlich, ab Phase 1 wirksam)

- Alles Mechanische (Preis, Bild-URL, Validierung) raus aus Claude, rein in Code — bereits im MVP.
- Playwright übernimmt das heute größte Zeit-/Token-Loch: interaktives Tab-für-Tab-Klicken pro Produktseite.
- Validierung *vor* jeder Claude-Session fängt Datenfehler ab, bevor teure Korrektur-Turns nötig werden.
- Strukturierte JSON-Konfiguration statt Markdown-Tabellen-Nachschlagen jede Session (ab Phase 2 für Metaobjects/Collections).
- Enrich-Schritt (sobald er kommt) wird pro Linie gebündelt statt pro Farbe/Produkt einzeln angefragt.

## Was in diesem Plan ausdrücklich NICHT passiert

Keine Shopify-API-Verbindung, keine produktiven Shopify-Änderungen, keine API-Keys/Secrets, kein Code wird in diesem Schritt geschrieben — nur der Plan.
