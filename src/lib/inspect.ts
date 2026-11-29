import { booleanPointInPolygon, point } from "@turf/turf";
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from "geojson";

type PolyFC = FeatureCollection<Polygon | MultiPolygon>;

export interface InspectResult {
  lng: number;
  lat: number;
  community: string | null;
  zip: string | null;
  fireTier: 2 | 3 | null;
  inTerritory: boolean;
}

const hit = (fc: PolyFC | undefined, lng: number, lat: number): Feature | undefined =>
  fc?.features.find((f) => booleanPointInPolygon(point([lng, lat]), f));

/** Point-in-polygon lookup against the loaded data, independent of layer visibility. */
export function inspectPoint(
  lng: number,
  lat: number,
  data: { hftd?: PolyFC; territory?: PolyFC; communities?: PolyFC },
): InspectResult {
  const community = hit(data.communities, lng, lat);
  const tiers = (data.hftd?.features ?? [])
    .filter((f) => booleanPointInPolygon(point([lng, lat]), f))
    .map((f) => Number(f.properties?.tier));
  const fireTier = tiers.includes(3) ? 3 : tiers.includes(2) ? 2 : null;
  return {
    lng,
    lat,
    community: (community?.properties?.name as string) ?? null,
    zip: (community?.properties?.zip as string) ?? null,
    fireTier,
    inTerritory: Boolean(hit(data.territory, lng, lat)),
  };
}
