# Host-Integration — Übergabe (City Hero Map)

**Für:** Dev, der dieses Feature-Repo in `hv123-website-bp7` (halteverbot123.de) verdrahtet.  
**Feature-Repo:** `stadtseite_hero_deutschland_map` (dieses Repo)  
**Host:** `halteverbot123 - website storyblok/hv123-website-bp7`

## Zielbild

Stadtseiten mit `hero_visual_mode === "map_visual"` rendern `CityHeroVisual` (Foto + SVG-DE-Karte + Pin). Geografie kommt **nicht** aus dem Bestellformular und **nicht** aus Runtime-Geocoding, sondern aus:

```text
city_page.municipality_ags (bevorzugt) | city_page.city_name
  → cities.generated.json  (AGS → primaryPostcode)
  → postcode-points.generated.json  (PLZ → lat/lng)
  → Map-Pin
```

## Was in diesem Repo schon fertig ist

| Liefergegenstand | Status | Pfad / Hinweis |
|------------------|--------|----------------|
| React Visual + Map | fertig | `src/features/city-hero/`, `src/features/city-hero-map/` |
| Geo-Resolve (kein stilles Berlin) | fertig | `src/lib/geo/resolveCityGeo.ts` |
| Städte-Index ~10k Gemeinden | fertig | `src/data/generated/cities.generated.json` |
| PLZ-Punkte | fertig | `src/data/generated/postcode-points.generated.json` |
| Storyblok-Block-Schema (Doku) | fertig | `docs/storyblok/city_hero_map_visual.schema.json` |
| city_page Visual-Felder (Doku) | fertig | `docs/storyblok/city_page_hero_visual.md` |
| Sync-Skript → Host-Daten | fertig | `npm run geo:sync-host` |
| Name-Match-Report | fertig | `docs/GEO_CITY_NAME_MATCH_REPORT.md` |
| Demo lokal | fertig | `/demo/halteverbot-berlin` |

## Was im Storyblok-CMS schon live ist (Space Halteverbot123.de)

Bereits angelegt / erweitert (nicht nochmal von Null bauen):

- Nestable Block **`city_hero_map_visual`**
- **`city_page`**: `hero_visual_mode`, `hero_map_visual`, **`municipality_ags`**, **`primary_postcode`**
- Template-Story „Stadtseite Berlin“ kann als Referenz dienen

Host-CLI-Spiegel: `hv123-website-bp7/scripts/storyblok/cli/components.ts` (bei Drift CMS als Wahrheit nehmen).

## Was der Host-Dev noch tun muss

### 1. Modul aus diesem Repo übernehmen

Empfohlenes Ziel im Host:

`frontend/src/modules/city-hero-map/`

Zu kopieren / zu halten (kein Tailwind/PostCSS ins Host-Root — Host ist SCSS-first):

- `visual/`, `map/`, `geo/` (inkl. `normalizeCityName`, `resolveCityGeo`, `resolveCityHeroFromStory`, `loadCityGeoData`)
- `data/cities.generated.json` + `data/postcode-points.generated.json`
- SCSS/Styles des Moduls (nicht Feature-Repo-`globals.css` blind übernehmen)

Daten-Sync aus Feature-Repo (Sibling-Pfad oder `HOST_CITY_HERO_DATA`):

```bash
# im Feature-Repo
npm run geo:sync-host
# oder:
HOST_CITY_HERO_DATA=/pfad/zu/hv123/.../city-hero-map/data npm run geo:sync-host
```

### 2. Template verdrahten

In `LpCityTemplate` (o. ä.):

- Wenn `hero_visual_mode === "map_visual"` → `resolveCityHeroFromStory(content)` → bei `ok` Map-Visual, sonst Fehlerzustand / bestehendes Fallback-Bild (kein stiller Berlin-Pin)
- Sonst bestehendes Hintergrundbild

### 3. Storyblok-Registry

`city_hero_map_visual` im Host-Registry registrieren (Blok kann über Template gerendert werden; Registry-Stub reicht, wenn das Template den Block liest).

### 4. Stadtseiten-Inhalte

- Beim Anlegen: `city_name` setzen; **`municipality_ags` mitschreiben**, wenn Name eindeutig (CLI-Helper im Host: `resolveMunicipalityAgs`)
- Mehrdeutige Namen (z. B. „Neustadt…“) **nur mit AGS**
- Bulk-Umstellung aller ~4500 Stories auf `map_visual` ist **separater Migrations-Schritt** (nicht Teil dieses Feature-PRs)

### 5. Nicht machen

- Kein Mapbox / Google Maps / Runtime-Geocoding
- Keine Formular-PLZ → Hero-Pin in V1
- Keine Listen aller PLZ einer Stadt in `cities.generated.json` (nur Sitz-PLZ)
- Kein `react-simple-maps`

## Smoke-Check für den Host-Dev

1. Berlin mit `municipality_ags: "11000000"` → Pin Berlin-Mitte-ish  
2. Unbekannter `city_name` → Fehler / Fallback-Bild, **kein** Berlin  
3. Ambiguous Name ohne AGS → Fehler  
4. `npm run build` im Host ohne neues Root-PostCSS  
5. Storyblok Visual Editor: Block + `left_image` editierbar

## Geo aktualisieren (Feature-Repo, Review-PR)

```bash
npm run geo:update    # Destatis + points + validate + report
npm run geo:match     # optional Name-Abgleich
npm run geo:sync-host # danach Host-Daten aktualisieren
```

Destatis-XLSX liegt unter `scripts/geo/.cache/` (gitignored); Download läuft über `download-destatis.ts`.

## Ansprechpartner / Wahrheit

- Produkt & Regeln: `docs/PRD.md`, `AGENTS.md`
- Quellen/Lizenzen: `docs/GEO_DATA_SOURCES.md`
- Letzter Geo-Report: `docs/GEO_UPDATE_REPORT.md`
