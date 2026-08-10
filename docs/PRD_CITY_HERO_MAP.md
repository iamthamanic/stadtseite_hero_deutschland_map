# PRD — Dynamic City Hero Map for Halteverbot123

**Document status:** Implementation-ready  
**Version:** 1.0  
**Date:** 2026-08-07  
**Product:** halteverbot123.de  
**Area:** Stadtseiten / Storyblok Migration / Hero Visual  
**Frontend:** React 19.2.0  
**CMS:** Storyblok  
**Primary owner:** Website / Digital Product  
**Target file:** `docs/PRD_CITY_HERO_MAP.md`

---

## 1. Executive Summary

The existing city-page hero on halteverbot123.de is to be replaced by a reusable, deterministic visual hero system.

The new hero must visually behave like one coherent premium hero image, but technically remain composed of independent layers:

1. **Left:** an uploadable no-parking-zone photograph.
2. **Center:** a visually calm / faded area behind the existing hero content.
3. **Right:** a deterministic SVG map of Germany with federal-state borders and a location marker.
4. **Overlay:** the existing H1, price, benefits, Google rating badge, navigation and order form remain normal HTML/UI components and are not baked into the hero visual.

The location marker is not positioned manually for normal city pages. Each city page receives a deterministic primary postcode when it is created. That postcode is resolved to a precomputed geographic marker point.

There are **no runtime map API calls**, no Google Maps, no Mapbox tiles, no GitHub requests and no live geocoding.

All geographic source data is processed before production delivery.

The visual must be controllable from Storyblok using normal fields. Editors can change the photo, crop/position, map size, map position, tilt, opacity, fades, glow, marker presentation and responsive behavior without changing the geographic projection.

---

## 2. Problem

The current city pages use a city image as the visual basis of the hero.

This creates several problems:

- thousands of city pages require suitable imagery;
- the visual language is inconsistent between cities;
- location context is not expressed systematically;
- city-specific hero assets create unnecessary editorial work;
- changing the hero art direction across all city pages is expensive;
- manually positioning locations on a map is not scalable;
- using a full interactive map library would add unnecessary runtime weight and complexity.

The new system must create a consistent Germany-wide visual identity while retaining city-specific geographic relevance.

---

## 3. Product Goal

Build one reusable `CityHeroVisual` block that can be used across all city pages.

For a page such as:

```text
/halteverbot-berlin
```

the system must automatically know:

```text
City: Berlin
Primary postcode: resolved from official municipality data
Marker coordinates: deterministic latitude / longitude
Map marker: Berlin
```

The user does not interact with the map.

The user does not enter a postcode in the hero.

The map is a static visual element for the current city page.

---

## 4. Core Design Principle

The hero must **look like one composed image but must not technically be one image**.

```text
┌─────────────────────────────────────────────────────────────┐
│ Navbar                                                      │
│                                                             │
│  PHOTO              EXISTING CONTENT              MAP       │
│  layer              overlay                       layer     │
│                                                             │
│                  Halteverbot für Berlin                     │
│                  online bestellen für                       │
│                         nur 99 €                             │
│                                                             │
│            ✓ benefit   ✓ benefit   ✓ benefit                │
│                      Google badge                            │
│                                                             │
│       ┌───────────────────────────────────────────┐          │
│       │ EXISTING ORDER FORM                       │          │
│       └───────────────────────────────────────────┘          │
└─────────────────────────────────────────────────────────────┘
```

The visual layer exists behind the content:

```text
z-index 1  CityHeroVisual
z-index 2  Existing hero content
z-index 3  Existing order form
z-index 4  Navigation
```

---

## 5. Confirmed Product Decisions

### 5.1 Location behavior

- The marker is determined by the current city page.
- There is no postcode input controlling the hero map.
- The marker does not move after page load.
- There is no marker animation.
- Geographic data is precomputed.
- The same city/postcode must always render the same marker position.

### 5.2 Storyblok responsibility

Storyblok controls the **art direction**, not the geography.

Storyblok controls:

- left image;
- image crop and position;
- image scale;
- image opacity;
- image fade;
- map scale;
- map X/Y position;
- map tilt/rotation;
- map opacity;
- map fade;
- map glow;
- map visual intensity;
- marker size;
- marker glow;
- city label visibility;
- city coat-of-arms visibility;
- desktop/mobile visibility;
- presets.

Storyblok does **not** control:

- geographic projection;
- postcode polygon calculations;
- automated city-to-postcode matching algorithm;
- Germany geometry;
- federal-state geometry;
- generated postcode lookup data.

### 5.3 Existing UI

The following existing components remain outside the visual block:

- top navigation;
- H1;
- price;
- benefit list;
- Google rating badge;
- existing order form.

They may be visually layered over the new background but must remain semantic HTML.

---

## 6. Scope

### 6.1 V1 in scope

- reusable React 19.2 component;
- Storyblok visual block;
- uploadable left-side photo;
- global default photo;
- per-city photo override;
- deterministic Germany SVG;
- subtle federal-state borders;
- deterministic postcode marker;
- optional city name;
- optional city coat of arms;
- automatic city → primary postcode assignment;
- automatic postcode → marker coordinate generation;
- manual geographic fallback;
- responsive desktop/mobile art direction;
- configurable fades;
- configurable map/photo positioning;
- configurable glow and visual strength;
- presets;
- monthly geographic-data update pipeline;
- developer validation;
- no runtime external mapping services;
- accessibility-safe static presentation.

