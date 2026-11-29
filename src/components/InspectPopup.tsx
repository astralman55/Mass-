import type { InspectResult } from "@/lib/inspect";

const tierBadge = (tier: InspectResult["fireTier"]) =>
  tier === 3
    ? { text: "Tier 3 – Extreme", cls: "bg-red-500/20 text-red-300 ring-red-500/40" }
    : tier === 2
      ? { text: "Tier 2 – Elevated", cls: "bg-amber-500/20 text-amber-300 ring-amber-500/40" }
      : { text: "Not in HFTD", cls: "bg-slate-500/20 text-slate-300 ring-slate-500/40" };

export default function InspectPopup({ result }: { result: InspectResult }) {
  const badge = tierBadge(result.fireTier);
  return (
    <div className="space-y-2 text-[13px] text-slate-200">
      <div>
        <div className="text-[11px] uppercase tracking-wide text-slate-400">Community</div>
        <div className="text-base font-semibold text-white">
          {result.community ?? "Outside mapped communities"}
          {result.zip && <span className="ml-2 text-xs font-normal text-slate-400">{result.zip}</span>}
        </div>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-slate-400">Fire threat</span>
        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ring-1 ${badge.cls}`}>{badge.text}</span>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="text-slate-400">SDG&amp;E territory</span>
        <span className="font-medium">{result.inTerritory ? "Yes" : "No"}</span>
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2 font-mono text-xs text-slate-400">
        <span>{result.lat.toFixed(5)}, {result.lng.toFixed(5)}</span>
      </div>
    </div>
  );
}
