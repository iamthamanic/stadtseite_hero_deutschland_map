# Deutschlandkarte — Sweetspot Settings

Stand: **2026-08-10** (Commit-Safepoint `d5645ac` und Folge-Tweaks an Lift / Size-Boost).

Referenz-Viewport für die Abnahme: **1512 × 860** (Desktop, maximiert). Demo-URL: `/demo/halteverbot-berlin`.

Dieses Dokument hält die **aktuell gute Kombination** aus Storyblok-/Demo-Art-Direction und den hardcodierten Feinjustierungen. Wenn etwas „wie gestern“ aussehen soll: hier nachschlagen und die Werte in den genannten Dateien wiederherstellen.

---

## 1. Demo Art Direction (Storyblok-Felder)

Quelle: [`src/app/demo/halteverbot-berlin/page.tsx`](../src/app/demo/halteverbot-berlin/page.tsx)

| Feld | Wert | Wirkung |
|------|------|---------|
| `image_width` | `60` | CMS-Feld (Layer ist ohnehin full-bleed 100 %) |
| `image_opacity` | `100` | Foto volle Deckkraft |
| `image_fade_start` | `36` | Startpunkt der Fade-/Wash-Ramps (% Hero-Breite) |
| `image_fade_strength` | `100` | Maximale Fade-Länge |
| `image_position_x` | `22` | Foto-Framing horizontal |
| `image_position_y` | `50` | Foto-Framing vertikal → `shiftPx ≈ 28` |
| `image_scale` | `100` | immer ≥ 100 — darunter Letterboxing / leere Ränder |
| `map_position_x` | `84` | Horizontaler Nudge-Anker |
| `map_position_y` | `30` | etwas höher, Abstand zum Formular |
| `map_scale` | `165` | kleiner als 190, Süddeutschland bleibt über dem Formular sichtbar |
| `map_opacity` | `100` | |
| `map_glow` | `100` | Bloom / Rim / Mesh-Intensität |
| `map_blue_intensity` | `100` | Fill-Deckkraft |
| `map_fade_left` | `8` | Linker Karten-Fade (CMS; Soft-Edge) |
| `map_rotation` | `6` | Z-Drehung in Grad |
| `map_tilt_y` | `0` | Yaw |
| `map_tilt_x` | `60` | Pitch nach hinten (Haupt-3D-Effekt) |
| `state_border_opacity` | `100` | Ländergrenzen |
| `pin_scale` | `105` | Pin + Label/Crest |
| `pin_glow` | `85` | Pin-Glow / Radar |

Clamp-Grenzen (nicht ändern ohne Absicht): `map_scale` 40–200, `map_tilt_x` −70…70, `map_rotation` −45…45 — [`src/lib/geo/clampVisual.ts`](../src/lib/geo/clampVisual.ts).

---

## 2. Karten-Transform & Layout (hardcoded)

Quelle: [`src/features/city-hero-map/GermanyMap.tsx`](../src/features/city-hero-map/GermanyMap.tsx)

### 2.1 Transform-Kette (Reihenfolge kritisch)

```
translateY(liftPx)
→ scale(SIZE_BOOST)
→ perspective(1600px)
→ translate(nudgeX%, nudgeY%)
→ rotateX(tiltX) rotateY(tiltY) rotate(mapRot)
→ scaleY(stretchY)
```

`liftPx` und `SIZE_BOOST` sitzen **vor** `perspective()` → reine Bildschirm-Korrektur, ohne die 3D-Mathematik zu verbiegen.

### 2.2 Sweetspot-Konstanten