### 6.2 Explicitly out of scope

V1 must not include:

- interactive map;
- zoom;
- pan;
- street map;
- map controls;
- live geocoding;
- live postcode search;
- Mapbox;
- Google Maps;
- MapLibre runtime map;
- real temporary no-parking polygons;
- live order locations;
- user-controlled marker movement;
- route calculations;
- animation of the map or marker;
- Storyblok custom Field Plugin.

---

## 7. Data Architecture

Three data domains are deliberately separated.

```text
A. Municipality identity
   City → AGS → primary postcode

B. Postal geography
   Postcode → postcode polygon → marker coordinate

C. Hero presentation
   Storyblok → photo/map visual settings
```

They must not be merged into one unstructured configuration file.

---

## 8. Source of Truth — City → Primary Postcode

### 8.1 Primary source

Use the official **Gemeindeverzeichnis-Informationssystem (GV-ISys)** published by the German Federal Statistical Office / statistical offices of the federal and state governments.

Reference:

- https://www.destatis.de/DE/Themen/Laender-Regionen/Regionales/Gemeindeverzeichnis/_inhalt.html

GV-ISys contains, among other municipality attributes:

- municipality name;
- Amtlicher Gemeindeschlüssel (AGS);
- Amtlicher Regionalschlüssel (ARS);
- postcode of the administrative seat of the municipality/city.

For this product, the postcode of the administrative seat is the deterministic definition of the city's **primary postcode**.

This avoids an arbitrary rule such as:

- lowest postcode;
- most populous postcode;
- first postcode returned by a geocoder;
- postcode closest to a guessed city center.

### 8.2 Generated municipality index

Create:

```text
src/data/generated/cities.generated.json
```

Example:

```json
{
  "11000000": {
    "ags": "11000000",
    "name": "Berlin",
    "stateCode": "BE",
    "primaryPostcode": "<from-current-GV-ISys>"
  }
}
```

The exact current postcode must come from the imported GV-ISys source and must not be hardcoded from this example.

### 8.3 Matching rule

City pages must be keyed internally by a stable municipality identifier whenever possible.

Preferred:

```text
AGS
```

Not preferred:

```text
city name only
```

Reason: German place names are not globally unique.

The city-page generation flow should therefore resolve:

```text
city name + state / existing migration metadata
                 ↓
                AGS
                 ↓
         primary postcode
```

Once resolved, store the AGS and primary postcode directly on the Storyblok story.

### 8.4 Unsupported locations

Some existing SEO pages may represent:

- districts;
- Ortsteile;
- non-independent settlements;
- historical names;
- marketing names;
- duplicate place names.

These may not exist as independent municipalities in GV-ISys.

Such pages must not silently receive a guessed postcode.

They enter an exception queue:

```text
UNRESOLVED_CITY
```

and require an explicit override.

---

## 9. Source of Truth — Postcode → Geographic Point

### 9.1 Primary source

Use:

**yetzt/postleitzahlen**

Repository:

- https://github.com/yetzt/postleitzahlen

The repository provides German postcode-area geometry in GeoJSON and TopoJSON.

The application must not fetch this repository at runtime.

### 9.2 Processing

For every five-digit postcode polygon:

```text
postcode polygon
      ↓
polylabel
      ↓
representative internal point
      ↓
latitude / longitude
```

Use:

**Mapbox polylabel**

Repository:

- https://github.com/mapbox/polylabel

`polylabel` is preferred over a simple centroid because its result is designed to find a visually useful point inside a polygon.

### 9.3 MultiPolygon behavior

If a postcode geometry is a `MultiPolygon`:

1. calculate polygon area for each component;
2. use the largest polygon as the primary visual component;
3. run `polylabel` on that polygon;
4. persist that result.

This prevents small detached fragments from pulling the marker into a visually poor location.

### 9.4 Generated postcode lookup

Create:

```text
src/data/generated/postcode-points.generated.json
```

Example:

```json
{
  "10115": {
    "postcode": "10115",
    "lat": 52.53,
    "lng": 13.38,
    "source": "yetzt/postleitzahlen",
    "sourceVersion": "2026.02",
    "method": "polylabel"
  }
}
```

Values above are illustrative only.

Production coordinates are generated from the source data.

---

## 10. Germany and Federal-State Geometry

The visual map must not derive federal-state boundaries from postcode polygons.

Use official administrative geometry from the German **Bundesamt für Kartographie und Geodäsie (BKG)**.

Recommended dataset:

**VG250 — Verwaltungsgebiete 1:250 000**

Reference:

- https://gdz.bkg.bund.de/index.php/default/digitale-geodaten/verwaltungsgebiete/verwaltungsgebiete-1-250-000-stand-01-01-vg250-01-01.html

Use only the layers required for the hero:

- Germany outer boundary;
- Bundesländer boundaries.

