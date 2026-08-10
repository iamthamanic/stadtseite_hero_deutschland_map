# AGENTS.md — City Hero Map (Halteverbot123)

Dieses Dokument ist die **verbindliche Projektkarte** für Menschen und KI-Agenten.
Lies es zuerst, bevor du Code änderst.

## Was ist dieses Projekt?

Wiederverwendbarer, deterministischer City-Hero für halteverbot123.de-Stadtseiten: Foto-Layer links, ruhige Content-Zone in der Mitte, SVG-Deutschlandkarte mit Marker rechts — gesteuert über Storyblok (Art Direction), Geografie vorab berechnet (kein Runtime-Map-API).

**PRD:** [docs/PRD.md](docs/PRD.md) · Alias: [docs/PRD_CITY_HERO_MAP.md](docs/PRD_CITY_HERO_MAP.md)

### Was dieses Repo **ist**

- Feature-/Komponenten-Repo für `CityHeroVisual` + Geo-Datenpipeline
- Precomputed municipality (AGS → primary PLZ) und PLZ → Marker-Koordinaten
- Storyblok-Block `city_hero_map_visual` (Präsentation, nicht Geografie)

### Was dieses Repo **nicht** ist

- Kein interaktives Kartensystem (kein Zoom/Pan/Controls)
- Kein Runtime-Geocoding / keine Mapbox-/Google-Maps-Requests im Browser
- Keine vollständige CMS-/Shop-Plattform (bestehende Hero-UI bleibt im Host-Projekt)

---

## Tech Stack (verbindlich)

| Bereich | Technologie | Notiz |
|---------|-------------|-------|
| Frontend | React 19.2.0 (+ Next.js App Router vorgesehen) | Meta-Framework laut PRD noch nicht fest; Team-Default: Next.js |
| CMS | Storyblok | Block `city_hero_map_visual`; Visual Editor kompatibel halten |
| Geo libs | `d3-geo`, `topojson-client`, `polylabel` | Build-time / offline; kein `react-simple-maps` in V1 |
| Styling | Tailwind CSS + DaisyUI | Bestehende Site-Patterns respektieren |
| Tests | Unit (Vitest/Jest) + visuelle Regression (Playwright via @verify-ui) | Golden-Location-Tests laut PRD |
| Deployment | Vercel (Host-Site) | Geo-Updates nur via Review-PR |

**Nicht verwenden:** `react-simple-maps` (V1), Mapbox/Google Maps runtime, live Geocoding, Storyblok Custom Field Plugin (V1), Marker-Animation.

---

## Architektur

```
./
├── src/
│   ├── features/
│   │   ├── city-hero/          # CityHeroVisual, Photo/Map layers, presets
│   │   └── city-hero-map/      # GermanyMap, projection, geometry, styles
│   ├── data/generated/         # cities, postcode-points, germany-map, city-assets
│   └── scripts/geo/            # download + generate + validate pipeline
├── docs/                       # PRD, styleguide, GEO_DATA_SOURCES (TBD)
├── .qa/                        # design, acceptance, project.yaml
└── components/                 # UI-Komponenten (Root, Team-Konvention)
```

### Schichtenregeln

1. Geografie (AGS/PLZ/lat-lng) wird **nur** in der Data-Pipeline / Page-Generator geschrieben — React rendert bereits aufgelöste Koordinaten.
2. Storyblok steuert **nur** Art Direction (Foto, Map-Scale/Tilt/Fades/Glow, Label/Crest Visibility) — **nicht** die Projektion.
3. Marker, Label, Crest und Ländergrenzen leben in **einer** SVG-Transform-Hierarchie (`map-art-direction-transform`).
4. Kein stilles Fallback auf Deutschland-Mitte / Berlin / `0,0` — Fehler explizit (`CITY_HERO_GEO_ERROR` / Status `error` | Manual Override).

---

## Sprache & Naming

| Bereich | Sprache |
|---------|---------|
| UI (Labels, Fehler) | Deutsch |
| Code, Commits | Englisch |

---

## Validation

- **Checks:** `npm run checks`
- **Dev:** `npm run dev` → http://localhost:3000
- **Geo:** `npm run geo:validate` / `npm run geo:test` (nach Pipeline-Setup)
- **E2E:** `npm run test:e2e` (Playwright via @verify-ui when ready)

Run checks before push. Do not bypass hooks.

---

## UI / Design

- Styleguide: [docs/UI_STYLEGUIDE.md](docs/UI_STYLEGUIDE.md)
- Hero: ein Composition (Foto + Map), keine Cards um Photo/Map
- Priorität: H1/Preis → Formular → Benefits/Trust → geografische Visual
- Required states: loading, empty, error, disabled where applicable
- Design-Skills (später, nicht in Setup): `@frontend-design`, `@design-taste-frontend`; Audit: `@web-design-guidelines`, `@verify-ui`

