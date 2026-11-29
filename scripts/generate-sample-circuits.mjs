// SAMPLE distribution circuits so the Phase 2 circuit styling and filters can be exercised.
// SDG&E's circuit / overhead-vs-underground GIS is not public; replace public/data/sample/circuits.geojson
// with real data (same properties) once access is granted. Run after build-real-data.mjs.
import fs from "node:fs";
import * as turf from "@turf/turf";

const OUT = "public/data/sample";
fs.mkdirSync(OUT, { recursive: true });
const hftd = JSON.parse(fs.readFileSync("public/data/real/hftd.geojson", "utf8")).features;
const psps = JSON.parse(fs.readFileSync("public/data/real/psps.geojson", "utf8")).features;

let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// [community, lng, lat, status]
const starts = [
  ["Ramona", -116.868, 33.042, "overhead"],
  ["Ramona", -116.84, 33.06, "scheduled"],
  ["Julian", -116.602, 33.079, "overhead"],
  ["Alpine", -116.766, 32.835, "underground"],
  ["Alpine", -116.74, 32.85, "overhead"],
  ["Jamul", -116.876, 32.717, "overhead"],
  ["Descanso", -116.616, 32.853, "scheduled"],
  ["Campo", -116.469, 32.606, "overhead"],
  ["Valley Center", -117.034, 33.218, "overhead"],
  ["Valley Center", -117.0, 33.24, "underground"],
  ["Lakeside", -116.922, 32.857, "scheduled"],
  ["Pine Valley", -116.53, 32.82, "overhead"],
  ["Fallbrook", -117.25, 33.38, "overhead"],
  ["Poway", -117.03, 32.97, "underground"],
];

const features = starts.map(([community, lng, lat, status], i) => {
  const coords = [[lng, lat]];
  let bearing = rand() * 360;
  for (let k = 0; k < 9; k++) {
    bearing += (rand() - 0.5) * 70;
    coords.push(turf.destination(coords.at(-1), 0.6 + rand() * 0.6, bearing).geometry.coordinates);
  }
  const line = turf.lineString(coords);
  const mid = turf.along(line, turf.length(line) / 2);
  const tiers = hftd.filter((h) => turf.booleanPointInPolygon(mid, h)).map((h) => h.properties.tier);
  const events = psps.filter((e) => turf.booleanIntersects(line, e)).length;
  return turf.feature(line.geometry, {
    id: `SAMPLE-${100 + i}`,
    community,
    status, // overhead | scheduled | underground
    fireTier: tiers.includes(3) ? 3 : tiers.includes(2) ? 2 : null,
    pspsEvents: events,
    sample: true,
  });
});
fs.writeFileSync(`${OUT}/circuits.geojson`, JSON.stringify(turf.truncate(turf.featureCollection(features), { precision: 5 })));

// 500 m "High-Pain" buffers around overhead Tier 3 circuits with PSPS history
const buffers = features
  .filter((f) => f.properties.status === "overhead" && f.properties.fireTier === 3 && f.properties.pspsEvents > 0)
  .map((f) => {
    const b = turf.buffer(f, 0.5, { units: "kilometers" });
    b.properties = { id: f.properties.id, sample: true };
    return b;
  });
fs.writeFileSync(`${OUT}/circuit-buffers.geojson`, JSON.stringify(turf.truncate(turf.featureCollection(buffers), { precision: 5 })));
console.log("sample circuits", features.length, "buffers", buffers.length);
console.table(features.map((f) => f.properties));