At build/data-update time, convert and simplify the required geometry into an optimized web asset.

Example:

```text
src/data/generated/germany-map.generated.json
```

The frontend must not load the original GIS package.

---

## 11. Frontend Geographic Stack

### 11.1 Required libraries

Use direct low-level geographic libraries:

- `d3-geo`
  - https://github.com/d3/d3-geo
- `topojson-client`
  - https://github.com/topojson/topojson-client
- `polylabel`
  - https://github.com/mapbox/polylabel

### 11.2 Do not use react-simple-maps in V1

The project uses React 19.2.0.

`react-simple-maps` 3.0.0 currently declares React peer dependency support only through React 18, and React 19 support remains an open compatibility issue.

Repository:

- https://github.com/zcreativelabs/react-simple-maps

Therefore V1 must not introduce `react-simple-maps` merely as a wrapper.

The required functionality is small:

```text
TopoJSON → GeoJSON
GeoJSON → d3 projection
d3 projection → SVG path
lng/lat → projected marker coordinate
```

Using `d3-geo` and `topojson-client` directly avoids unnecessary dependency coupling.

---

## 12. Projection

The map must use one fixed geographic projection.

Recommended baseline:

```text
d3.geoMercator()
```

with geometry fitted to a fixed internal SVG coordinate system.

Example internal viewBox:

```text
0 0 600 720
```

The exact dimensions may change during design implementation, but after launch they become part of the rendering contract.

The projection configuration must live in code:

```text
src/features/city-hero-map/mapProjection.ts
```

It must not be editable in Storyblok.

Example responsibility:

```ts
export function projectLocation(
  longitude: number,
  latitude: number
): [number, number]
```

Every geographic element must use the same projection.

---

## 13. Critical Transform Rule

The Germany geometry, state lines, marker, target ring, label and coat of arms must be inside the same SVG transformation hierarchy.

Correct:

```text
<svg>
  <g class="map-art-direction-transform">
    <Germany />
    <StateBorders />
    <Marker />
    <CityLabel />
  </g>
</svg>
```

Incorrect:

```text
Germany SVG transformed separately
Marker absolutely positioned on top
```

If the map is scaled, translated or tilted in Storyblok, all geographic elements must transform together.

This is a hard requirement.

---

## 14. Digital Map Art Direction

The map remains real vector geometry but receives a premium digital visual treatment.

Permitted visual layers:

- blue base fill;
- subtle federal-state lines;
- outer glow;
- internal light gradient;
- deterministic mesh/network pattern;
- subtle grid/noise texture;
- red location target;
- optional city label;
- optional coat of arms;
- soft edge fades.

The visual may appear pseudo-3D or tilted.

It must not become geographically distorted at the coordinate-calculation level.

Perspective is presentation only.

### 14.1 No random runtime generation

Decorative network lines must be:

- static;
- generated at build time; or
- deterministically seeded.

Reloading the same page must not generate a different hero.

---

## 15. Marker Design

Default marker:

```text
red target / pin
```

Optional metadata presentation:

```text
[coat of arms] Berlin
```

Editor controls:

- `show_city_label`
- `show_city_crest`
- `pin_scale`
- `pin_glow`

If no crest exists:

```text
show_city_crest = true
+
crest missing
=
render label without crest
```

The visual must never display a broken-image state.

---

## 16. City Coat-of-Arms Architecture

### 16.1 V1 model

Create:

```text
src/data/generated/city-assets.generated.json
```

Example:

```json
{
  "11000000": {
    "crest": {
      "available": true,
      "src": "/assets/city-crests/11000000.svg",
      "alt": "Wappen von Berlin"
    }
  }
}
```

The stable key is the AGS.

### 16.2 Important constraint

V1 does not require 100% crest coverage.

Rules:

- crest is optional;
- city label works without crest;
- missing crest never blocks page generation;
- no external crest request occurs in the browser;
- all displayed crest assets must already be approved and locally hosted or served through the site's approved asset pipeline.

### 16.3 Storyblok override

A city page may optionally provide:

```text
city_crest_override
```

If present, it wins over the generated crest index.

Priority:

```text
Storyblok city override
        ↓
generated city-assets index
        ↓
no crest
```

---

## 17. Storyblok Content Model

The visual block should be called:

```text
city_hero_map_visual
```

Storyblok supports reusable blocks and standard field types such as assets and booleans, so V1 does not require a custom Field Plugin.

References:

- https://www.storyblok.com/docs/api/management/components/possible-field-types
- https://www.storyblok.com/docs/libraries/js/react-sdk

---

## 18. Storyblok Fields — Visual Block

### 18.1 General

| Field | Type | Default |
|---|---|---|
| `visual_preset` | option | `default` |
| `enable_custom_settings` | boolean | false |
| `background_tone` | option | `light_blue` |
| `desktop_show_photo` | boolean | true |
| `desktop_show_map` | boolean | true |
| `mobile_show_photo` | boolean | false |
| `mobile_show_map` | boolean | true |

### 18.2 Photo

