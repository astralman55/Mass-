// Downloads the public GIS layers used by the map from their ArcGIS REST services
// into data-raw/ (WGS84 GeoJSON, lightly simplified). Run `npm run data:build` afterwards.
//   node scripts/fetch-real-data.mjs
import fs from "node:fs";

const BBOX = [-117.8, 32.5, -116.0, 33.6]; // San Diego County + south Orange County (SDG&E)
const OUT = "data-raw";

const SOURCES = {
  hftd: {
    url: "https://services2.arcgis.com/VofPZYDe2pLxSP5G/ArcGIS/rest/services/CPUC_High_Fire_Threat_District/FeatureServer/0",
    where: "1=1",
    outFields: "HFTD",
    offset: 0.0002,
  },
  "sdge-territory": {
    url: "https://services3.arcgis.com/bWPjFyq029ChCGur/arcgis/rest/services/ElectricLoadServingEntities_IOU_POU/FeatureServer/0",
    where: "Acronym='SDG&E'",
    outFields: "Acronym,Utility",
    offset: 0.0005,
    noBbox: true,
  },
  zipcodes: {
    url: "https://gis-public.sandiegocounty.gov/arcgis/rest/services/sdep_warehouse/ZIPCODE/FeatureServer/0",
    where: "1=1",
    outFields: "ZIP,COMMUNITY",
    offset: 0.0002,
  },
  psps: {
    url: "https://services2.arcgis.com/VofPZYDe2pLxSP5G/ArcGIS/rest/services/Consolidated_PSPS_Map20221231_gdb/FeatureServer/0",
    where: "IOU LIKE '%SDG%'",
    outFields: "EventName,FirstDateofPOC,IOU,DeEnergizationStartDate,FullRestorationDate,De_Energization,CustomerDeEnergized",
    offset: 0.0002,
  },
};

async function fetchAll(name, s) {
  const features = [];
  for (let offset = 0; ; offset += 1000) {
    const p = new URLSearchParams({
      where: s.where,
      outFields: s.outFields,
      outSR: "4326",
      f: "geojson",
      geometryPrecision: "5",
      maxAllowableOffset: String(s.offset),
      resultOffset: String(offset),
      resultRecordCount: "1000",
    });
    if (!s.noBbox) {
      p.set("geometry", BBOX.join(","));
      p.set("geometryType", "esriGeometryEnvelope");
      p.set("inSR", "4326");
      p.set("spatialRel", "esriSpatialRelIntersects");
    }
    const res = await fetch(`${s.url}/query?${p}`);
    if (!res.ok) throw new Error(`${name}: HTTP ${res.status}`);
    const j = await res.json();
    if (j.error) throw new Error(`${name}: ${JSON.stringify(j.error)}`);
    features.push(...j.features);
    if (!j.properties?.exceededTransferLimit && !j.exceededTransferLimit && j.features.length < 1000) break;
  }
  return { type: "FeatureCollection", features };
}

fs.mkdirSync(OUT, { recursive: true });
for (const [name, s] of Object.entries(SOURCES)) {
  const fc = await fetchAll(name, s);
  fs.writeFileSync(`${OUT}/${name}.geojson`, JSON.stringify(fc));
  console.log(name, fc.features.length, "features", (JSON.stringify(fc).length / 1e6).toFixed(2), "MB");
}
fs.writeFileSync(`${OUT}/SOURCES.json`, JSON.stringify({ fetchedAt: new Date().toISOString(), bbox: BBOX, sources: SOURCES }, null, 2));
