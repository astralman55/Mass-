# San Diego Microgrid Target Map — AI Coding Agent Build Plan

## Project Overview
Build an interactive geospatial web application that overlays California wildfire risk zones, SDG&E distribution circuits, undergrounding status, and residential property data to identify high-priority neighborhoods for **Microgrid-as-a-Service** in San Diego County.

### Target Tech Stack (Agent-Friendly)
- **Framework:** Next.js (App Router) + TypeScript + Tailwind CSS
- **Mapping Engine:** MapLibre GL JS (open-source, zero API billing surprises) or Mapbox GL JS
- **Geospatial Processing:** Turf.js (for spatial intersections, buffering, and polygon filtering)
- **Data Storage / Backend:** Supabase (PostGIS enabled) or static GeoJSON files for MVP
- **UI Components:** Shadcn/UI + Lucide Icons

---

## Phase 1: Map Scaffold & Base Layers (MVP)
**Goal:** Get a working interactive map centered on San Diego County with toggleable wildfire and utility boundary layers.

### Tasks for AI Agent
1. Initialize a Next.js + TypeScript + Tailwind project and install `maplibre-gl`, `react-map-gl`, and `@turf/turf`.
2. Create a full-screen map component centered on San Diego County (`lat: 32.88, lng: -116.85, zoom: 9.5`) using a dark-mode vector basemap (e.g., Carto Dark Matter) so high-contrast data layers pop.
3. Build a floating **Layer Control Sidebar** with toggle switches and opacity sliders for:
   - **CPUC High Fire-Threat Districts (HFTD):** Tier 2 (Elevated - Yellow/Orange) and Tier 3 (Extreme - Red).
   - **SDG&E Service Territory Boundary.**
   - **Zip Code / Community Boundaries** (e.g., Ramona, Alpine, Julian, Jamul, Valley Center, Descanso, Campo).
4. Add a basic click-to-inspect popup showing the coordinates, community name, and Fire Threat Tier for any clicked point.

### Public Data Sources to Ingest
- **CPUC HFTD GeoJSON/Shapefile:** California Public Utilities Commission Fire-Threat Map GIS data.
- **SanGIS (San Diego Geographic Information Source):** County municipal boundaries, zip codes, and unincorporated community polygons.

---

## Phase 2: Overhead vs. Underground & PSPS Circuit Overlay
**Goal:** Isolate streets and feeders that still have **overhead lines** and suffer from **Public Safety Power Shutoffs (PSPS)**.

### Tasks for AI Agent
1. Ingest SDG&E circuit/feeder maps and undergrounding project GIS layers (or digitize/import public CPUC/SDG&E Wildfire Mitigation Plan [WMP] spatial data).
2. Style distribution lines visually:
   - **Solid Bright Red/Orange Lines:** Overhead lines in Tier 2/3 HFTD (Primary Targets).
   - **Dashed Cyan Lines:** Scheduled for SDG&E undergrounding (Near-term competition).
   - **Muted Gray Lines:** Already undergrounded (Secondary "Bill Savings Only" targets).
3. Use `@turf/turf` (`booleanIntersects` / `buffer`) to create a **"High-Pain Zone" filter**: highlight residential areas within 500 meters of overhead Tier 3 circuits with historical PSPS shutoff events.
4. Add a filter toggle in the sidebar: `"Show Only Unburied High-Fire Circuits"`.

### Public Data Sources to Ingest
- **SDG&E Wildfire Mitigation Plan (WMP) GIS Data:** Filed annually with the California Office of Energy Infrastructure Safety (Energy Safety) — contains circuit hardening and undergrounding status.
- **CPUC PSPS Historical Event Data:** Circuit-level shutoff frequency and duration logs.

---

## Phase 3: Parcel Scoring & Lead Prioritization Engine
**Goal:** Turn raw map layers into a ranked list of target neighborhoods and exportable parcel leads.

### Tasks for AI Agent
1. Integrate **SanGIS Parcel Boundaries** (filtered to Single-Family Residential / Rural Residential zoning) and **CA Low-Income / Disadvantaged Community (DAC)** shapefiles (crucial for qualifying for California SGIP Equity Resiliency & Microgrid Incentive Program grants).
2. Build a **Target Score Algorithm (0–100)** calculated per Census Block Group or neighborhood cluster:
   - `+35 pts`: Located in CPUC Tier 3 Extreme Fire Zone (`+20 pts` for Tier 2).
   - `+30 pts`: Served by overhead distribution lines not yet scheduled for undergrounding.
   - `+20 pts`: High historical PSPS shutoff hours (>24 hrs/year average).
   - `+15 pts`: High average home square footage / lot size (proxy for high A/C, well pump, and EV electricity usage).
3. Color-code neighborhood polygons on the map as a **Heatmap / Choropleth** based on their Target Score.
4. Build a **Neighborhood Scorecard Drawer** that opens when clicking a zone, displaying:
   - Target Score (0–100)
   - Estimated Residential Parcel Count
   - Average Estimated Monthly SDG&E Bill
   - Eligibility for SGIP / State Microgrid Grants (`Yes / No`)

---

## Phase 4: Unit Economics Simulator & Lead Export
**Goal:** Allow you to test Microgrid-as-a-Service pricing right on the map and export street-level outreach lists.

### Tasks for AI Agent
1. Add an interactive **"Microgrid Deal Modeler"** tab inside the Neighborhood Scorecard Drawer:
   - Inputs: System size (e.g., `10 kW Solar + 20 kWh Battery`), local average usage (`kWh/mo`), and your monthly service fee.
   - Outputs: Homeowner monthly savings vs. SDG&E, payback period, and total avoided SDG&E undergrounding liability.
2. Add a **"Polygon Lasso / Draw Tool"** (`@mapbox/mapbox-gl-draw`) allowing you to draw a custom shape around a specific canyon or HOA.
3. Add a **"Export Target Addresses (CSV)"** button that exports the parcels inside your selected zone (Parcel ID, Street Address, Zip Code, Fire Tier, Circuit ID, Target Score) for direct mail or door-knocking campaigns.

> Phase 4 Deal Modeler defaults come from `ECONOMICS.md` (9.6 kW solar + 30 kWh LFP, $44k gross CapEx, $365/mo fee, $520/mo avg SDG&E bill, 3%/yr escalator, $550/yr VPP, $850/yr O&M).

---

## Starter Prompt to Paste Into Your AI Coding Agent
> "Read `PLAN.md` in the root directory. Let's execute **Phase 1** step-by-step. Set up the Next.js TypeScript project with Tailwind CSS and MapLibre GL JS, create a dark-mode map centered on San Diego County, and build a clean collapsible sidebar with toggles for CPUC Fire Threat Tiers (Tier 2 and Tier 3) and San Diego community boundaries using mock/sample GeoJSON first so we can verify the UI and layer controls immediately."