| Field | Type | Suggested range/default |
|---|---|---|
| `left_image` | asset | global default if empty |
| `image_position_x` | number | 50 |
| `image_position_y` | number | 50 |
| `image_scale` | number | 100 |
| `image_width` | number | 38 |
| `image_opacity` | number | 100 |
| `image_fade_start` | number | 55 |
| `image_fade_strength` | number | 100 |
| `image_fade_top` | number | 0 |
| `image_fade_bottom` | number | 0 |

Semantics:

```text
position x/y = percentage-like normalized control
scale = %
width = % of hero visual container
opacity = %
fade values = normalized 0–100
```

### 18.3 Map

| Field | Type | Suggested default |
|---|---|---|
| `map_position_x` | number | 75 |
| `map_position_y` | number | 45 |
| `map_scale` | number | 100 |
| `map_rotation` | number | -8 |
| `map_tilt_x` | number | 0 |
| `map_tilt_y` | number | 0 |
| `map_opacity` | number | 100 |
| `map_fade_left` | number | 35 |
| `map_fade_bottom` | number | 15 |
| `map_fade_strength` | number | 100 |
| `map_glow` | number | 60 |
| `map_blue_intensity` | number | 70 |
| `state_border_opacity` | number | 45 |
| `pin_scale` | number | 100 |
| `pin_glow` | number | 70 |
| `show_city_label` | boolean | true |
| `show_city_crest` | boolean | true |

### 18.4 Mobile overrides

At minimum:

| Field | Type |
|---|---|
| `mobile_image_position_x` | number |
| `mobile_image_position_y` | number |
| `mobile_image_scale` | number |
| `mobile_map_position_x` | number |
| `mobile_map_position_y` | number |
| `mobile_map_scale` | number |
| `mobile_map_rotation` | number |
| `mobile_map_opacity` | number |

Desktop values remain the fallback when mobile values are empty.

---

## 19. Storyblok Fields — City Page Geography

The city page itself should contain machine-managed geography fields.

Recommended:

| Field | Purpose |
|---|---|
| `city_name` | Display/business city name |
| `municipality_ags` | Stable municipality identifier |
| `primary_postcode` | Deterministic postcode |
| `map_latitude` | Precomputed marker latitude |
| `map_longitude` | Precomputed marker longitude |
| `geo_source_version` | Auditability |
| `geo_resolution_status` | `resolved`, `manual`, `error` |
| `manual_geo_override` | Enable explicit fallback |
| `manual_latitude` | Manual fallback |
| `manual_longitude` | Manual fallback |
| `city_crest_override` | Optional custom crest |

These fields should not normally be edited by content editors.

They are written by the city-page generation/migration tooling.

---

## 20. City Page Creation Flow

The supported creation flow is automated.

```text
Create city page
      ↓
resolve municipality
      ↓
find AGS in generated municipality index
      ↓
read official primary postcode
      ↓
find postcode in generated postcode point index
      ↓
write postcode + lat/lng into Storyblok story
      ↓
validate
      ↓
page ready for preview/publish
```

Pseudo flow:

```text
Berlin
 ↓
AGS
 ↓
primary postcode
 ↓
postcode-points.generated.json
 ↓
lat/lng
 ↓
Storyblok city story
```

No live geocoder is used.

---

## 21. Manual Exception Flow

If automatic resolution fails:

```text
city page
   ↓
municipality unresolved
OR
postcode missing from postcode dataset
   ↓
geo_resolution_status = error
   ↓
developer-visible build/import error
```

Example error:

```text
[CITY_HERO_GEO_ERROR]
Story: halteverbot-example
City: Example
AGS: unresolved
Postcode: unresolved
Reason: municipality_not_found
Action: resolve municipality or provide manual coordinates.
```

A developer can then set:

```text
manual_geo_override = true
manual_latitude = ...
manual_longitude = ...
```

The system must then use those coordinates and mark:

```text
geo_resolution_status = manual
```

### Hard rule

The system must never silently place a marker at:

- Germany center;
- Berlin;
- `0,0`;
- previous city;
- first postcode in the dataset.

---

## 22. Presets

Provide at least:

```text
default
photo_focus
map_focus
subtle
custom
```

### 22.1 Default

Balanced composition.

```text
photo ≈ left 35–40%
content calm zone ≈ center
map ≈ right 30–35%
```

### 22.2 Photo Focus

- larger photo;
- stronger photo opacity;
- slightly smaller map.

### 22.3 Map Focus

- smaller/faded photo;
- larger/brighter map.

### 22.4 Subtle

- reduced glow;
- lower map opacity;
- stronger fades;
- neutral premium look.

### 22.5 Custom

Uses all explicit Storyblok values.

Preset implementation belongs in code.

Storyblok stores only the selected preset and optional overrides.

---

## 23. Fade System

The center content zone must remain visually quiet.

Desired composition:

```text
PHOTO ███████▓▓▒░
                  CONTENT
                           ░▒▓████ MAP
```

The photograph should fade toward the center.

The map should fade toward the center and optionally toward the bottom.

Implementation may use:

- CSS masks;
- SVG masks;
- gradient overlays.

The implementation must include a browser-safe fallback so loss of mask support does not make the H1 unreadable.

---

## 24. Container Boundary Rule

Hard design requirement:

