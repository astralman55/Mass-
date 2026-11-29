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
import { setWorkerUrl, type ExpressionSpecification, type StyleSpecification } from "maplibre-gl";
import { area, pointOnFeature } from "@turf/turf";
import "maplibre-gl/dist/maplibre-gl.css";

import LayerSidebar from "./LayerSidebar";
import InspectPopup from "./InspectPopup";
import {
  CARTO_DARK_MATTER,
  CIRCUIT_STATUS,
  DATA_URLS,
  FOCUS_COMMUNITIES,
  INITIAL_VIEW,
  initialLayerState,
  LAYERS,
  type DataKey,
  type LayerId,
  type LayerState,
} from "@/lib/layers";
import { inspectPoint, type CircuitResult, type InspectResult, type MapData } from "@/lib/inspect";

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

const circuitColor: ExpressionSpecification = [
  "match",
  ["get", "status"],
  "overhead",
  CIRCUIT_STATUS.overhead.color,
  "scheduled",
  CIRCUIT_STATUS.scheduled.color,
  CIRCUIT_STATUS.underground.color,
];
const UNBURIED_HIGH_FIRE: ExpressionSpecification = [
  "all",
  ["==", ["get", "status"], "overhead"],
  ["in", ["get", "fireTier"], ["literal", [2, 3]]],
];