---

## Security Checklist (Secure by Default)

Diese Checkliste ist **techstack-agnostisch** und für alle Agents verbindlich. Vollständige Quelle mit Severity-Mapping und RG-Probes: `~/.claude/skills/security-review/references/secure-by-default-checklist.md` (Inhalte eingebettet, keine externen Links).

Jede Feature-Implementierung muss die zutreffenden Sektionen abhaken. `@implement` dokumentiert die Coverage in der Acceptance-Datei, `@audit-changes`/`@ecc-check` führen diff-scoped Probes aus, `@review-ticket` prüft die Coverage im Verdict.

### Frontend Security

| # | Maßnahme | Fail if |
|---|----------|---------|
| F-01 | HTTPS überall | App läuft ohne TLS oder mixed content |
| F-02 | Input-Validierung & Sanitization | Unvalidierter User-Input erreicht Render-/State-Schicht |
| F-03 | Keine sensiblen Daten im Browser | `localStorage.setItem('token'\|'secret'\|'password', …)` im Diff |
| F-04 | CSRF-Schutz | State-changing Request ohne CSRF-Token oder SameSite-Cookie |
| F-05 | API-Keys nie im Frontend | Secrets in Client-Bundle, `NEXT_PUBLIC_*` für Secrets |

### Backend Security

| # | Maßnahme | Fail if |
|---|----------|---------|
| B-01 | Authentication Fundamentals | Eigenbau-Auth, Plaintext- oder schwache/unsalted Hashes |
| B-02 | Authorization Checks | Sensitive Operation ohne Rollen-/Owner-Check |
| B-03 | API-Endpoint-Schutz | Unauthentifizierter Endpoint auf geschützter Ressource |
| B-04 | SQL-Injection-Prävention | String-Konkatenation in SQL-Statement mit User-Input |
| B-05 | Basis Security Headers | Headers fehlen oder `unsafe-inline`/`unsafe-eval` ohne Removal-Plan |
| B-06 | DDoS-Schutz | Rate-Limiting deaktiviert, kein Edge-Protection-Layer |
| B-07 | Least-privilege assignment | Bundles/Rollen nur Whitelist; Actor kann mehr vergeben als er hält |
| B-08 | Deny-by-default AuthZ map | Non-GET hinter `*.view`; unbekannter Pfad → Default-Read statt deny |
| B-09 | Trust-boundary identity | User-ID/Rollen aus Client-Headern |

### Practical Security Habits

| # | Maßnahme | Fail if |
|---|----------|---------|
| P-01 | Dependencies aktuell | `npm audit --audit-level=high` zeigt offene High/Critical |
| P-02 | Korrekte Fehlerbehandlung | Error-Response enthält Stack-Trace, interne Pfade oder Secrets |
| P-03 | Secure Cookies | Session-Cookie ohne HttpOnly oder ohne Secure in Prod |
| P-04 | File-Upload-Sicherheit | Upload ohne Type/Size-Validierung, Pfad-Traversal möglich |
| P-05 | Rate Limiting | Auth-Endpoint ohne Rate-Limit oder Limit deaktiviert |

Critical-Verstöße (F-03, B-01, B-04, B-07, B-08, B-09, P-04) blocken PR/READY. Important-Verstöße blocken ACCEPT/READY bis fix.

**Hero-spezifisch (PRD §45):** Storyblok-Werte clampen (Numerics/Enums); kein injizierbares SVG/CSS/JS; Asset-URLs nur über trusted Storyblok-Asset-Handling.

---

## QA Pipeline

```
@pingpong-solution  →  @implement  →  @verify-ui
```

- Design artifacts: `.qa/design/`
- Acceptance: `.qa/acceptance/` (auto-generated by @implement)
- Project config: `.qa/project.yaml`
- Living docs: `@memory-live-doc` (see below; also via `@ecc-check` / `@commit-push-safe`)

---

## Living documentation

After material changes, run `@memory-live-doc` (or rely on `@implement` / `@ecc-check` / `@commit-push-safe` / `@project-setup` integration).

- Do not invent features in docs without evidence.
- Storage: `.project-memory/` (bilingual DE+EN JSON; human docs under `docs/` + `docs/en/`).
- Interactive viewer: `docs/memory-live-doc/viewer/` (GitHub Pages).
- First setup: `@project-setup` Step 9 or `@memory-live-doc bootstrap`.

---

## README

Keep README in sync when adding features, scripts, or env vars.
