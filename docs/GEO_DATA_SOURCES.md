# Geo data sources — licensing & attribution

Required by docs/PRD.md §37.

| Dataset | Source | Version/Date | License | Attribution | Generated | Transformation |
|---------|--------|--------------|---------|-------------|-----------|----------------|
| Destatis GV-ISys | https://www.destatis.de/DE/Themen/Laender-Regionen/Regionales/Gemeindeverzeichnis/_inhalt.html | AuszugGV4QAktuell (31.12.2025) | Destatis reuse terms | retain source notice | `cities.generated.json` | City → AGS → primary PLZ (admin seat); Sitz-PLZ remapped to nearest postcode-point when Destatis PO-box PLZ missing from geometry |
| yetzt/postleitzahlen | https://github.com/yetzt/postleitzahlen | 2026.02 (when downloaded) | ODbL-related (OSM-derived) | required before production | `postcode-points.generated.json` | TopoJSON → largest polygon → polylabel |
| Germany states (interim) | https://github.com/isellsoap/deutschlandGeoJSON | bundeslaender-hoch | see upstream | retain notice | `germany-map.generated.json` | simplify optional; production → BKG VG250 |
| BKG VG250 (production target) | https://gdz.bkg.bund.de/…/vg250 | TBD | BKG terms | required source notice | replaces interim map | Germany + Länder → simplified web geometry |
| PLZ localities | npm `postleitzahlen` / OSM | 1.0.0 | ODbL | © OpenStreetMap | `plz-localities.generated.json` | PLZ → Ort; AGS via Wikidata label match (`npm run geo:crests:enrich`) |
| City crests | Wikidata P439+P94 → Wikimedia Commons (local copies) | catalog ~9.9k | PD depiction / usage restricted | retain Commons source in index | `city-assets.generated.json` + `public/assets/city-crests/{ags}.svg` | `npm run geo:crests:sync` / `:missing` / `:enrich` |

**Crest sync notes:** Commons rate-limits (HTTP 429). Prefer `--enrich-only` (index + AGS) then `--missing` with sparse downloads. Resume-safe; browser never talks to Commons/Wikidata.

**Interim note:** V1 map geometry ships from deutschlandGeoJSON until BKG VG250 is licensed and wired. Licensing review is a **release requirement**.
