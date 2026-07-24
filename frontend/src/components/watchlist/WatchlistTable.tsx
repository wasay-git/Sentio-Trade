// ============================================================================
// SENTIO TRADE — WATCHLIST TABLE COMPONENT
// ============================================================================

"use client";

import type { LiveAssetState, AssetClass } from "@/lib/types";
import { useState } from "react";

interface WatchlistTableProps {
  assets: LiveAssetState[];
  onCreateRule: (symbol: string) => void;
}

const FILTERS: { label: string; value: string }[] = [
  { label: "All Assets", value: "ALL" },
  { label: "Equities", value: "EQUITY" },
  { label: "Crypto", value: "CRYPTO" },
  { label: "Forex", value: "FOREX" },
  { label: "Commodities", value: "COMMODITY" },
];

export function WatchlistTable({ assets, onCreateRule }: WatchlistTableProps) {
  const [filter, setFilter] = useState("ALL");

  const filtered = filter === "ALL" ? assets : assets.filter((a) => a.assetClass === filter);

  return (
    <div className="glass-panel">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between border-b border-white/[0.07] pb-3">
        <h2 className="flex items-center gap-2 text-lg font-bold text-white">
          Market Radar
        </h2>
        <div className="flex gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                filter === f.value
                  ? "bg-cyan-500/20 text-cyan-400"
                  : "text-slate-500 hover:bg-white/[0.03] hover:text-white"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {filter === "CRYPTO" || filter === "FOREX" ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <h3 className="text-lg font-bold text-white mb-1">Coming Soon</h3>
          <p className="text-sm text-slate-400 max-w-sm">
            {filter === "CRYPTO" ? "Cryptocurrency" : "Foreign Exchange"} analytics and alert triggers are currently in development. Check out the Equities and Commodities markets.
          </p>
        </div>
      ) : (
        /* Table */
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-white/[0.07]">
                {["Asset / Symbol", "Price", "24h Change", "Volume Surge", "RSI (14)", "News Sentiment", "Key Zone", "Confluence Score", "Action"].map(
                  (h) => (
                    <th key={h} className="px-3 py-2.5 text-left text-[0.72rem] font-bold uppercase text-slate-500">
                      {h}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
            {filtered.map((a) => (
              <tr
                key={a.symbol}
                className="border-b border-white/[0.02] transition hover:bg-[rgba(20,27,41,0.95)]"
              >
                {/* Symbol */}
                <td className="px-3 py-3">
                  <div className="flex items-center gap-2">
                    <div className="flex h-7 w-7 items-center justify-center rounded-full bg-white/[0.08] text-[0.7rem] font-bold">
                      {a.symbol.substring(0, 2)}
                    </div>
                    <div>
                      <div className="font-bold text-white">{a.symbol}</div>
                      <div className="text-[0.72rem] text-slate-500">{a.name}</div>
                    </div>
                  </div>
                </td>

                {/* Price */}
                <td className={`px-3 py-3 font-mono font-bold ${a.change >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                  ${a.price.toLocaleString(undefined, { minimumFractionDigits: a.assetClass === "FOREX" ? 4 : 2 })}
                </td>

                {/* Change */}
                <td className={`px-3 py-3 font-mono font-bold ${a.change >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                  {a.change >= 0 ? "+" : ""}{a.change}%
                </td>

                {/* Volume */}
                <td className="px-3 py-3">
                  <span
                    className={`rounded px-2 py-1 text-[0.7rem] font-bold uppercase ${
                      parseFloat(a.volume) > 2.0
                        ? "bg-gradient-to-r from-red-500 to-red-700 text-white shadow-[0_0_12px_rgba(239,68,68,0.4)]"
                        : "bg-white/[0.05] text-slate-400"
                    }`}
                  >
                    {a.volume}
                  </span>
                </td>

                {/* RSI */}
                <td className="px-3 py-3">
                  <span
                    className="font-bold"
                    style={{
                      color: a.rsi < 35 ? "#10b981" : a.rsi > 65 ? "#f43f5e" : "#94a3b8",
                    }}
                  >
                    {a.rsi} {a.rsi < 35 ? "(Oversold)" : a.rsi > 65 ? "(Overbought)" : ""}
                  </span>
                </td>

                {/* Sentiment */}
                <td className="px-3 py-3">
                  <span
                    className={`rounded border px-2 py-1 text-[0.7rem] font-bold ${
                      a.sentiment > 0.6
                        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                        : a.sentiment < 0.4
                        ? "border-rose-500/30 bg-rose-500/10 text-rose-400"
                        : "border-white/[0.07] bg-white/[0.05] text-slate-400"
                    }`}
                  >
                    {(a.sentiment * 100).toFixed(0)}%{" "}
                    {a.sentiment > 0.6 ? "Bullish" : a.sentiment < 0.4 ? "Bearish" : "Neutral"}
                  </span>
                </td>

                {/* Zone */}
                <td className="px-3 py-3 text-[0.78rem] text-slate-500">{a.zone}</td>

                {/* Confluence Score */}
                <td className="px-3 py-3">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.08]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-emerald-500"
                        style={{ width: `${a.confluenceScore}%` }}
                      />
                    </div>
                    <span className="font-mono text-sm font-bold text-cyan-400">
                      {a.confluenceScore}
                    </span>
                  </div>
                </td>

                {/* Action */}
                <td className="px-3 py-3">
                  <button
                    onClick={() => onCreateRule(a.symbol)}
                    className="rounded-lg bg-gradient-to-r from-indigo-500 to-violet-500 px-3 py-1 text-xs font-bold text-white transition hover:-translate-y-0.5"
                  >
                    + Rule
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      )}
    </div>
  );
}
