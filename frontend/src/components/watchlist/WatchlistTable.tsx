// ============================================================================
// SENTIO TRADE — WATCHLIST TABLE COMPONENT
// ============================================================================

"use client";

import type { LiveAssetState, AssetClass } from "@/lib/types";
import { useState } from "react";

interface WatchlistTableProps {
  assets: LiveAssetState[];
}

const FILTERS: { label: string; value: string }[] = [
  { label: "All Assets", value: "ALL" },
  { label: "Equities", value: "EQUITY" },
  { label: "Crypto", value: "CRYPTO" },
  { label: "Forex", value: "FOREX" },
  { label: "Commodities", value: "COMMODITY" },
];

export function WatchlistTable({ assets }: WatchlistTableProps) {
  return (
    <div className="glass-panel">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between border-b border-white/[0.07] pb-3">
        <h2 className="flex items-center gap-2 text-lg font-bold text-white">
          Market Radar (Crypto Spot)
        </h2>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-white/[0.07]">
              {["Asset / Symbol", "Price", "Volume Surge", "RSI (14)", "News Sentiment", "Confluence Score"].map(
                (h) => (
                  <th key={h} className="px-3 py-2.5 text-left text-[0.72rem] font-bold uppercase text-slate-500">
                    {h}
                  </th>
                )
              )}
            </tr>
          </thead>
          <tbody>
            {assets.map((a) => (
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
                <td className="px-3 py-3 font-mono font-bold text-white">
                  ${a.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </td>

                {/* Volume */}
                <td className="px-3 py-3">
                  <div className="flex flex-col gap-1.5">
                    <span
                      className={`w-max rounded px-2 py-1 text-[0.7rem] font-bold uppercase ${
                        parseFloat(a.volume) > 2.0
                          ? "bg-gradient-to-r from-indigo-500 to-indigo-700 text-white shadow-[0_0_12px_rgba(99,102,241,0.4)]"
                          : "bg-white/[0.05] text-slate-400"
                      }`}
                    >
                      {a.volume}
                    </span>
                    {a.buyerSellerControl && (
                      <span
                        className={`text-[0.68rem] font-bold ${
                          a.buyerSellerControl === "BUYERS"
                            ? "text-emerald-400"
                            : a.buyerSellerControl === "SELLERS"
                            ? "text-rose-400"
                            : "text-slate-500"
                        }`}
                      >
                        {a.buyerSellerControl === "BUYERS"
                          ? "Buyers in Control"
                          : a.buyerSellerControl === "SELLERS"
                          ? "Sellers in Control"
                          : "Neutral Flow"}
                      </span>
                    )}
                  </div>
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
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