> Neither the left photo composition nor the right map composition may visually exceed the left/right horizontal boundaries of the order-form container on desktop.

The hero visual therefore uses the same logical maximum-width container as the form.

Example structure:

```text
Hero
 └── HeroInnerContainer
      ├── CityHeroVisual
      ├── HeroContent
      └── OrderForm
```

Do not independently position the photo against viewport edges.

Do not independently position the map against viewport edges.

---

## 25. Responsive Behavior

Storyblok must support separate desktop/mobile visibility.

### Desktop default

```text
photo: visible
map: visible
content: centered
```

### Mobile default

```text
photo: hidden
map: visible but reduced/subtle
content: primary
form: full width / existing mobile behavior
```

Editors may override visibility.

Tablet behavior should interpolate from desktop rules unless the final site design defines a dedicated tablet art direction.

---

## 26. Rendering Architecture

Recommended component structure:

```text
src/
  features/
    city-hero/
      CityHero.tsx
      CityHeroVisual.tsx
      HeroPhotoLayer.tsx
      HeroMapLayer.tsx
      CityLocationMarker.tsx
      CityLabel.tsx
      heroVisualPresets.ts
      heroVisual.types.ts

    city-hero-map/
      GermanyMap.tsx
      mapProjection.ts
      mapGeometry.ts
      mapStyles.ts

  data/
    generated/
      cities.generated.json
      postcode-points.generated.json
      germany-map.generated.json
      city-assets.generated.json

  scripts/
    geo/
      download-destatis.ts
      download-postcodes.ts
      download-bkg.ts
      generate-city-index.ts
      generate-postcode-points.ts
      generate-map-geometry.ts
      validate-geo-data.ts
      generate-geo-report.ts
```

---

## 27. React Rendering Contract

Input to `CityHeroVisual`:

```ts
type CityHeroVisualProps = {
  visual: CityHeroVisualBlok;
  city: {
    name: string;
    ags?: string;
    postcode: string;
    latitude: number;
    longitude: number;
    crestUrl?: string;
  };
};
```

The map component receives resolved coordinates.

It does not perform postcode lookup.

Correct:

```text
data pipeline / page generator
         ↓
resolved lat/lng
         ↓
React map
```

Incorrect:

```text
React component
  ↓
fetch postcode data
  ↓
search polygons
  ↓
calculate location
```

---

## 28. Precomputation vs Prerendering

Two concepts must not be confused.

### Required

Geographic computation is performed before runtime:

```text
postcode polygon → marker point
```

This is always precomputed.

### Rendering

The final website framework may later use:

- SSR;
- SSG;
- prerender;
- client rendering.

This PRD does not require a specific React meta-framework because only React 19.2.0 is currently confirmed.

Regardless of framework:

- no geographic network request may happen in the browser;
- marker coordinates are already resolved before the hero renders;
- marker does not animate;
- output is deterministic.

---

## 29. Storyblok Integration

Use the official React integration appropriate to the final website architecture.

Each Storyblok block maps to a React component.

The new visual block is consumed by `CityHero`, not rendered as an isolated page section.

Conceptually:

```tsx
<CityHero>
  <CityHeroVisual blok={story.content.hero_visual} />
  <ExistingHeroContent />
  <ExistingOrderForm />
</CityHero>
```

The actual integration must preserve Storyblok Visual Editor compatibility.

---

## 30. Global Default Photo + Per-City Override

Priority:

```text
city hero left_image
        ↓ if empty
global city hero default image
        ↓ if unavailable
safe CSS background
```

The global default must be configured centrally.

Editors should not be required to upload an image for every city.

---

## 31. Performance Requirements

Hard requirements:

- zero Mapbox requests;
- zero Google Maps requests;
- zero runtime geocoding requests;
- zero GitHub requests from browser;
- zero Destatis requests from browser;
- zero BKG requests from browser;
- no postcode GeoJSON shipped to the browser;
- no full municipality GIS dataset shipped to the browser.

Only optimized runtime assets are allowed:

```text
simplified Germany/state geometry
resolved city lat/lng
small visual assets
```

Target implementation behavior:

- hero image uses responsive Storyblok image transforms where applicable;
- map is compact SVG;
- nonessential SVG effects are minimized;
- geometry is simplified before shipping;
- decorative effects must not produce a material Largest Contentful Paint regression.

---

## 32. Accessibility

The map is primarily decorative geographic context.

Requirements:

- no keyboard interaction;
- no focusable decorative SVG nodes;
- no map control UI;
- no autoplay motion;
- no pulsing animation;
- `prefers-reduced-motion` must remain safe even if future effects are added;
- city name remains available as normal page content independently of the map;
- the map must not cause screen readers to enumerate paths or federal states;
- decorative photo should normally use empty alt behavior when the surrounding page already conveys the information.

If the label inside the map communicates unique information, expose one concise accessible text equivalent on the map container rather than exposing individual SVG children.

---

## 33. SEO Requirements

The following must remain HTML:

- H1;
- city name;
- price;
- benefits;
- Google rating information;
- form labels;
- CTA content.

Do not rasterize or bake text into the hero background.

The geographic visual must not become the only place where the city name is represented.

---

## 34. Data Update Pipeline

