// Generates MOCK / SAMPLE GeoJSON for Phase 1 UI verification.
// Real CPUC HFTD, SDG&E territory and SanGIS community data replace these in Phase 2.
// Only the San Diego County outline is real (US Census via us-atlas, 1:10m, coarse).
import fs from "node:fs";
import path from "node:path";
import * as turf from "@turf/turf";
import { feature } from "topojson-client";

const out = path.resolve("public/data/mock");
fs.mkdirSync(out, { recursive: true });
const write = (name, fc) =>
  fs.writeFileSync(path.join(out, name), JSON.stringify(turf.truncate(fc, { precision: 5 })));

// --- San Diego County outline (real, coarse) ---
const topo = JSON.parse(fs.readFileSync("node_modules/us-atlas/counties-10m.json", "utf8"));
const counties = feature(topo, topo.objects.counties);
const sd = counties.features.find((f) => f.id === "06073");
const county = turf.feature(sd.geometry, { name: "San Diego County", source: "US Census (us-atlas 10m)" });
write("county.geojson", turf.featureCollection([county]));

// --- Mock HFTD tiers ---
const poly = (coords, props) => turf.polygon([[...coords, coords[0]]], props);
const tier2Outer = poly([
  [-117.35, 33.43], [-116.95, 33.43], [-116.6, 33.3], [-116.45, 33.05], [-116.2, 32.75],
  [-116.12, 32.62], [-116.6, 32.57], [-116.88, 32.63], [-117.0, 32.72], [-117.0, 32.85],
  [-117.08, 33.0], [-117.2, 33.15], [-117.3, 33.3],
]);
const tier3a = poly([
  [-116.95, 33.1], [-116.75, 33.2], [-116.55, 33.2], [-116.45, 33.05], [-116.4, 32.85],
  [-116.38, 32.66], [-116.62, 32.6], [-116.8, 32.68], [-116.84, 32.8], [-116.9, 32.92], [-116.98, 33.02],
]);
const tier3b = poly([
  [-117.14, 33.33], [-117.02, 33.36], [-116.95, 33.3], [-116.98, 33.22], [-117.08, 33.2], [-117.16, 33.26],
]);
const tier3 = turf.intersect(turf.featureCollection([turf.union(turf.featureCollection([tier3a, tier3b])), county]));
const tier2 = turf.difference(
  turf.featureCollection([turf.intersect(turf.featureCollection([tier2Outer, county])), tier3]),
);
tier3.properties = { tier: 3, label: "Tier 3 – Extreme", mock: true };
tier2.properties = { tier: 2, label: "Tier 2 – Elevated", mock: true };
write("hftd.geojson", turf.featureCollection([tier2, tier3]));

// --- Mock SDG&E service territory (county + south Orange County wedge) ---
const ocWedge = poly([
  [-117.6, 33.38], [-117.78, 33.53], [-117.71, 33.63], [-117.55, 33.6], [-117.45, 33.5], [-117.51, 33.38],
]);
const territory = turf.union(turf.featureCollection([county, ocWedge]));
territory.properties = { name: "SDG&E Service Territory (mock)", mock: true };
write("sdge-territory.geojson", turf.featureCollection([territory]));

// --- Mock community boundaries (wobbly circles around real community centers) ---
const communities = [
  ["Ramona", -116.868, 33.042, 6.5, "92065"],
  ["Alpine", -116.766, 32.835, 4.5, "91901"],
  ["Julian", -116.602, 33.079, 4, "92036"],
  ["Jamul", -116.876, 32.717, 4.5, "91935"],
  ["Valley Center", -117.034, 33.218, 6, "92082"],
  ["Descanso", -116.616, 32.853, 3.5, "91916"],
  ["Campo", -116.469, 32.606, 4, "91906"],
  ["Lakeside", -116.922, 32.857, 4, "92040"],
];
let seed = 42;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const feats = communities.map(([name, lng, lat, km, zip]) => {
  const ring = [];
  const n = 28;
  const phase = rand() * Math.PI * 2;
  for (let i = 0; i < n; i++) {
    const bearing = (i / n) * 360 - 180;
    const r = km * (0.8 + 0.25 * Math.sin((i / n) * Math.PI * 4 + phase) + 0.12 * rand());
    ring.push(turf.destination([lng, lat], r, bearing).geometry.coordinates);
  }
  return poly(ring, { name, zip, mock: true });
});
write("communities.geojson", turf.featureCollection(feats));
console.log("Wrote mock GeoJSON to", out);
