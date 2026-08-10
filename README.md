# City Hero Map (Halteverbot123)

Deterministischer Stadtseiten-Hero: Foto + SVG-Deutschlandkarte mit Marker — Storyblok steuert die Optik, Geografie ist vorberechnet.

See [docs/PRD.md](docs/PRD.md) for full product scope.  
**Host-Übergabe:** [docs/HOST_INTEGRATION.md](docs/HOST_INTEGRATION.md) (Checkliste für Integration in hv123-website-bp7).

## Prerequisites

- Node.js 20+
- npm

## Setup

```bash
npm install
npm run geo:generate   # first time / after seed changes
```

## Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) or the Berlin demo: [http://localhost:3000/demo/halteverbot-berlin](http://localhost:3000/demo/halteverbot-berlin)

- Full host chrome (nav + form): `/demo/halteverbot-berlin`
- Storyblok visual only: `/demo/halteverbot-berlin?chrome=0`

### Load performance (demo)

- Hero photo: `/demo-hero-photo.jpg` (~139 KB; webp optional)
- PLZ index: lazy `/data/plz-demo-lookup.generated.json` (not in JS bundle); idle-preloaded
- Map geometry: async `/data/germany-map.generated.json` + `<link rel="preload">`
- Long-cache headers for `/data/*`, `/assets/*`, hero webp

## Checks

```bash
npm run checks
```

### Hero color calibration

The hero's blue palette is defined once in `src/app/globals.css` and calibrated against
the reference artwork. With the dev server running, verify it by measurement:

```bash
npm run qa:hero-colors                                   # samples localhost:3000
npm run qa:hero-colors -- --write .qa/runs/hero.png      # keep the screenshot
```

Exits non-zero when a channel drifts more than 20 from the reference. Add new blues as
palette tokens rather than literals — see `docs/UI_STYLEGUIDE.md` → Hero blue palette.

## Geo pipeline

```bash
npm run geo:update      # download → generate → validate → report
npm run geo:generate    # Destatis Gemeinden → cities.generated.json (~10k)
npm run geo:validate
npm run geo:report      # includes primary-PLZ match / remap counts
npm run geo:match       # name match vs GERMAN_CITIES + localities
npm run geo:sync-host   # copy cities + postcode-points into host module
npm run geo:test
npm run geo:localities          # PLZ → Ortsname
npm run geo:demo-lookup         # compact PLZ index for instant demo pin moves
npm run geo:crests:enrich       # AGS + crest index from Wikidata cache / local files
npm run geo:crests:sync:missing # resume Commons downloads (rate-limited)
```

Destatis XLSX is downloaded into `scripts/geo/.cache/` (gitignored). Without it, `geo:generate` falls back to the 10-city seed.

## Project structure

```
├── src/features/city-hero/       # CityHeroVisual + photo layer
├── src/features/city-hero-map/   # GermanyMap + projection
├── src/lib/geo/                  # resolve / clamp / polygon math
├── src/data/generated/           # committed generated JSON
├── scripts/geo/                  # offline data pipeline
├── components/                   # demo host UI
├── docs/                         # PRD, styleguide, Storyblok schema
└── .qa/                          # acceptance + verify config
```

## Agent workflow

1. `@pingpong-solution` → `@implement` → `@verify-ui`
2. See [AGENTS.md](AGENTS.md)

## License

Proprietary — halteverbot123. Geo licenses: [docs/GEO_DATA_SOURCES.md](docs/GEO_DATA_SOURCES.md).