Run monthly.

Preferred:

```text
GitHub Actions
```

Flow:

```text
scheduled monthly workflow
      ↓
download latest approved sources
      ↓
generate new datasets
      ↓
run validation
      ↓
compare against previous generated data
      ↓
produce diff report
      ↓
open PR
      ↓
human review
      ↓
merge
```

Do not automatically deploy geographic-data changes directly to production.

---

## 35. Update Sources

### City / municipality mapping

Primary:

```text
Destatis GV-ISys
```

Use the latest appropriate monthly/quarterly dataset.

### Postcode polygons

Primary:

```text
yetzt/postleitzahlen
```

### Administrative map boundaries

Primary:

```text
BKG VG250
```

### City crest index

Separate curated asset pipeline.

No external runtime dependency.

---

## 36. Data Diff Report

Every automated update must create a report.

Example:

```text
Geo data update report

Destatis version:
2026-07-31

Postcode geometry version:
2026.02

BKG geometry version:
2025-01-01

Municipalities:
previous: ...
new:      ...

New municipalities: ...
Removed municipalities: ...
Changed primary postcodes: ...

Postcodes:
previous: ...
new: ...

Missing postcode point matches: 0
Invalid coordinate values: 0
Manual overrides affected: 0
```

Thresholds that should fail validation:

- invalid latitude/longitude;
- malformed five-digit postcode;
- duplicate AGS;
- unresolved required city page;
- postcode assigned to city but missing from postcode point lookup;
- generated map geometry empty;
- marker projection produces `null`/non-finite coordinates.

---

## 37. Licensing / Attribution Requirements

Licensing must be tracked in the repository.

Create:

```text
docs/GEO_DATA_SOURCES.md
```

It must record:

- dataset;
- source;
- version/date;
- license;
- attribution requirement;
- generation date;
- transformation applied.

Important sources:

### yetzt/postleitzahlen

Repository:

- https://github.com/yetzt/postleitzahlen

The dataset is based on OpenStreetMap postcode geometry and carries ODbL-related licensing requirements.

The project must preserve required attribution and review obligations for derived database use before production launch.

### Destatis GV-ISys

Source:

- https://www.destatis.de/DE/Themen/Laender-Regionen/Regionales/Gemeindeverzeichnis/_inhalt.html

Use the source according to the applicable Destatis/statistical-office reuse terms and retain a source notice.

### BKG VG250

Source:

- https://gdz.bkg.bund.de/index.php/default/digitale-geodaten/verwaltungsgebiete/verwaltungsgebiete-1-250-000-stand-01-01-vg250-01-01.html

Use according to the BKG dataset's current usage terms and required source notice.

Licensing review is a release requirement.

---

## 38. Error Handling

### Build/import errors

Errors must be explicit and machine-readable.

Recommended codes:

```text
CITY_NOT_FOUND
CITY_AMBIGUOUS
AGS_NOT_FOUND
PRIMARY_POSTCODE_MISSING
POSTCODE_GEOMETRY_MISSING
POSTCODE_POINT_MISSING
INVALID_COORDINATE
MAP_PROJECTION_FAILED
MANUAL_OVERRIDE_INVALID
CREST_ASSET_MISSING
```

### Severity

#### Blocking

- no resolved map coordinate;
- invalid manual coordinates;
- invalid Germany geometry.

#### Non-blocking

- missing crest;
- missing city label override;
- missing city-specific hero photo when global default exists.

---

## 39. Manual Override Rules

Manual override is the exception, not the default.

When enabled:

```text
manual_geo_override = true
```

required:

```text
manual_latitude
manual_longitude
```

Validation:

```text
latitude  -90 ... 90
longitude -180 ... 180
```

Additional product validation should ensure the point is plausibly within Germany.

Manual values should be visible in update reports so an automatic data refresh does not silently overwrite them.

---

## 40. Testing Strategy

### 40.1 Unit tests

Test:

- Destatis parser;
- AGS normalization;
- city matcher;
- postcode normalization;
- GeoJSON parser;
- MultiPolygon selection;
- polylabel conversion;
- coordinate serialization;
- projection;
- preset merging;
- manual override priority.

### 40.2 Golden location tests

Maintain fixed test cases for representative locations:

```text
Berlin
Hamburg
München
Köln
Frankfurt am Main
Dresden
Flensburg
Konstanz
Görlitz
Saarbrücken
```

Purpose:

- north;
- south;
- east;
- west;
- city states;
- border-adjacent cities.

Each test should ensure:

```text
marker is finite
marker lies inside SVG map bounds
marker remains within an accepted pixel delta after data updates
```

Do not require identical lat/lng after an approved source update, but large changes require review.

### 40.3 Visual regression tests

Capture at minimum:

```text
1440 px desktop
1024 px tablet
390 px mobile
```

Variants:

- default;
- photo focus;
- map focus;
- subtle;
- no crest;
- map hidden mobile;
- photo hidden mobile;
- very long city name.

### 40.4 Storyblok tests

Verify:

- asset override;
- preset selection;
- custom settings;
- mobile settings;
- label off;
- crest off;
- missing photo fallback;
- preview rendering.

---