| Konstante | Wert | Formel / Notiz |
|-----------|------|----------------|
| `perspectivePx` | `1600` | CSS perspective |
| `TILT_LENGTH_RECOVERY` | `0.72` | Teilkompensation der `cos(tilt)`-Stauchung |
| `stretchY` (bei 60°) | ≈ `1.72` | `1 + (1/cos − 1) × 0.72` |
| `SHEET_THICKNESS` | `8` | Extrusions-Dicke |
| Extrusion aktiv ab | `\|tiltX\| ≥ 6°` | darunter `extrudeDepth = 0` |
| `liftPx` | `−(|tiltX|/60) × 35` | bei 60° → **−35 px** |
| `SIZE_BOOST` | **`1.14`** | +14 % nach Projektion |
| `transformOrigin` | `center center` | nicht auf `top` stellen |
| Shell top (sm+) | `5.5rem` | Header-Clearance |
| Shell bottom (sm+) | `8rem` | Platz über Buchungsleiste |
| Shell right (lg) | `2rem` (`lg:right-8`) | |
| Layout-Höhe | `min(100, 62 + scale×0.2)%` | bei scale 190 → **100 %** der Shell |
| Desktop max | `min(1100px, 110vh)` × `min(960px, 70vw)` | |
| Mobile max | `min(250px, 32vh)` × `min(165px, 44vw)` | |
| `nudgeX` | `(mapX − 82) × 0.12` | bei 84 → `+0.24 %` |
| `nudgeY` | `(mapY − 48) × 0.22` | bei 48 → `0` |
| `HEADER_SAFE_PX` | `88` | Pin-Billboard-Clamp unter Navbar |
| `PIN_UNIT_HEIGHT` | `52` | Pin-SVG-Höhe in User-Units |

### 2.3 Gemessene Desktop-Größe (1512×758, Sweetspot)

Ungefähre Bounding-Box der projizierten SVG: **~681 × 597 px**, Top ≈ **104 px** (Header endet ≈ 78 px).

---

## 3. Foto-Fade & Blue Wash

Quelle: [`src/features/city-hero/HeroPhotoLayer.tsx`](../src/features/city-hero/HeroPhotoLayer.tsx)

Alle Ramps laufen auf **`100deg`** (leichte Diagonale). Layer-Breite: **100 %** (full bleed).

Mit `image_fade_start = 36` und `image_fade_strength = 100`:

| Stop | Formel | Ergebnis (% Hero-Breite) |
|------|--------|--------------------------|
| `solidUntil` | `fadeStart + 10` | **46** — scharfes Foto voll deckend |
| `fadeMid` | `fadeStart + 28 + 6×s` | **70** |
| `fadeEnd` | `fadeStart + 44 + 10×s` | **90** — scharfes Foto weg |
| `depthEnd` | `fadeEnd + 14` | **100** — Blur-Kopie weg |
| `washStart` | `fadeStart + 8` | **44** — Blauwash startet (nicht früher!) |

### 3.1 Sharp / Depth Masks

- Sharp: `#000 0 → solidUntil → 50% bei fadeMid → transparent bei fadeEnd`
- Depth: `#000 0 → fadeMid → 45% bei fadeEnd → transparent bei depthEnd`

### 3.2 Depth-Foto Filter

`blur(5px) saturate(0.62) brightness(0.6)` — Depth-Kopie zusätzlich `scale(coverScale × 1.06)`.

### 3.3 Blue Wash Stops

| Stop | Farbe |
|------|--------|
| `washStart` | transparent |
| `washStart + 22` | `heroBlue("deep", 0.38)` |
| `washStart + 42` | `heroBlue("abyss", 0.74)` |
| `washStart + 58` | `heroBlue("abyss", 0.95)` |

### 3.4 Foto-Shift (Schild unter Navbar)

`shiftPx = max(0, round(28 + (posY − 50) × 0.85))`  
bei `image_position_y = 50` → **28 px** nach unten. `image_scale` nie unter 100 (sonst Letterbox).

---

## 4. Farben (Hero-Palette)

Quelle: [`src/app/globals.css`](../src/app/globals.css), Helper: [`src/features/city-hero/heroPalette.ts`](../src/features/city-hero/heroPalette.ts)

| Token | RGB | Hex | Einsatz |
|-------|-----|-----|---------|
| `abyss` | `0 28 72` | `#001c48` | Hintergrund-Boden, Wash, Extrusion |
| `deep` | `0 42 100` | `#002a64` | rechtes Feld, Wash-Mittelteil |
| `field` | `3 78 158` | `#034e9e` | Karten-Fill (Süd / Basis) |
| `shelf` | `14 106 196` | `#0e6ac4` | Karten-Fill-Highlight (Nord) |
| `bright` | `18 145 238` | `#1291ee` | Bloom, State-Glow, Mesh-Linien |
| `neon` | `146 255 255` | `#92ffff` | Rim-Kern, Mesh-Dots, Radar |
| `mist` | `109 144 185` | `#6d90b9` | atmosphärischer Dunst (selten) |
| Pin fill | — | `#e53935` | Marker |
| Pin stroke | — | `#7a1210` | Marker-Rand |

