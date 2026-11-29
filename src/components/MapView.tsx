"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Map, {
  Layer,
  Marker,
  NavigationControl,
  Popup,
  ScaleControl,
  Source,
  type MapLayerMouseEvent,
} from "react-map-gl/maplibre";
import { setWorkerUrl, type StyleSpecification } from "maplibre-gl";
import { centerOfMass } from "@turf/turf";
import type { FeatureCollection, MultiPolygon, Polygon } from "geojson";
import "maplibre-gl/dist/maplibre-gl.css";

import LayerSidebar from "./LayerSidebar";
import InspectPopup from "./InspectPopup";
import {
  CARTO_DARK_MATTER,
  DATA_URLS,
  INITIAL_VIEW,
  initialLayerState,
  LAYERS,
  type LayerId,
  type LayerState,
} from "@/lib/layers";
import { inspectPoint, type InspectResult } from "@/lib/inspect";

type PolyFC = FeatureCollection<Polygon | MultiPolygon>;

// See scripts/copy-maplibre-worker.mjs
setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");

const STYLE_URL = process.env.NEXT_PUBLIC_BASEMAP_STYLE || CARTO_DARK_MATTER;

/** Used when the vector basemap can't be reached (offline, blocked network). */
const FALLBACK_STYLE: StyleSpecification = {
  version: 8,
  sources: {},
  layers: [{ id: "background", type: "background", paint: { "background-color": "#0e1116" } }],
};

const color = (id: LayerId) => LAYERS.find((l) => l.id === id)!.color;

export default function MapView() {
  const [layers, setLayers] = useState<LayerState>(initialLayerState);
  const [data, setData] = useState<{ hftd?: PolyFC; territory?: PolyFC; communities?: PolyFC; county?: PolyFC }>({});
  const [style, setStyle] = useState<string | StyleSpecification | null>(null);
  const [basemapOk, setBasemapOk] = useState(true);
  const [selected, setSelected] = useState<InspectResult | null>(null);

  // Probe the basemap style so a blocked tile host still leaves a usable map.
  useEffect(() => {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 6000);
    fetch(STYLE_URL, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(() => setStyle(STYLE_URL))
      .catch(() => {
        setBasemapOk(false);
        setStyle(FALLBACK_STYLE);
      })
      .finally(() => clearTimeout(t));
    return () => ctrl.abort();
  }, []);

  useEffect(() => {
    Promise.all(
      (Object.entries(DATA_URLS) as [keyof typeof DATA_URLS, string][]).map(async ([k, url]) => [
        k,
        await (await fetch(url)).json(),
      ]),
    ).then((entries) => setData(Object.fromEntries(entries)));
  }, []);

  const vis = useCallback(
    (id: LayerId) => (layers[id].visible ? "visible" : "none") as "visible" | "none",
    [layers],
  );
  const op = (id: LayerId) => layers[id].opacity;
  const lineOp = (id: LayerId) => Math.min(1, 0.35 + layers[id].opacity);

  const onClick = useCallback(
    (e: MapLayerMouseEvent) => setSelected(inspectPoint(e.lngLat.lng, e.lngLat.lat, data)),
    [data],
  );

  const ready = style !== null;

  // HTML labels work with any basemap (the fallback style has no glyphs).
  const labels = useMemo(
    () =>
      (data.communities?.features ?? []).map((f) => {
        const [lng, lat] = centerOfMass(f).geometry.coordinates;
        return { name: String(f.properties?.name), lng, lat };
      }),
    [data.communities],
  );

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0e1116]">
      {ready && (
        <Map
          initialViewState={INITIAL_VIEW}
          mapStyle={style!}
          style={{ width: "100%", height: "100%" }}
          onClick={onClick}
          cursor="crosshair"
          attributionControl={{ compact: true }}
        >
          <NavigationControl position="top-right" />
          <ScaleControl position="bottom-right" unit="imperial" />

          {data.county && (
            <Source id="county" type="geojson" data={data.county}>
              <Layer
                id="county-outline"
                type="line"
                paint={{ "line-color": "#94a3b8", "line-width": 1, "line-dasharray": [3, 2], "line-opacity": 0.6 }}
              />
            </Source>
          )}

          {data.territory && (
            <Source id="sdge-territory" type="geojson" data={data.territory}>
              <Layer
                id="sdge-territory-fill"
                type="fill"
                layout={{ visibility: vis("sdge-territory") }}
                paint={{ "fill-color": color("sdge-territory"), "fill-opacity": op("sdge-territory") * 0.12 }}
              />
              <Layer
                id="sdge-territory-line"
                type="line"
                layout={{ visibility: vis("sdge-territory") }}
                paint={{ "line-color": color("sdge-territory"), "line-width": 2.5, "line-opacity": lineOp("sdge-territory") }}
              />
            </Source>
          )}

          {data.hftd && (
            <Source id="hftd" type="geojson" data={data.hftd}>
              <Layer
                id="hftd-tier2-fill"
                type="fill"
                filter={["==", ["get", "tier"], 2]}
                layout={{ visibility: vis("hftd-tier2") }}
                paint={{ "fill-color": color("hftd-tier2"), "fill-opacity": op("hftd-tier2") }}
              />
              <Layer
                id="hftd-tier2-line"
                type="line"
                filter={["==", ["get", "tier"], 2]}
                layout={{ visibility: vis("hftd-tier2") }}
                paint={{ "line-color": color("hftd-tier2"), "line-width": 1, "line-opacity": lineOp("hftd-tier2") }}
              />
              <Layer
                id="hftd-tier3-fill"
                type="fill"
                filter={["==", ["get", "tier"], 3]}
                layout={{ visibility: vis("hftd-tier3") }}
                paint={{ "fill-color": color("hftd-tier3"), "fill-opacity": op("hftd-tier3") }}
              />
              <Layer
                id="hftd-tier3-line"
                type="line"
                filter={["==", ["get", "tier"], 3]}
                layout={{ visibility: vis("hftd-tier3") }}
                paint={{ "line-color": color("hftd-tier3"), "line-width": 1.2, "line-opacity": lineOp("hftd-tier3") }}
              />
            </Source>
          )}

          {data.communities && (
            <Source id="communities" type="geojson" data={data.communities}>
              <Layer
                id="communities-fill"
                type="fill"
                layout={{ visibility: vis("communities") }}
                paint={{ "fill-color": color("communities"), "fill-opacity": op("communities") }}
              />
              <Layer
                id="communities-line"
                type="line"
                layout={{ visibility: vis("communities") }}
                paint={{ "line-color": color("communities"), "line-width": 2, "line-opacity": lineOp("communities") }}
              />
            </Source>
          )}

          {layers.communities.visible &&
            labels.map((l) => (
              <Marker key={l.name} longitude={l.lng} latitude={l.lat} anchor="center" style={{ pointerEvents: "none" }}>
                <span className="rounded bg-slate-950/70 px-1.5 py-0.5 text-[12px] font-semibold tracking-wide text-violet-100 shadow">
                  {l.name}
                </span>
              </Marker>
            ))}

          {selected && (
            <Popup
              longitude={selected.lng}
              latitude={selected.lat}
              anchor="bottom"
              onClose={() => setSelected(null)}
              closeOnClick={false}
              maxWidth="280px"
              className="maas-popup"
            >
              <InspectPopup result={selected} />
            </Popup>
          )}
        </Map>
      )}

      <LayerSidebar layers={layers} onChange={setLayers} basemapOk={basemapOk} />
    </div>
  );
}