## 41. Acceptance Criteria

### AC-01 — Automatic city postcode

Given a supported municipality page is created, when the city-page generator resolves the municipality, then a stable AGS and official primary postcode are written to the story.

### AC-02 — Deterministic location

Given a city page has a valid primary postcode, when the page is rendered repeatedly, then the marker is rendered at the same map coordinate.

### AC-03 — No live map requests

Opening a city page must produce no browser requests to:

- Google Maps;
- Mapbox;
- MapLibre tile services;
- GitHub;
- Destatis;
- BKG;
- OpenStreetMap geocoding services.

### AC-04 — Unknown postcode

Given a required postcode cannot be resolved, then the build/import process emits an explicit developer error and no guessed marker is shown.

### AC-05 — Manual fallback

Given manual lat/lng are valid and manual override is enabled, then the page renders using those coordinates.

### AC-06 — Photo editing

An editor can replace the hero photograph without developer work.

### AC-07 — Photo art direction

An editor can control:

- X;
- Y;
- zoom;
- width;
- opacity;
- right fade;
- top fade;
- bottom fade.

### AC-08 — Map art direction

An editor can control:

- X;
- Y;
- scale;
- rotation;
- tilt;
- opacity;
- fade;
- glow;
- blue intensity;
- marker size;
- marker glow.

### AC-09 — Geographic safety

Changing map art-direction values must never detach the marker from the map.

### AC-10 — City metadata

City name and coat of arms can be shown or hidden independently.

### AC-11 — Missing crest

A missing crest does not break layout and does not block publishing.

### AC-12 — Container alignment

At desktop breakpoints, photo and map visuals do not exceed the side boundaries defined by the order-form container.

### AC-13 — Center readability

The visual fade system leaves the central content zone sufficiently calm for H1, benefits and rating badge.

### AC-14 — Responsive controls

Desktop and mobile can independently show/hide photo and map.

### AC-15 — No motion

The production V1 marker and map contain no position animation or pulsing motion.

### AC-16 — Existing UI preservation

Navbar, H1, benefits, Google badge and order form retain their existing functional behavior.

### AC-17 — Semantic content

H1, price and benefits remain actual HTML text.

### AC-18 — Monthly review flow

A scheduled data update creates a reviewable diff rather than directly changing production data.

---

## 42. Migration Plan

### Phase 1 — Geographic foundation

1. Add geo source documentation.
2. Build Destatis parser.
3. Build municipality index.
4. Import `yetzt/postleitzahlen`.
5. Generate postcode representative points.
6. Import/simplify BKG Germany + state geometry.
7. Add validation report.
8. Add golden tests.

### Phase 2 — Hero visual

1. Build `GermanyMap`.
2. Build location marker.
3. Add state lines.
4. Add digital visual treatment.
5. Add label / crest support.
6. Build photo layer.
7. Build fade system.
8. Build presets.

### Phase 3 — Storyblok

1. Create `city_hero_map_visual` schema.
2. Wire global default visual.
3. Wire per-city overrides.
4. Add geography fields to city-page model.
5. Integrate Storyblok Visual Editor.

### Phase 4 — City migration

For each existing city page:

```text
existing city name
      ↓
resolve AGS
      ↓
resolve primary postcode
      ↓
resolve marker coordinates
      ↓
write Storyblok geography metadata
```

Generate exception report for unmatched pages.

Do not silently auto-correct ambiguous place names.

### Phase 5 — QA

1. visual regression;
2. geo regression;
3. Storyblok editor testing;
4. Core Web Vitals comparison;
5. licensing review;
6. production rollout.

---

## 43. Recommended Repository Scripts

Expected commands:

```text
npm run geo:update
npm run geo:generate
npm run geo:validate
npm run geo:report
npm run geo:test
```

Suggested orchestration:

```text
geo:update
  ├── download/update source snapshots
  ├── generate
  ├── validate
  └── report
```

CI must not modify generated data invisibly.

Generated changes should be committed through a PR.

---

## 44. Data Provenance

Every generated file should have metadata.

Example:

```json
{
  "_meta": {
    "generatedAt": "2026-08-07T00:00:00Z",
    "source": "yetzt/postleitzahlen",
    "sourceVersion": "2026.02",
    "generatorVersion": "1"
  },
  "data": {}
}
```

This makes debugging possible when a city marker is challenged months later.

---

## 45. Security and Reliability

Do not allow Storyblok content values to inject:

- arbitrary SVG markup;
- CSS;
- JavaScript;
- external map URLs.

All visual controls are numeric/enumerated values and must be clamped in code.

Example:

```text
map_opacity:
min 0
max 100
```

Do not trust CMS number fields without runtime normalization.

Asset URLs must pass through the site's existing trusted Storyblok asset handling.

---

## 46. Design-System Rule

The map is a background visual.

It must not compete with the primary conversion content.

Priority:

```text
1. H1 / price
2. order form
3. benefits / trust
4. geographic visual
```

The map may be visually premium, but it is not the CTA.

The left image and right map should visually converge toward the center rather than appear as two separate cards.

No visible card frame around either layer in the default design.

---

## 47. Definition of Done

The feature is done when:

