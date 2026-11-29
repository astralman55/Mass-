export type LayerId =
  | "hftd-tier3"
  | "hftd-tier2"
  | "high-pain"
  | "psps"
  | "circuits"
  | "sdge-territory"
  | "zipcodes";

export type LayerGroup = "Fire threat" | "Outage pain" | "Utility" | "Boundaries";

export interface LayerConfig {
  id: LayerId;
  label: string;
  description: string;
  source: string;
  color: string;
  group: LayerGroup;
  defaultVisible: boolean;
  defaultOpacity: number; // 0–1, applied to fills (outlines scale with it)
  sample?: boolean;
}

export const LAYERS: LayerConfig[] = [
  {
    id: "hftd-tier3",
    label: "HFTD Tier 3 – Extreme",
    description: "CPUC High Fire-Threat District",
    source: "CPUC Fire-Threat Map v3",
    color: "#ef4444",
    group: "Fire threat",
    defaultVisible: true,
    defaultOpacity: 0.35,
  },
  {
    id: "hftd-tier2",
    label: "HFTD Tier 2 – Elevated",
    description: "CPUC High Fire-Threat District",
    source: "CPUC Fire-Threat Map v3",
    color: "#f59e0b",
    group: "Fire threat",
    defaultVisible: true,
    defaultOpacity: 0.3,
  },
  {
    id: "high-pain",
    label: "High-Pain Zones",
    description: "Tier 3 areas that were shut off by PSPS since 2021",
    source: "Derived: CPUC HFTD ∩ CPUC PSPS map",
    color: "#ff3d9a",
    group: "Outage pain",
    defaultVisible: true,
    defaultOpacity: 0.35,
  },
  {
    id: "psps",
    label: "PSPS Shutoff Areas",
    description: "Areas SDG&E de-energized, Oct 2021 to today",
    source: "CPUC consolidated PSPS event map",
    color: "#c084fc",
    group: "Outage pain",
    defaultVisible: false,
    defaultOpacity: 0.2,
  },
  {
    id: "circuits",
    label: "Distribution Circuits",
    description: "Overhead, scheduled for undergrounding, underground",
    source: "SAMPLE lines, not SDG&E data",
    color: "#fb923c",
    group: "Utility",
    defaultVisible: false,
    defaultOpacity: 0.9,
    sample: true,
  },
  {
    id: "sdge-territory",
    label: "SDG&E Service Territory",
    description: "Electric service boundary (approximate)",
    source: "California Energy Commission",
    color: "#38bdf8",
    group: "Utility",
    defaultVisible: true,
    defaultOpacity: 0.6,
  },
  {
    id: "zipcodes",
    label: "ZIP Codes / Communities",
    description: "Click a ZIP for fire-tier and PSPS stats",
    source: "SanGIS ZIP code areas",
    color: "#a78bfa",
    group: "Boundaries",
    defaultVisible: true,
    defaultOpacity: 0.08,
  },
];

export type LayerState = Record<LayerId, { visible: boolean; opacity: number }>;

export const initialLayerState = (): LayerState =>
  Object.fromEntries(
    LAYERS.map((l) => [l.id, { visible: l.defaultVisible, opacity: l.defaultOpacity }]),
  ) as LayerState;

export const DATA_URLS = {
  hftd: "/data/real/hftd.geojson",
  territory: "/data/real/sdge-territory.geojson",
  zipcodes: "/data/real/zipcodes.geojson",
  psps: "/data/real/psps.geojson",
  highPain: "/data/real/high-pain.geojson",
  circuits: "/data/sample/circuits.geojson",
  circuitBuffers: "/data/sample/circuit-buffers.geojson",
} as const;

export type DataKey = keyof typeof DATA_URLS;

/** Communities that get a map label (Phase 1 list + ECONOMICS.md beachhead and North County expansion). */
export const FOCUS_COMMUNITIES = [
  "Ramona",
  "Alpine",
  "Julian",
  "Jamul",
  "Valley Center",
  "Descanso",
  "Campo",
  "Lakeside",
  "Fallbrook",
  "Bonsall",
  "Poway",
  "Pine Valley",
  "Boulevard",
];

export const CIRCUIT_STATUS = {
  overhead: { label: "Overhead (primary target)", color: "#fb923c" },
  scheduled: { label: "Scheduled for undergrounding", color: "#22d3ee" },
  underground: { label: "Already underground", color: "#64748b" },
} as const;

export const INITIAL_VIEW = { latitude: 32.88, longitude: -116.85, zoom: 9.5 };

export const CARTO_DARK_MATTER =
  "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";
