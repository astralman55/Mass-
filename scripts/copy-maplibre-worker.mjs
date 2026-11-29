// MapLibre v6 loads its web worker from a file next to the main bundle, which Next.js
// doesn't emit. Copy it to /public so setWorkerUrl("/maplibre/maplibre-gl-worker.mjs") works.
import fs from "node:fs";
fs.mkdirSync("public/maplibre", { recursive: true });
fs.copyFileSync("node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs", "public/maplibre/maplibre-gl-worker.mjs");
