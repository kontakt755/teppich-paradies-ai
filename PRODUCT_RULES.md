# TeppichParadies — Produktregeln (Shopify, Import von jordanshop.de)

Store: TeppichParadies. Shopify Admin MCP-Tool-Prefix: `mcp__87afcfe9-ad55-49fd-b364-c250eb5ccf31__`.
Supplier: jordanshop.de (Jordan Onlineshop), B2B, URLs `https://www.jordanshop.de/de-DE/product/{id}`.

## Produktstruktur (grundsätzlich)

- **Teppichboden** (Farbe × Breite als Varianten): ein Produkt pro Linie, Optionen `["Farbe","Breite"]` bzw. nur `["Farbe"]` bei einer Breite.
- **Vinylboden von der Rolle** UND **Klick-Vinyl / Klebevinyl / Planken**: ein Produkt PRO FARBE (kein Varianten-Produkt), Option `["Title"]`.

## Markennamen (frei erfunden, NICHT der Supplier-Linienname)

- Ein Markenname pro Supplier-Produktlinie, für alle Farben dieser Linie gleich.
- **Diversität Pflicht** (User-Vorgabe): nicht alle Namen auf „-a" enden lassen. Gesunder Mix aus: echten Städte-/Ländernamen (z. B. London, Tokio, Island, Norwegen, Bergen, Porto) UND frei erfundenen Wörtern. Keine sperrigen/fremdsprachigen Namen (z. B. „Quercia" wurde abgelehnt).
- Keine repetitiven Suffix-Muster (früherer Fehler: „-ano"/„-o"-Serie wurde als eintönig bemängelt).
- **Bereits vergebene Namen (nicht wiederverwenden, keine Klangnähe):**
  Teppichboden/Rolle: Kontura, Amara, Serena, Velluna, Practiva, Kalvea, Landora, Eichwald, Terracora, Granitera, Rohan, Norway, Saphir, Banta, Lando, Manda, Mellino, Solterra.
  Klick-Vinyl/Planken: Rovelia (255 Hydro Wood Click), Bergen (DESIGN 555 Click), Porto (Homeline 30 Click), Odense (DESIGN 340 Click).

## Preise

