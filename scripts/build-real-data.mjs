// Turns the raw downloads in data-raw/ into the layers the map loads from public/data/real/.
//   node scripts/build-real-data.mjs
import fs from "node:fs";
import * as turf from "@turf/turf";

const RAW = "data-raw";
const OUT = "public/data/real";
fs.mkdirSync(OUT, { recursive: true });
const read = (n) => JSON.parse(fs.readFileSync(`${RAW}/${n}.geojson`, "utf8"));
const write = (n, fc) => {
  const s = JSON.stringify(turf.truncate(fc, { precision: 5, mutate: true }));
  fs.writeFileSync(`${OUT}/${n}.geojson`, s);
  console.log(n.padEnd(16), String(fc.features.length).padStart(4), "features", (s.length / 1e6).toFixed(2), "MB");
};
const safe = (fn) => {
  try {
    return fn();
  } catch (e) {
    console.warn("geometry op failed:", e.message);
    return null;
  }
};
const DAY = 86_400_000;

// --- SDG&E territory (CEC Electric Load Serving Entities) ---
const territory = read("sdge-territory").features[0];
territory.properties = { name: "SDG&E Service Territory", source: "California Energy Commission" };
write("sdge-territory", turf.featureCollection([territory]));
const clipBox = turf.bboxPolygon(turf.bbox(territory));

// --- CPUC HFTD Tier 2 / Tier 3, clipped to the SDG&E territory ---
const hftd = read("hftd").features.flatMap((f) => {
  const tier = f.properties.HFTD === "Tier 3" ? 3 : 2;
  const boxed = safe(() => turf.intersect(turf.featureCollection([f, clipBox])));
  const clipped = boxed && safe(() => turf.intersect(turf.featureCollection([boxed, territory])));
  if (!clipped) return [];
  clipped.properties = { tier, label: tier === 3 ? "Tier 3 – Extreme" : "Tier 2 – Elevated", source: "CPUC" };
  return [clipped];
});
const tier3 = hftd.find((f) => f.properties.tier === 3);
let tier2 = hftd.find((f) => f.properties.tier === 2);
// Tier 3 takes precedence where the two overlap (CPUC rule), so show Tier 2 only outside Tier 3.
if (tier2 && tier3) {
  const t2only = safe(() => turf.difference(turf.featureCollection([tier2, tier3])));
  if (t2only) {
    t2only.properties = tier2.properties;
    hftd[hftd.indexOf(tier2)] = t2only;
    tier2 = t2only;
  }
}
write("hftd", turf.featureCollection(hftd));

// --- PSPS de-energized areas (CPUC consolidated PSPS map, since Oct 2021) ---
const psps = read("psps").features
  .filter((f) => f.properties.De_Energization === "Yes" && f.geometry)
  .map((f) => {
    const p = f.properties;
    const start = p.DeEnergizationStartDate;
    const end = p.FullRestorationDate;
    const days = start && end ? Math.max(1, Math.round((end - start) / DAY) + 1) : null;
    return turf.feature(f.geometry, {
      event: p.EventName.replace(/^SDGE?&?E? PSPS Event\s*/i, "").trim(),
      name: p.EventName,
      start: start ? new Date(start).toISOString().slice(0, 10) : null,
      end: end ? new Date(end).toISOString().slice(0, 10) : null,
      days, // calendar days in the event window (source dates are day-level only)
      customers: p.CustomerDeEnergized ?? null,
    });
  })
  .sort((a, b) => (a.properties.start < b.properties.start ? -1 : 1));
write("psps", turf.featureCollection(psps));
const pspsUnion = psps.length > 1 ? safe(() => turf.union(turf.featureCollection(psps))) : psps[0];

// --- High-Pain Zones (real-data proxy): HFTD Tier 3 ∩ areas de-energized by PSPS ---
let highPain = [];
if (tier3 && pspsUnion) {
  const hp = safe(() => turf.intersect(turf.featureCollection([tier3, pspsUnion])));
  if (hp) {
    hp.properties = { label: "High-Pain Zone", rule: "HFTD Tier 3 ∩ PSPS de-energized area (since Oct 2021)" };
    highPain = [hp];
  }
}
write("high-pain", turf.featureCollection(highPain));

// --- ZIP codes / communities, with per-ZIP stats ---
const areaOf = (a, b) => {
  if (!b) return 0;
  const i = safe(() => turf.intersect(turf.featureCollection([a, b])));
  return i ? turf.area(i) : 0;
};
const zips = read("zipcodes")
  .features.filter((f) => f.geometry && safe(() => turf.booleanIntersects(f, territory)))
  .map((f) => {
    const area = turf.area(f);
    const t3 = areaOf(f, tier3) / area;
    const t2 = areaOf(f, tier2) / area;
    const events = psps.filter((e) => safe(() => turf.booleanIntersects(f, e)));
    const hp = highPain[0] ? areaOf(f, highPain[0]) / area : 0;
    return turf.feature(f.geometry, {
      zip: String(f.properties.ZIP),
      name: f.properties.COMMUNITY,
      tier3Pct: Math.round(t3 * 100),
      tier2Pct: Math.round(t2 * 100),
      fireTier: t3 >= 0.05 ? 3 : t3 + t2 >= 0.05 ? 2 : null,
      pspsEvents: events.length,
      pspsDays: events.reduce((s, e) => s + (e.properties.days ?? 0), 0),
      pspsList: events.map((e) => e.properties.start).join(","),
      highPainPct: Math.round(hp * 100),
    });
  });
write("zipcodes", turf.featureCollection(zips));

fs.writeFileSync(
  `${OUT}/meta.json`,
  JSON.stringify(
    {
      builtAt: new Date().toISOString(),
      sources: JSON.parse(fs.readFileSync(`${RAW}/SOURCES.json`, "utf8")),
      notes: [
        "HFTD: CPUC Fire-Threat Map v3 (Tier 2/3), clipped to the SDG&E territory.",
        "SDG&E territory: California Energy Commission, boundaries approximate.",
        "ZIP codes: SanGIS (approximate USPS areas).",
        "PSPS: CPUC consolidated PSPS event map, de-energized areas since Oct 2021. Dates are day-level, so durations are calendar days, not hours.",
        "High-Pain Zones: HFTD Tier 3 intersected with PSPS de-energized areas. A proxy until circuit-level overhead/underground data is available.",
      ],
    },
    null,
    2,
  ),
);
