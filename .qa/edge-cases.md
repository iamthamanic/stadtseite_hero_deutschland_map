# City Hero Map — project-specific edge cases for verify-ui

Extends the universal matrix in the verify-ui skill.
Add rows as features ship.

## Global

| ID | Case | Fail if |
|----|------|---------|
| G-01 | App loads | Blank screen, uncaught console errors |
| G-02 | Locale | UI language does not match AGENTS.md (de) |

## Security (Secure-by-Default Seeds)

Seed-Edge-Cases aus der Secure-by-Default-Checkliste (siehe AGENTS.md §Security). Pro Feature ergänzen, sobald zutreffend.

| ID | Case | Fail if |
|----|------|---------|
| S-01 | Secret im Client | `localStorage`/Client-Bundle enthält Token/Secret/Password |
| S-02 | XSS über User-Input | Unvalidierter User-Input wird gerendert (dangerouslySetInnerHTML o.ä.) |
| S-03 | IDOR / fehlende Authz | Sensitive Ressource ohne Owner-/Rollen-Check erreichbar |
| S-04 | SQL-Injection | Raw-SQL mit User-Input via String-Konkatenation |
| S-05 | Insecure Cookie | Session-Cookie ohne HttpOnly+Secure+SameSite in Prod |
| S-06 | Upload ohne Validierung | File-Upload akzeptiert beliebigen Typ/Größe |
| S-07 | Auth-Endpoint ohne Rate-Limit | Login/Register ohne Rate-Limiting |
| S-08 | Secrets in Logs | `console.log`/Error enthält Password/Token/API-Key |

## City Hero Visual

| ID | Case | Fail if |
|----|------|---------|
| H-01 | Deterministic marker | Same city/postcode renders different marker across reloads |
| H-02 | No live geo requests | Browser network shows Mapbox/Google/GitHub/Destatis/BKG/OSM geocode |
| H-03 | Shared SVG transform | Marker detaches when map scale/rotation/tilt changes |
| H-04 | Unresolved city | Marker guessed (Germany center / Berlin / 0,0) without error status |
| H-05 | Manual override | Valid manual lat/lng ignored when `manual_geo_override` is true |
| H-06 | Missing crest | Broken image or layout break when crest unavailable |
| H-07 | Center readability | H1/benefits unreadable due to photo/map overlapping calm zone |
| H-08 | Container bounds | Photo or map exceeds order-form horizontal bounds on desktop |
| H-09 | Storyblok clamp | Out-of-range CMS numbers applied without min/max normalization |
| H-10 | No motion | Marker or map animates/pulses in production V1 |

## <!-- Feature area: Storyblok / migration -->

| ID | Case | Fail if |
|----|------|---------|
| | | |
