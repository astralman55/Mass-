# MAAS · San Diego Microgrid Target Map

Interactive map for finding Microgrid-as-a-Service target neighborhoods in San Diego County.
See [`PLAN.md`](./PLAN.md) for the build plan and [`ECONOMICS.md`](./ECONOMICS.md) for unit economics.

## Status: Phase 2

Layers (all toggle + opacity in the sidebar; click anywhere to inspect):

| Layer | Data | Source |
| --- | --- | --- |
| HFTD Tier 3 / Tier 2 | **Real** | CPUC Fire-Threat Map v3 (ArcGIS), clipped to SDG&E territory; Tier 3 wins where they overlap |
| SDG&E Service Territory | **Real** (approximate) | California Energy Commission, Electric Load Serving Entities |
| ZIP Codes / Communities | **Real** | SanGIS ZIP code areas, with per-ZIP Tier 3/2 share, PSPS events and High-Pain share |
| PSPS Shutoff Areas | **Real** | CPUC consolidated PSPS event map: SDG&E de-energized areas since Oct 2021 (6 events) |
| High-Pain Zones | **Derived** | HFTD Tier 3 ∩ PSPS de-energized areas. Proxy until circuit data is available |
| Distribution Circuits | **SAMPLE** | 14 made-up lines (`SAMPLE-1xx`) so the circuit styling, "Show only unburied high-fire circuits" filter and 500 m High-Pain buffers can be tested |

Limits of the public data:
- **Circuits are not public.** SDG&E's circuit geometry and overhead/underground status sit in its Microgrid Portal
  (access by request, intended for local governments) and in the confidential/non-confidential WMP Quarterly Data
  Report geodatabases filed with Energy Safety (non-confidential copy by request from SDG&E).
- **PSPS history starts Oct 2021.** The 2019–2020 shutoffs are only in PDF post-event reports. Dates are day-level, so
  durations are "event-days", not hours.

## Run

```bash
npm install        # postinstall copies the MapLibre worker into public/maplibre/
npm run dev        # http://localhost:3000

npm run data:fetch # re-download the public layers into data-raw/ (needs access to *.arcgis.com)
npm run data:build # rebuild public/data/real/* and public/data/sample/* from data-raw/
```

## Layout

| Path | What |
| --- | --- |
| `src/components/MapView.tsx` | Map, sources/layers, popup, community labels |
| `src/components/LayerSidebar.tsx` | Collapsible layer panel (toggles, opacity, circuit filter + legend) |
| `src/components/InspectPopup.tsx` | Click popup for points and circuits |
| `src/lib/layers.ts` | Layer config (colors, sources, defaults), data URLs, focus communities |
| `src/lib/inspect.ts` | Point-in-polygon lookup |
| `scripts/fetch-real-data.mjs` | Downloads the public ArcGIS layers into `data-raw/` |
| `scripts/build-real-data.mjs` | Clips, joins and derives the map layers (ZIP stats, High-Pain Zones) |
| `scripts/generate-sample-circuits.mjs` | Sample circuits + 500 m buffers |

To use real circuits, replace `public/data/sample/circuits.geojson` with LineStrings carrying
`id`, `status` (`overhead` / `scheduled` / `underground`), `fireTier` (2, 3 or null), `pspsEvents`, `community`,
and set `sample: false`.

