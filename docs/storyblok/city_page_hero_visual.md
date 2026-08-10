# city_page — Hero Visual Wahl

Space: Halteverbot123.de. Content type `city_page`.

## Editor flow

1. Feld **Hero Visual** (`hero_visual_mode`):
   - `background_image` → klassisches **Hero Hintergrundbild** (+ Zoom)
   - `map_visual` → Block **City Hero Map Visual** (`hero_map_visual`, max. 1)
2. Bei Map-Visual: Block öffnen und **Hero-Foto (links)** (`left_image`) hochladen — nicht das city_page-Hintergrundbild.
3. Geo für den Pin (optional, aber empfohlen):
   - **Gemeinde-AGS** (`municipality_ags`) — 8-stellig, eindeutig (bevorzugt)
   - **Primary-PLZ (Override)** (`primary_postcode`) — nur wenn Sitz-PLZ überschrieben werden soll
   - Ohne AGS: Lookup über `city_name` im Städte-Index (`cities.generated.json`)

Conditional fields blenden die jeweils andere Visual-Option im Editor aus.

## Host rendering

```text
if hero_visual_mode === "map_visual"
  → resolveCityHeroFromStory(city_name, municipality_ags?, primary_postcode?)
  → CityHeroVisual from hero_map_visual[0] + resolved lat/lng
else
  → existing background_image hero
```

AGS wins over name matching. Unknown / ambiguous names → error (no silent Berlin).
