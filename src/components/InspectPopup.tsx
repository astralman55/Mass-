import { CIRCUIT_STATUS } from "@/lib/layers";
import type { CircuitResult, InspectResult, PointResult } from "@/lib/inspect";

const tierBadge = (tier: 2 | 3 | null) =>
  tier === 3
    ? { text: "Tier 3 – Extreme", cls: "bg-red-500/20 text-red-300 ring-red-500/40" }
    : tier === 2
      ? { text: "Tier 2 – Elevated", cls: "bg-amber-500/20 text-amber-300 ring-amber-500/40" }
      : { text: "Not in HFTD", cls: "bg-slate-500/20 text-slate-300 ring-slate-500/40" };

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex items-center justify-between gap-3">
    <span className="text-slate-400">{label}</span>
    <span className="text-right font-medium">{children}</span>
  </div>
);

function PointBody({ r }: { r: PointResult }) {
  const badge = tierBadge(r.fireTier);
  return (
    <>
      <div>
        <div className="text-[11px] uppercase tracking-wide text-slate-400">Community</div>
        <div className="text-base font-semibold text-white">
          {r.zip?.name ?? "Outside SDG&E ZIP areas"}
          {r.zip && <span className="ml-2 text-xs font-normal text-slate-400">{r.zip.zip}</span>}
        </div>
      </div>
      <Row label="Fire threat here">
        <span className={`rounded-full px-2 py-0.5 text-xs ring-1 ${badge.cls}`}>{badge.text}</span>
      </Row>
      {r.inHighPain && (
        <div className="rounded-md bg-pink-500/15 px-2 py-1 text-xs font-medium text-pink-200 ring-1 ring-pink-500/40">
          High-Pain Zone: Tier 3 and shut off by PSPS
        </div>
      )}
      <Row label="PSPS shutoffs here">
        {r.pspsHere.length ? `${r.pspsHere.length} since 2021` : "None since 2021"}
      </Row>
      {r.pspsHere.length > 0 && (
        <div className="text-xs text-slate-400">{r.pspsHere.map((p) => p.start.slice(0, 7)).join(" · ")}</div>
      )}
      <Row label="SDG&amp;E territory">{r.inTerritory ? "Yes" : "No"}</Row>
      {r.zip && (
        <div className="space-y-1 rounded-md border border-white/10 bg-white/[0.03] p-2 text-xs">
          <div className="text-[11px] uppercase tracking-wide text-slate-500">ZIP {r.zip.zip} overall</div>
          <Row label="Tier 3 / Tier 2">
            {r.zip.tier3Pct}% / {r.zip.tier2Pct}%
          </Row>
          <Row label="PSPS events">
            {r.zip.pspsEvents} ({r.zip.pspsDays} event-days)
          </Row>
          <Row label="High-Pain share">{r.zip.highPainPct}%</Row>
        </div>
      )}
    </>
  );
}

function CircuitBody({ r }: { r: CircuitResult }) {
  const badge = tierBadge(r.fireTier);
  const st = CIRCUIT_STATUS[r.status];
  return (
    <>
      {r.sample && (
        <div className="rounded-md bg-amber-500/15 px-2 py-1 text-xs text-amber-200 ring-1 ring-amber-500/40">
          Sample line, not real SDG&amp;E data
        </div>
      )}
      <div>
        <div className="text-[11px] uppercase tracking-wide text-slate-400">Circuit</div>
        <div className="text-base font-semibold text-white">
          {r.id} <span className="ml-1 text-xs font-normal text-slate-400">{r.community}</span>
        </div>
      </div>
      <Row label="Status">
        <span style={{ color: st.color }}>{st.label}</span>
      </Row>
      <Row label="Fire threat">
        <span className={`rounded-full px-2 py-0.5 text-xs ring-1 ${badge.cls}`}>{badge.text}</span>
      </Row>
      <Row label="PSPS events crossing it">{r.pspsEvents}</Row>
    </>
  );
}

export default function InspectPopup({ result }: { result: InspectResult }) {
  return (
    <div className="space-y-2 text-[13px] text-slate-200">
      {result.kind === "circuit" ? <CircuitBody r={result} /> : <PointBody r={result} />}
      <div className="border-t border-white/10 pt-2 font-mono text-xs text-slate-400">
        {result.lat.toFixed(5)}, {result.lng.toFixed(5)}
      </div>
    </div>
  );
}
