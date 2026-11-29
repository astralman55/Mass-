import { booleanPointInPolygon, point } from "@turf/turf";
import type { Feature, FeatureCollection, LineString, MultiPolygon, Polygon } from "geojson";

export type PolyFC = FeatureCollection<Polygon | MultiPolygon>;
export type LineFC = FeatureCollection<LineString>;

export interface MapData {
  hftd?: PolyFC;
  territory?: PolyFC;
  zipcodes?: PolyFC;
  psps?: PolyFC;
  highPain?: PolyFC;
  circuits?: LineFC;
  circuitBuffers?: PolyFC;
}

export interface ZipStats {
  zip: string;
  name: string;
  tier3Pct: number;
  tier2Pct: number;
  pspsEvents: number;
  pspsDays: number;
  highPainPct: number;
}

export interface PointResult {
  kind: "point";
  lng: number;
  lat: number;
  zip: ZipStats | null;
  fireTier: 2 | 3 | null;
  inTerritory: boolean;
  inHighPain: boolean;
  pspsHere: { event: string; start: string; days: number | null; customers: number | null }[];
}

export interface CircuitResult {
  kind: "circuit";
  lng: number;
  lat: number;
  id: string;
  community: string;
  status: "overhead" | "scheduled" | "underground";
  fireTier: 2 | 3 | null;
  pspsEvents: number;
  sample: boolean;
}

export type InspectResult = PointResult | CircuitResult;

const hits = (fc: PolyFC | undefined, lng: number, lat: number): Feature[] =>
  (fc?.features ?? []).filter((f) => booleanPointInPolygon(point([lng, lat]), f));

/** Point-in-polygon lookup against the loaded data, independent of layer visibility. */
export function inspectPoint(lng: number, lat: number, data: MapData): PointResult {
  const zipF = hits(data.zipcodes, lng, lat)[0];
  const tiers = hits(data.hftd, lng, lat).map((f) => Number(f.properties?.tier));
  return {
    kind: "point",
    lng,
    lat,
    zip: zipF ? (zipF.properties as ZipStats) : null,
    fireTier: tiers.includes(3) ? 3 : tiers.includes(2) ? 2 : null,
    inTerritory: hits(data.territory, lng, lat).length > 0,
    inHighPain: hits(data.highPain, lng, lat).length > 0,
    pspsHere: hits(data.psps, lng, lat).map((f) => ({
      event: String(f.properties?.event ?? ""),
      start: String(f.properties?.start ?? ""),
      days: (f.properties?.days as number) ?? null,
      customers: (f.properties?.customers as number) ?? null,
    })),
  };
}