---

## 5. Map Styles (bei Glow/Blue/Border = 100)

Quelle: [`src/features/city-hero-map/mapStyles.ts`](../src/features/city-hero-map/mapStyles.ts)

| Element | Wert (bei Intensität 100) |
|---------|---------------------------|
| Fill 0 % | `shelf` α ≈ 1.0 |
| Fill 45 % | `field` α ≈ 1.0 |
| Fill 100 % | `field` α = 1.0 |
| Bloom stroke | `bright` α 1.0 · width **16** · blur **18** |
| Core bloom | `bright` α 1.0 · width **4.4** · blur **3.8** |
| Rim | `neon` α 1.0 · width **1.05** (ungefiltert) |
| State glow | `bright` α 0.64 · width **3.2** · blur **3.4** |
| State stroke | `bright` α 0.95 · width **0.5** |
| Mesh stroke | `bright` α 0.64 |
| Mesh dots | `neon` α 0.5 / bright α 0.95 |
| Drop shadow | `0 16px 30px abyss / 0.75` |
| Extrude fill / edge | `abyss` 0.9 / `bright` 0.55 |
| Mesh line strokeWidth (SVG) | **0.36** |

---

## 6. Mesh-Textur

Quelle: [`src/features/city-hero-map/mapMesh.ts`](../src/features/city-hero-map/mapMesh.ts)

| Parameter | Wert |
|-----------|------|
| Seed | `7` |
| `STEP` | `19` |
| `JITTER` | `0.45` |
| `EDGE_KEEP` | `0.6` |
| Node skip | `roll > 0.72` |
| Bright node | `roll < 0.14` · r `1.3` / sonst r `0.75` |
| Mask | radial, hell am Rand → dunkler zur Mitte |

---

## 7. Pin / Label / Crest

Quelle: [`src/features/city-hero/CityPinBillboard.tsx`](../src/features/city-hero/CityPinBillboard.tsx), [`CityLocationMarker.tsx`](../src/features/city-hero/CityLocationMarker.tsx)

| Parameter | Wert |
|-----------|------|
| Nord-Schwelle | Latitude **> Berlin** → Label **links neben** dem Pin |
| Crest | `21 × s` px |
| Pin SVG | `40 × s` × `52 × s` |
| Font | `max(12, 13 × s)` · weight 600 · uppercase · tracking `0.04em` |
| Label-Offset (beside) | `marginBottom: pinH × 0.06` (nahe Spitze, nicht Mid-Pin) |
| Radar-Ringe | r 16 + statische Kreise 13 / 6.5 / 2.8 |

---

## 8. Schnell-Drehknöpfe

Wenn nur Feintuning nötig ist — in dieser Reihenfolge:

1. **Kippung:** `map_tilt_x` (Demo) — Lift skaliert automatisch mit.
2. **Vertikale Lage:** `liftPx`-Faktor `35` in `GermanyMap.tsx` (höher = stärker nach oben).
3. **Größe:** `SIZE_BOOST` (`1.14`) — nicht `map_scale`, der ist bereits am Layout-Limit.
4. **Foto-Übergang nach rechts:** `washStart = fadeStart + 8` bzw. `image_fade_start` (nicht über ~40 ohne Clamp-Risiko).
5. **Schild-Höhe:** `image_position_y` / `shiftPx`-Floor (`20`).

---

## 9. Nicht tun

- `height / stretchY` zurückbringen — schrumpft Breite mit (aspect-ratio-Bug).
- `transformOrigin: center top` bei starkem Tilt — explodiert die projizierte Höhe.
- `washStart` wieder vor `solidUntil` legen — färbt die Headline-Zone blau.
- Stilles Geo-Fallback auf Berlin / Deutschland-Mitte — PRD verbietet das.