- **Teppichboden / Vinyl von der Rolle**: flacher Preis, live von jordanshop.de übernommen (€/m² × ggf. Umrechnung), identisch für alle Farb-/Breiten-Varianten einer Linie.
- **Klick-Vinyl / Planken mit „Paket"-Daten**: Preis = €/m² (jordanshop) × „Inhalt m² pro Paket" (aus Tab „Verpackungsdetails"), gerundet auf 2 Nachkommastellen. Beispiel Bergen: 48,95 × 1,73 = 84,68 €.
- **Wenn keine Paket-m²-Angabe auf jordanshop.de existiert** (nur „Stück pro Palette", kein „Inhalt m² pro Paket" — Beispiel: Homeline 30 Click / Porto): Preis = reiner €/m²-Wert, KEINE Paketmultiplikation erfinden. Abweichung im Report an den User offenlegen.
- Preis immer live auf der jordanshop.de-Produktseite prüfen, nie aus Erinnerung übernehmen.

## Beschreibungen (descriptionHtml)

Fixes `pd-card`-Template, deutsch, jargonfrei (keine unübersetzten Fachbegriffe wie „Cut Pile"):

```html
<div class="pd-card">
<h3>{Marke} {Produktart}</h3>
<p>{Marke} ist ein {Eigenschaft}… mit {Kurzbeschreibung}. {1-2 Sätze Vorteile}. {Marke} funktioniert mit Fußbodenheizung … und ist in {N} Farben … erhältlich.</p>
<div class="pd-badges">
<span class="pd-badge">…</span> (3-4 Stück)
</div>
<table class="pd-specs">
<tr><th>Eignung</th><td>…</td></tr>
<tr><th>Material</th><td>…</td></tr>
<tr><th>…</th><td>…</td></tr>
</table>
</div>
```

- Teppichboden: Spec-Zeilen Material, Polhöhe, Verfügbare Breiten, Rückenausstattung.
- Vinyl/Planken: Spec-Zeilen Material, Gesamtstärke, Nutzschicht, Nutzungsklasse (falls bekannt).
- Fehlt eine technische Angabe auf jordanshop.de komplett (z. B. Nutzungsklasse bei Homeline 30 Click), NICHT raten — Zeile weglassen und im Report erwähnen.

## Titel

- Teppichboden: `{Marke} Teppichboden {Breiten}` (z. B. „Kalvea Teppichboden 400cm 500cm").
- Klick-Vinyl/Planken: `{Marke} {Farbname} – Klickvinyl {Stärke}mm` (z. B. „Bergen Eiche Hell – Klickvinyl 6mm").

## Farbnamen

- Wenn jordanshop.de KEINE echten Farbnamen liefert (nur Codes): einheitlich `Farbe {Code}` für die GANZE Linie (nie mischen).
- Wenn echte Dekornamen vorhanden (Englisch, z. B. „Incredible Dark Oak"): ins Deutsche übertragen/eindeutschen für den Shopify-Farbnamen (z. B. „Eiche Dunkel").

## SEO-Felder

- `global.title_tag`: `{Produkttitel} | TeppichParadies`
- `global.description_tag`: 1 Satz, Marke + Farbe + wichtigste 2-3 Eigenschaften.
- Tags (lowercase, `key: value`): `art: {typ}`, `material: {material}`, `nutzungsklasse: {X}` (nur falls bekannt, ein Tag pro Klasse), `raum: {raum}` (Standardset), `breite_boden: {X}cm` (nur Teppichboden), `farbe: {farbe}` (nur wenn echte Farbnamen für die ganze Linie bekannt).

## Bilder

- Extraktion je Produktseite: `document.querySelector('main img')?.getAttribute('src')?.split('/').pop()` → base64 (urlsafe, padded) → Python `base64.urlsafe_b64decode(v + '=' * (-len(v) % 4)).decode()` → `https://media.jordanshop.de/original/{ID}-8FXC-prod.JPG`.
- Gleiches Bild wird bei mehreren Breiten einer Farbe nur 1× benötigt.
- Platzhalterbild (`default-image/gallery_preview`) → Farbe ohne Bild komplett weglassen, im Report nennen.
- Direkte `media.jordanshop.de`-URLs funktionieren in `create-product.images` (Shopify hostet sie neu).

## Kategorie & Theme (Shopify, standing)

- Kategorie IMMER: `gid://shopify/TaxonomyCategory/ha-2-5` (Baumaterialien > Fußböden & Teppichböden).
- `templateSuffix`:
  - `"rolle"` für Teppichboden UND Vinyl von der Rolle.
  - `"planken"` für Klick-Vinyl / Klebevinyl / sonstige Planken (Theme-Datei `product.planken.json`, mit „Paket-Auswahl"-Block).

## Metafelder — Klick-Vinyl / Planken (`custom.*`, `shopify.*`, `grosshandel.*`, `global.*`)

| Feld | Typ | Hinweis |
|---|---|---|
| custom.arten | list.metaobject_reference | Klickvinyl=1720951472462, Klebevinyl=1720951570766, Vinyl von der Rolle=1724391686478, Loose=1720951603534 |
| custom.optik | list.metaobject_reference | Holzdekore=1724392833358, Fliesendekore=1724392898894, Steindekore=1724392964430, Salz und Pfeffer=1724392997198, Velours=1727081808206 |
| custom.gesamtstarke | single_line_text_field | z. B. „6 mm" |
| custom.belagsart | single_line_text_field | z. B. „Klick-Vinyl (Designboden mit Klicksystem)" |
| custom.qm_pro_paket | number_decimal | nur wenn auf jordanshop.de vorhanden |
| custom.nutzungsklassen | list.metaobject_reference | Klasse21=1720952127822, 22=1720952160590, 23=1720952193358, 31=1720952357198, 32=1720952389966, 33=1720952422734, 42=1781884649806 |
| custom.brandverhalten | list.metaobject_reference | Bfl-s1=1781884682574, Cfl-S1=1723461796174 (Test=1723464450382 NICHT verwenden) |
| custom.fusbodenheizung | **metaobject_reference (SINGULAR, kein `list.`)** | Ja=1723461632334, Nein=1723461665102 |
| custom.marke | single_line_text_field | erfundener Markenname |
| custom.zimmer | list.metaobject_reference | Wohnzimmer=1720806834510, Schlafzimmer=1720807031118, Kinderzimmer=1720806998350, Flur=1720807293262, Arbeitszimmer=1724382544206, Küche=1724382839118, Treppeneignung=1724382609742 (nur wenn Quelle „Treppeneignung: Ja" bestätigt) |
| shopify.suitable-space | list.metaobject_reference | immer `["gid://shopify/Metaobject/180115210574"]` (Drinnen) |
| shopify.color-pattern | list.metaobject_reference | pro Farbe passendstes Metaobject aus `shopify--color-pattern`; kein Match → weglassen, nicht falsch taggen |
| shopify.allergy-friendly-features | list.metaobject_reference | nur Teppichboden: immer `["gid://shopify/Metaobject/1724763144526"]` |
| shopify.pile-type | list.metaobject_reference | nur Teppichboden: Kurzflor=1724763111758, Hochflor=1761539522894, Samt=1724736012622 |
| grosshandel.sku | single_line_text_field | `{Artikelnummer} – {Supplier-Produktname}, {Code} {Original-Dekorname}` |
| global.title_tag / description_tag | siehe SEO oben |

Fehlt ein technisches Feld komplett auf jordanshop.de (z. B. Nutzungsklasse/Brandverhalten/Fußbodenheizung bei Homeline 30 Click) → Metafeld NICHT setzen, nicht raten.

## Metafelder — Teppichboden / Vinyl von der Rolle

- `custom.fasermaterial` (list.metaobject_reference): Polyamid=1724735717710, Polyester=1727080857934, Polypropylen=1781612544334.
- `custom.florhohe`, `custom.ruckenausstattung`: single_line_text_field.
- Rest wie oben (arten, zimmer, suitable-space, color-pattern, allergy-friendly-features, pile-type).

## Shopify-Produktanlage — Ablauf

1. `create-product` (Status DRAFT, `options:["Title"]` bzw. `["Farbe","Breite"]`, `optionValues` je Variante Pflichtfeld sobald `variants` gesetzt ist).
2. Kombinierte Mutation: `productUpdate` (templateSuffix, category) + `metafieldsSet` (alle Felder oben) + `publishablePublish` (3 Publications: Onlineshop=239013396814, Shop=239013462350, drittes=239013527886).
3. `bulk-update-product-status` → ACTIVE.
4. `add-to-collection` → passende Collection (siehe unten).
5. Bilder direkt bei `create-product` mitgeben (`images: [{url, altText}]`).

## Collections

- Teppichboden: „Teppichboden" (manuell) = `gid://shopify/Collection/688863674702`.
- Vinylboden (alle Unterarten inkl. Klick-/Klebevinyl/Planken): „Vinylboden" (manuell, Parent) = `gid://shopify/Collection/688863740238`.
- Smart Collections (automatisch über `custom.arten`, nicht manuell befüllen): „Vinylboden - Klickvinyl" = 689934369102, „Vinylboden - Klebevinyl" = 689934401870, „Vinylboden - Vinyl von der Rolle" = 689934434638.

## Datenerhebung von jordanshop.de

- Preis, Farben/IDs, Technische Details: über Chrome-Extension (`get_page_text`, `javascript_tool`), NICHT `web_fetch` (Preise oft nicht ohne Login sichtbar, aber meist doch geladen — kurz warten/neu abrufen bei „Bitte warten..").
- Viele Planken-Produktseiten nutzen Klick-Tabs (Technische Details/Verpackungsdetails/Einsatzbereiche und Vorteile/Produktübersicht/Zertifikate) statt offener Accordions — JEDEN Tab einzeln anklicken und danach Text neu auslesen (manche Layouts zeigen bei Mehrfachklick nur den zuletzt geöffneten Tab).
- Grouped/Parent-Produktseiten („Bitte eine Variante auswählen") haben eigene, oft sehr abweichende IDs — beim Extrahieren von Farb→ID-Listen IMMER stichprobenartig verifizieren (bekannter Fehler: eine Variante zeigte fälschlich auf die Parent-ID).
- Kategorie-Übersichtsseiten (z. B. `/de-DE/produkte/Click-Varianten`) sind der zuverlässigste Weg, ALLE Produktlinien einer Kategorie zu finden (besser als Freitextsuche).
- Rate-Limit-Hinweis: `mcp__workspace__web_fetch` auf jordanshop.de ~90-120s zwischen Calls; Chrome-Extension bevorzugen.

## Standing IDs (Referenz)

- Publications: Onlineshop=239013396814, Shop=239013462350, drittes=239013527886.
- Theme: `gid://shopify/OnlineStoreTheme/196301750606` (Horizon, MAIN). Template Planken: `templates/product.planken.json`.
