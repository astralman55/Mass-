export type LayerId = "hftd-tier3" | "hftd-tier2" | "sdge-territory" | "communities";

export interface LayerConfig {
  id: LayerId;
  label: string;
  description: string;
  color: string;
  group: "Fire threat" | "Utility" | "Boundaries";
  defaultVisible: boolean;
  defaultOpacity: number; // 0–1, applied to fills (outlines scale with it)
}

export const LAYERS: LayerConfig[] = [
  {
    id: "hftd-tier3",
    label: "HFTD Tier 3 – Extreme",
    description: "CPUC High Fire-Threat District",
    color: "#ef4444",
    group: "Fire threat",
    defaultVisible: true,
    defaultOpacity: 0.45,
  },
  {
    id: "hftd-tier2",
    label: "HFTD Tier 2 – Elevated",
    description: "CPUC High Fire-Threat District",
    color: "#f59e0b",
    group: "Fire threat",
    defaultVisible: true,
    defaultOpacity: 0.3,
  },
  {
    id: "sdge-territory",
    label: "SDG&E Service Territory",
    description: "Electric service boundary",
    color: "#38bdf8",
    group: "Utility",
    defaultVisible: true,
    defaultOpacity: 0.6,
  },
  {
    id: "communities",
    label: "Communities",
    description: "Ramona, Alpine, Julian, Jamul, Valley Center, Descanso, Campo, Lakeside",
    color: "#a78bfa",
    group: "Boundaries",
    defaultVisible: true,
    defaultOpacity: 0.25,
  },
];

export type LayerState = Record<LayerId, { visible: boolean; opacity: number }>;

export const initialLayerState = (): LayerState =>
  Object.fromEntries(
    LAYERS.map((l) => [l.id, { visible: l.defaultVisible, opacity: l.defaultOpacity }]),
  ) as LayerState;

export const DATA_URLS = {
  hftd: "/data/mock/hftd.geojson",
  territory: "/data/mock/sdge-territory.geojson",
  communities: "/data/mock/communities.geojson",
  county: "/data/mock/county.geojson",
} as const;

export const INITIAL_VIEW = { latitude: 32.88, longitude: -116.85, zoom: 9.5 };

export const CARTO_DARK_MATTER =
  "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";