- city pages automatically receive a deterministic primary postcode;
- postcode geometry resolves to a deterministic internal marker point;
- all required data is precomputed;
- the Germany map renders without a runtime mapping provider;
- federal-state boundaries are visible;
- marker is geographically correct;
- photo is replaceable in Storyblok;
- map/photo art direction is editable;
- presets exist;
- desktop/mobile settings exist;
- coat of arms and label can be toggled;
- missing crests degrade safely;
- unknown locations produce developer errors;
- manual coordinates work;
- existing hero content/form remain semantic and functional;
- no marker animation exists;
- geographic sources are versioned;
- monthly update PR workflow exists;
- visual regression tests pass;
- geo validation tests pass;
- licensing/attribution documentation is included.

---

## 48. Final Architecture

```text
                    SOURCE DATA
                         │
        ┌────────────────┼────────────────┐
        │                │                │
        ▼                ▼                ▼
  Destatis GV-ISys   yetzt/postleitzahlen    BKG VG250
  City → AGS → PLZ   PLZ polygons            Germany/states
        │                │                │
        │                ▼                │
        │            polylabel             │
        │                │                │
        ▼                ▼                ▼
 cities.generated   postcode-points   germany-map
      .json          .generated.json   .generated.json
        │                │                │
        └──────────────┬─┴────────────────┘
                       │
                       ▼
              CITY PAGE GENERATOR
                       │
                       ▼
                    STORYBLOK
             city + postcode + lat/lng
                       │
                       ▼
                  REACT 19.2
                       │
            ┌──────────┴──────────┐
            ▼                     ▼
      PHOTO BACKGROUND        SVG GERMANY MAP
      Storyblok asset         d3-geo projection
            │                     │
            │                  marker
            │                  label
            │                  crest
            │                     │
            └──────────┬──────────┘
                       ▼
              CITY HERO VISUAL
                       │
                       ▼
             EXISTING HTML/UI ABOVE
               H1 / benefits / rating
                    order form
```

---

## 49. Technical Decision Record

### ADR-01

**Decision:** Use `yetzt/postleitzahlen` as the postcode geometry Source of Truth.

**Rejected:** `plz_geocoord`.

**Reason:** the postcode geometry already contains sufficient spatial information to generate deterministic representative points.

### ADR-02

**Decision:** Use `polylabel` for postcode marker points.

**Rejected:** naive polygon centroid.

**Reason:** visual marker placement should be robust for irregular polygons.

### ADR-03

**Decision:** Use Destatis GV-ISys for automatic municipality → primary postcode.

**Reason:** it supplies an official, deterministic postcode for the municipality's administrative seat and stable municipality identifiers.

### ADR-04

**Decision:** Use BKG VG250 for Germany/federal-state boundaries.

**Reason:** postcode polygons and administrative boundaries are separate concerns.

### ADR-05

**Decision:** Use `d3-geo` + `topojson-client` directly.

**Rejected for V1:** `react-simple-maps`.

**Reason:** React 19.2.0 compatibility must not depend on a wrapper that currently declares peer support only through React 18.

### ADR-06

**Decision:** Geographic preprocessing happens offline/build-time.

**Rejected:** browser-side GeoJSON analysis.

### ADR-07

**Decision:** Storyblok controls presentation only.

**Rejected:** editor-controlled geographic projection.

### ADR-08

**Decision:** The hero visual remains layered UI, not a rasterized hero image.

**Reason:** SEO, responsive layout, accessibility, pricing/content updates and geographic determinism.

---

## 50. Primary Technical Sources

### Postcode geometry

GitHub:  
https://github.com/yetzt/postleitzahlen

### Polygon label point

GitHub:  
https://github.com/mapbox/polylabel

### Geographic projection

GitHub:  
https://github.com/d3/d3-geo

### TopoJSON conversion

GitHub:  
https://github.com/topojson/topojson-client

### Municipality / official primary postcode

Destatis:  
https://www.destatis.de/DE/Themen/Laender-Regionen/Regionales/Gemeindeverzeichnis/_inhalt.html

### Germany / Bundesland boundaries

BKG:  
https://gdz.bkg.bund.de/index.php/default/digitale-geodaten/verwaltungsgebiete/verwaltungsgebiete-1-250-000-stand-01-01-vg250-01-01.html

### Storyblok component fields

Storyblok:  
https://www.storyblok.com/docs/api/management/components/possible-field-types

### Storyblok React integration

Storyblok:  
https://www.storyblok.com/docs/libraries/js/react-sdk

### react-simple-maps compatibility reference

GitHub:  
https://github.com/zcreativelabs/react-simple-maps/issues/388

---

## 51. Implementation Constraint Summary

A developer implementing this PRD must preserve these invariants:

```text
NO live geocoding
NO interactive map
NO animated marker
NO geographic guessing
NO external runtime geo request
NO editor-controlled projection
NO text baked into background artwork

YES deterministic postcode
YES deterministic lat/lng
YES fixed projection
YES shared map+marker transform
YES manual geo fallback
YES Storyblok art-direction controls
YES global defaults
YES mobile overrides
YES source/version tracking
YES reviewable monthly data updates
```
