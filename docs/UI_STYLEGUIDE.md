# UI Styleguide — City Hero Map (Halteverbot123)

<!-- Style tree: tokens → components → patterns. Scaffolded by /project-setup -->

Reference for humans and agents. `@verify-ui` uses this for visual/UX sanity checks.

UI copy language: **Deutsch**. Stack notes: Tailwind + DaisyUI (team); hero layers use CSS/SVG masks for fades.

## Principles

- One composition: Foto links + ruhige Content-Zone + Map rechts — **keine Cards** um Photo/Map
- Map is background visual; conversion content wins (H1 / Preis / Formular)
- Photo and map converge toward center via fades; never compete as separate widgets
- Shared SVG transform for Germany geometry + marker + label + crest
- Consistent spacing and typography with host city-page patterns
- Every interactive UI (host form/nav): default, hover, focus, disabled, loading, error

## Design tokens

Define in CSS/Tailwind config — no hardcoded magic numbers in components without token.

| Token | Value | Usage |
|-------|-------|-------|
| `--color-primary` | (host brand) | Primary actions / CTA |
| `--color-map-blue` | `#194088` | Map base fill (alias of `--hero-blue-field-rgb`) |
| `--color-marker` | `#e53935` | Location pin |
| `--color-surface` | light calm zone | Content readability behind H1 |
| `--map-glow` | Storyblok-driven | Outer glow intensity |
| `--space-4` | | Default gap |

### Hero blue palette

Calibrated against the reference artwork by pixel sampling (`npm run qa:hero-colors`).
Stored as RGB triplets so every layer modulates alpha instead of inventing a new blue.
Read them through `heroBlue(tone, alpha)` in `src/features/city-hero/heroPalette.ts`.

| Token | Value | Usage |
|-------|-------|-------|
| `--hero-blue-abyss-rgb` | `#1a284b` | Darkest background floor — never fade to black |
| `--hero-blue-deep-rgb` | `#183e91` | Far-right navy field, photo wash target |
| `--hero-blue-field-rgb` | `#194088` | Map interior base fill |
| `--hero-blue-bright-rgb` | `#2c67d7` | Grid glow, atmospheric bloom |
| `--hero-blue-neon-rgb` | `#98d2f0` | Borders, mesh, radar highlights |
| `--hero-blue-mist-rgb` | `#becee2` | Soft-light midtone lift and H1 readability veil |

SVG presentation attributes do not resolve `var()` — apply palette colors through a
`style` prop (`style={{ stroke: … }}`), never as `stroke="…"`.

## Typography

| Role | Font | Size | Weight |
|------|------|------|--------|
| Heading (H1) | Host site font | Hero | Bold |
| Body / benefits | Host | | Regular |
| Map city label | Host / map layer | Small | Medium |

Do not bake H1/price/benefits into raster art — remain semantic HTML.

## Components

| Component | Location | Notes |
|-----------|----------|-------|
| CityHero | `src/features/city-hero/` | Composes visual + existing content + form |
| CityHeroVisual | `src/features/city-hero/` | Photo + map layers only |
| HeroPhotoLayer | `src/features/city-hero/` | Crop, scale, fades |
| HeroMapLayer / GermanyMap | `src/features/city-hero-map/` | d3-geo SVG, shared transform |
| CityLocationMarker | `src/features/city-hero/` | Static target; no animation |
| Order form / Nav / Badge | Host site | Unchanged; z-index above visual |

## Layout

- Max content width: same logical container as order form (PRD §24)
- Breakpoints: mobile 390px, tablet 1024px, desktop 1440px (PRD visual regression)
- Desktop default: photo + map visible; Mobile default: photo hidden, map subtle

## Presets

| Preset | Intent |
|--------|--------|
| `default` | Balanced photo ~35–40% / map ~30–35% |
| `photo_focus` | Larger photo, smaller map |
| `map_focus` | Brighter/larger map |
| `subtle` | Reduced glow, stronger fades |
| `custom` | Explicit Storyblok values |

## States (required)

| State | Pattern |
|-------|---------|
| Loading | Host page patterns; map geometry already resolved |
| Empty / missing photo | Global default image → safe CSS background |
| Error (geo) | Developer-visible build/import error; no guessed marker |
| Missing crest | Label without crest; never broken image |
| Disabled | Host form controls |

## Accessibility

- Map decorative: no keyboard interaction, no focusable SVG paths
- No autoplay / pulsing motion; respect `prefers-reduced-motion`
- City name remains in page HTML independently of map label
- Decorative photo: empty alt when surrounding content conveys meaning
- Focus visible on all interactive host elements

## Do / Don't

**Do**

- Clamp Storyblok numeric fields in code
- Keep marker inside the same transform group as the map
- Reuse host tokens and form patterns

**Don't**

- Interactive map, zoom, pan, live geocoding
- Detached absolute-positioned marker over a separately transformed SVG
- Cards / frames around photo or map in default design
- Purple-glow AI-default aesthetics; follow host brand

## Design quality refs (pipeline — do not run in setup)

- Create: `@frontend-design`, `@design-taste-frontend`
- Mobile screens (images only): `@imagegen-frontend-mobile`
- Audit: `@web-design-guidelines`; proof: `@verify-ui`
