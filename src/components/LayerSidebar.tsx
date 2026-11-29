"use client";

import { useState } from "react";
import { Flame, Layers, MapPin, PanelLeftClose, PanelLeftOpen, PowerOff, Zap, Info } from "lucide-react";
import { CIRCUIT_STATUS, LAYERS, type LayerConfig, type LayerId, type LayerState } from "@/lib/layers";

const GROUP_ICON = { "Fire threat": Flame, "Outage pain": PowerOff, Utility: Zap, Boundaries: MapPin } as const;

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
        checked ? "bg-emerald-500" : "bg-slate-600"
      }`}
    >
      <span
        className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
          checked ? "translate-x-[18px]" : "translate-x-0.5"
        }`}
      />
    </button>
  );
}

function LayerRow({
  layer,
  state,
  onChange,
  children,
}: {
  layer: LayerConfig;
  state: LayerState[LayerId];
  onChange: (s: LayerState[LayerId]) => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-white/5 bg-white/[0.03] p-3">
      <div className="flex items-start gap-3">
        <span
          className="mt-0.5 h-4 w-4 shrink-0 rounded-sm ring-1 ring-white/20"
          style={{ backgroundColor: layer.color, opacity: state.visible ? 1 : 0.35 }}
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-sm font-medium text-slate-100">
            {layer.label}
            {layer.sample && (
              <span className="rounded bg-amber-500/20 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-amber-300">
                Sample
              </span>
            )}
          </div>
          <div className="truncate text-xs text-slate-400" title={layer.description}>
            {layer.description}
          </div>
          <div className="truncate text-[11px] text-slate-500" title={layer.source}>
            Source: {layer.source}
          </div>
        </div>
        <Toggle label={`Show ${layer.label}`} checked={state.visible} onChange={(visible) => onChange({ ...state, visible })} />
      </div>
      <div className={`mt-3 flex items-center gap-3 ${state.visible ? "" : "pointer-events-none opacity-40"}`}>
        <span className="w-12 text-[11px] uppercase tracking-wide text-slate-500">Opacity</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={state.opacity}
          aria-label={`${layer.label} opacity`}
          onChange={(e) => onChange({ ...state, opacity: Number(e.target.value) })}
          className="maas-range flex-1"
          style={{ ["--thumb" as string]: layer.color }}
        />
        <span className="w-9 text-right font-mono text-xs text-slate-400">{Math.round(state.opacity * 100)}%</span>
      </div>
      {children}
    </div>
  );
}

function CircuitExtras({
  enabled,
  onlyUnburied,
  onChange,
}: {
  enabled: boolean;
  onlyUnburied: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className={`mt-3 space-y-2 border-t border-white/5 pt-3 ${enabled ? "" : "pointer-events-none opacity-40"}`}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-slate-200">Show only unburied high-fire circuits</span>
        <Toggle label="Show only unburied high-fire circuits" checked={onlyUnburied} onChange={onChange} />
      </div>
      <ul className="space-y-1 text-[11px] text-slate-400">
        {(Object.keys(CIRCUIT_STATUS) as (keyof typeof CIRCUIT_STATUS)[]).map((k) => (
          <li key={k} className="flex items-center gap-2">
            <svg width="22" height="6" aria-hidden>
              <line
                x1="1"
                y1="3"
                x2="21"
                y2="3"
                stroke={CIRCUIT_STATUS[k].color}
                strokeWidth="3"
                strokeDasharray={k === "scheduled" ? "5 3" : undefined}
              />
            </svg>
            {CIRCUIT_STATUS[k].label}
          </li>
        ))}
        <li className="flex items-center gap-2">
          <svg width="22" height="6" aria-hidden>
            <line x1="1" y1="3" x2="21" y2="3" stroke="#ff3d9a" strokeWidth="1.5" strokeDasharray="3 3" />
          </svg>
          500 m around overhead Tier 3 lines with PSPS history
        </li>
      </ul>
    </div>
  );
}

export default function LayerSidebar({
  layers,
  onChange,
  basemapOk,
  onlyUnburied,
  onOnlyUnburiedChange,
}: {
  layers: LayerState;
  onChange: (s: LayerState) => void;
  basemapOk: boolean;
  onlyUnburied: boolean;
  onOnlyUnburiedChange: (v: boolean) => void;
}) {
  const [open, setOpen] = useState(true);
  const groups = [...new Set(LAYERS.map((l) => l.group))];

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="absolute left-4 top-4 z-10 flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900/85 px-3 py-2 text-sm text-slate-100 shadow-xl backdrop-blur hover:bg-slate-800"
        aria-label="Open layer panel"
      >
        <PanelLeftOpen className="h-4 w-4" />
        <Layers className="h-4 w-4" /> Layers
      </button>
    );
  }

  return (
    <aside className="absolute left-4 top-4 bottom-4 z-10 flex w-[340px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-slate-900/85 text-slate-100 shadow-2xl backdrop-blur-md">
      <header className="flex items-start justify-between border-b border-white/10 px-4 py-3">
        <div>
          <div className="flex items-center gap-2 text-[15px] font-semibold">
            <Zap className="h-4 w-4 text-emerald-400" /> Microgrid Target Map
          </div>
          <div className="mt-0.5 text-xs text-slate-400">San Diego County · Phase 2</div>
        </div>
        <button
          onClick={() => setOpen(false)}
          className="rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          aria-label="Collapse layer panel"
        >
          <PanelLeftClose className="h-4 w-4" />
        </button>
      </header>

      <div className="mx-4 mt-3 flex gap-2 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs text-sky-100">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>
          Fire tiers, SDG&amp;E territory, ZIP codes and PSPS shutoffs are official public data. Circuit lines are
          samples until SDG&amp;E circuit data is available.
        </span>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4">
        {groups.map((g) => {
          const Icon = GROUP_ICON[g];
          return (
            <section key={g}>
              <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <Icon className="h-3.5 w-3.5" /> {g}
              </h3>
              <div className="space-y-2">
                {LAYERS.filter((l) => l.group === g).map((l) => (
                  <LayerRow
                    key={l.id}
                    layer={l}
                    state={layers[l.id]}
                    onChange={(s) => onChange({ ...layers, [l.id]: s })}
                  >
                    {l.id === "circuits" && (
                      <CircuitExtras
                        enabled={layers.circuits.visible}
                        onlyUnburied={onlyUnburied}
                        onChange={onOnlyUnburiedChange}
                      />
                    )}
                  </LayerRow>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <footer className="border-t border-white/10 px-4 py-3 text-xs text-slate-400">
        Click anywhere for the ZIP&apos;s fire-tier and PSPS stats, or click a circuit line.
        {!basemapOk && <div className="mt-1 text-slate-500">Basemap unavailable, showing data layers only.</div>}
      </footer>
    </aside>
  );
}