export default function MapView() {
  const [layers, setLayers] = useState<LayerState>(initialLayerState);
  const [onlyUnburied, setOnlyUnburied] = useState(false);
  const [data, setData] = useState<MapData>({});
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
      (Object.entries(DATA_URLS) as [DataKey, string][]).map(async ([k, url]) => {
        const r = await fetch(url);
        return [k, r.ok ? await r.json() : undefined] as const;
      }),
    ).then((entries) => setData(Object.fromEntries(entries)));
  }, []);

  const vis = (id: LayerId) => (layers[id].visible ? "visible" : "none") as "visible" | "none";
  const op = (id: LayerId) => layers[id].opacity;
  const lineOp = (id: LayerId) => Math.min(1, 0.35 + layers[id].opacity);

  const onClick = useCallback(
    (e: MapLayerMouseEvent) => {
      const c = e.features?.find((f) => f.layer.id === "circuits-line");
      if (c) {
        const p = c.properties as Record<string, unknown>;
        const circuit: CircuitResult = {
          kind: "circuit",
          lng: e.lngLat.lng,
          lat: e.lngLat.lat,
          id: String(p.id),
          community: String(p.community),
          status: p.status as CircuitResult["status"],
          fireTier: p.fireTier === 3 || p.fireTier === 2 ? (p.fireTier as 2 | 3) : null,
          pspsEvents: Number(p.pspsEvents ?? 0),
          sample: Boolean(p.sample),
        };
        setSelected(circuit);
        return;
      }
      setSelected(inspectPoint(e.lngLat.lng, e.lngLat.lat, data));
    },
    [data],
  );

  // HTML labels work with any basemap (the fallback style has no glyphs). One label per community.
  const labels = useMemo(() => {
    const best: Record<string, { lng: number; lat: number; a: number }> = {};
    for (const f of data.zipcodes?.features ?? []) {
      const name = String(f.properties?.name);
      if (!FOCUS_COMMUNITIES.includes(name)) continue;
      const a = area(f);
      if (best[name] && best[name].a >= a) continue;
      const [lng, lat] = pointOnFeature(f).geometry.coordinates;
      best[name] = { lng, lat, a };
    }
    return Object.entries(best).map(([name, v]) => ({ name, ...v }));
  }, [data.zipcodes]);

  const circuitFilter = onlyUnburied ? UNBURIED_HIGH_FIRE : undefined;
  const ready = style !== null;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0e1116]">
      {ready && (
        <Map
          initialViewState={INITIAL_VIEW}
          mapStyle={style!}
          style={{ width: "100%", height: "100%" }}
          onClick={onClick}
          interactiveLayerIds={layers.circuits.visible ? ["circuits-line"] : []}
          cursor="crosshair"
          attributionControl={{ compact: true }}
        >
          <NavigationControl position="top-right" />
          <ScaleControl position="bottom-right" unit="imperial" />

          {data.territory && (
            <Source id="sdge-territory" type="geojson" data={data.territory}>
              <Layer
                id="sdge-territory-fill"
                type="fill"
                layout={{ visibility: vis("sdge-territory") }}
                paint={{ "fill-color": color("sdge-territory"), "fill-opacity": op("sdge-territory") * 0.08 }}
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
              {([2, 3] as const).map((tier) => {
                const id = tier === 3 ? "hftd-tier3" : "hftd-tier2";
                return [
                  <Layer
                    key={`${id}-fill`}
                    id={`${id}-fill`}
                    type="fill"
                    filter={["==", ["get", "tier"], tier]}
                    layout={{ visibility: vis(id) }}
                    paint={{ "fill-color": color(id), "fill-opacity": op(id) }}
                  />,
                  <Layer
                    key={`${id}-line`}
                    id={`${id}-line`}
                    type="line"
                    filter={["==", ["get", "tier"], tier]}
                    layout={{ visibility: vis(id) }}
                    paint={{ "line-color": color(id), "line-width": 0.8, "line-opacity": lineOp(id) * 0.7 }}
                  />,
                ];
              })}
            </Source>
          )}

          {data.psps && (
            <Source id="psps" type="geojson" data={data.psps}>
              <Layer
                id="psps-fill"
                type="fill"
                layout={{ visibility: vis("psps") }}
                paint={{ "fill-color": color("psps"), "fill-opacity": op("psps") }}
              />
              <Layer
                id="psps-line"
                type="line"
                layout={{ visibility: vis("psps") }}
                paint={{ "line-color": color("psps"), "line-width": 1, "line-opacity": lineOp("psps") * 0.8 }}
              />
            </Source>
          )}

          {data.highPain && (
            <Source id="high-pain" type="geojson" data={data.highPain}>
              <Layer
                id="high-pain-fill"
                type="fill"
                layout={{ visibility: vis("high-pain") }}
                paint={{ "fill-color": color("high-pain"), "fill-opacity": op("high-pain") }}
              />
              <Layer
                id="high-pain-line"
                type="line"
                layout={{ visibility: vis("high-pain") }}
                paint={{ "line-color": color("high-pain"), "line-width": 1.5, "line-opacity": lineOp("high-pain") }}
              />
            </Source>
          )}

          {data.zipcodes && (
            <Source id="zipcodes" type="geojson" data={data.zipcodes}>
              <Layer
                id="zipcodes-fill"
                type="fill"
                layout={{ visibility: vis("zipcodes") }}
                paint={{ "fill-color": color("zipcodes"), "fill-opacity": op("zipcodes") }}
              />
              <Layer
                id="zipcodes-line"
                type="line"
                layout={{ visibility: vis("zipcodes") }}
                paint={{ "line-color": color("zipcodes"), "line-width": 1, "line-opacity": 0.55 }}
              />
            </Source>
          )}

          {data.circuitBuffers && (
            <Source id="circuit-buffers" type="geojson" data={data.circuitBuffers}>
              <Layer
                id="circuit-buffers-line"
                type="line"
                layout={{ visibility: vis("circuits") }}
                paint={{ "line-color": color("high-pain"), "line-width": 1.5, "line-dasharray": [2, 2], "line-opacity": 0.9 }}
              />
            </Source>
          )}

          {data.circuits && (
            <Source id="circuits" type="geojson" data={data.circuits}>
              {/* Solid overhead / gray underground */}
              <Layer
                id="circuits-line"
                type="line"
                filter={circuitFilter ?? ["!=", ["get", "status"], "scheduled"]}
                layout={{ visibility: vis("circuits"), "line-cap": "round", "line-join": "round" }}
                paint={{ "line-color": circuitColor, "line-width": 3, "line-opacity": op("circuits") }}
              />
              {/* Dashed cyan: scheduled for undergrounding */}
              <Layer
                id="circuits-scheduled"
                type="line"
                filter={["==", ["get", "status"], "scheduled"]}
                layout={{ visibility: onlyUnburied ? "none" : vis("circuits"), "line-join": "round" }}
                paint={{
                  "line-color": CIRCUIT_STATUS.scheduled.color,
                  "line-width": 3,
                  "line-dasharray": [2, 1.5],
                  "line-opacity": op("circuits"),
                }}
              />
            </Source>
          )}

          {layers.zipcodes.visible &&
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
              onClose={() => setSelected(null)}
              closeOnClick={false}
              maxWidth="300px"
              className="maas-popup"
            >
              <InspectPopup result={selected} />
            </Popup>
          )}
        </Map>
      )}

      <LayerSidebar
        layers={layers}
        onChange={setLayers}
        basemapOk={basemapOk}
        onlyUnburied={onlyUnburied}
        onOnlyUnburiedChange={setOnlyUnburied}
      />
    </div>
  );
}
