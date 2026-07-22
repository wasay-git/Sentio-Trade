// ============================================================================
// SENTIO TRADE — TICKER TAPE COMPONENT
// ============================================================================

"use client";

import type { LiveAssetState } from "@/lib/types";

interface TickerTapeProps {
  assets: LiveAssetState[];
}

export function TickerTape({ assets }: TickerTapeProps) {
  const items = assets.map((a) => (
    <div key={a.symbol} className="inline-flex items-center gap-2 font-mono text-sm">
      <span className="font-semibold text-slate-400">{a.symbol}</span>
      <span className="font-bold text-white">
        ${a.price.toLocaleString(undefined, { minimumFractionDigits: a.assetClass === "FOREX" ? 4 : 2 })}
      </span>
      <span className={a.change >= 0 ? "text-emerald-400" : "text-rose-400"}>
        {a.change >= 0 ? "▲" : "▼"} {Math.abs(a.change).toFixed(2)}%
      </span>
    </div>
  ));

  return (
    <div className="overflow-hidden whitespace-nowrap border-b border-white/[0.07] bg-[#05070c]/95 py-1.5">
      <div className="ticker-tape-track flex gap-8">
        {items}
        {items} {/* Duplicated for seamless scroll */}
      </div>
    </div>
  );
}
