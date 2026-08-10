// ============================================================================
// SENTIO TRADE — WATCHLIST TABLE COMPONENT
// ============================================================================

"use client";

import type { LiveAssetState } from "@/lib/types";
import { useState, useEffect } from "react";
import { AssetTechnicalDetailModal } from "./AssetTechnicalDetailModal";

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
  const [timeframe, setTimeframe] = useState<string>("1m");
  const [selectedAsset, setSelectedAsset] = useState<LiveAssetState | null>(null);

  useEffect(() => {
    try {
      const storedUser = localStorage.getItem("sentio_user");
      const userId = storedUser ? JSON.parse(storedUser).id : "default";
      const savedTf = localStorage.getItem(`sentio_timeframe_${userId}`);
      if (savedTf) {
        setTimeframe(savedTf);
      }
    } catch (e) {
      console.warn("Failed to load user timeframe preference:", e);
    }
  }, []);

  const handleTimeframeChange = (newTf: string) => {
    setTimeframe(newTf);
    try {
      const storedUser = localStorage.getItem("sentio_user");
      const userId = storedUser ? JSON.parse(storedUser).id : "default";
      localStorage.setItem(`sentio_timeframe_${userId}`, newTf);
    } catch (e) {
      console.warn("Failed to save user timeframe preference:", e);
    }
  };

  return (
    <div className="glass-panel">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between border-b border-white/[0.07] pb-3">
        <h2 className="flex items-center gap-2 text-lg font-bold text-white">
          Market Radar (Crypto Spot)
        </h2>
        <div className="flex items-center gap-2.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Interval:
          </span>
          <select
            value={timeframe}
            onChange={(e) => handleTimeframeChange(e.target.value)}
            className="rounded border border-white/[0.08] bg-slate-950 px-2 py-1 text-xs font-bold text-cyan-400 outline-none transition hover:border-white/20 focus:border-cyan-500/50 cursor-pointer min-w-[70px]"
          >
            <option value="1m">1m</option>
            <option value="5m">5m</option>
            <option value="15m">15m</option>
            <option value="1h">1h</option>
            <option value="4h">4h</option>
            <option value="1d">1d</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-white/[0.07]">
              {[
                { label: "Asset / Symbol" },
                { label: "Price" },
                { label: "Volume Surge", tooltip: "Measures volume relative to 20-period average. Surge > 1.5x on rising price is bullish; surge on falling price is bearish." },
                { label: "RSI (14)", tooltip: "Relative Strength Index. <30 is oversold (bullish reversal indicator); >70 is overbought (bearish correction indicator)." },
                { label: "Trend (EMA)", tooltip: "Exponential Moving Average trend. Bullish when EMA 20 is above EMA 50; Bearish when EMA 20 is below EMA 50." },
                { label: "MACD", tooltip: "Moving Average Convergence Divergence. Bullish when MACD Line is above Signal Line; Bearish when MACD Line is below Signal Line." },
                { label: "Bollinger Bands", tooltip: "Measures volatility bands. Bullish breakout when price breaks above Upper Band; Bearish breakdown when price breaks below Lower Band." }
              ].map((h) => (
                <th key={h.label} className="px-3 py-2.5 text-left text-[0.72rem] font-bold uppercase text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <span>{h.label}</span>
                    {h.tooltip && (
                      <div className="group relative inline-block cursor-help text-slate-600 hover:text-slate-400">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="h-3 w-3">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 111.083.985l-.04.025m-.006 1.776l-.005-.008a.855.855 0 00-.518-.216m0 0a.75.75 0 100 1.5h.008a.75.75 0 00.502-.195m-1.09-3.924a1.875 1.875 0 113.75 0 1.875 1.875 0 01-3.75 0zM12 21a9 9 0 100-18 9 9 0 000 18z" />
                        </svg>
                        <div className="pointer-events-none absolute top-full left-1/2 z-50 mt-1.5 w-56 -translate-x-1/2 rounded-lg border border-white/[0.08] bg-slate-900 p-2.5 text-[10px] font-medium normal-case leading-normal text-slate-300 shadow-xl opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                          {h.tooltip}
                        </div>
                      </div>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {assets.map((a) => {
              const tfInfo = a.timeframes?.[timeframe];
              const displayVolume = tfInfo?.volume ?? a.volume;
              const displayRsi = tfInfo?.rsi14 ?? a.rsi;
              const displayControl = tfInfo?.buyerSellerControl ?? a.buyerSellerControl;

              return (
                <tr
                  key={a.symbol}
                  onClick={() => setSelectedAsset(a)}
                  className="group border-b border-white/[0.02] transition hover:bg-[rgba(20,27,41,0.95)] cursor-pointer"
                >
                  {/* Symbol */}
                  <td className="px-3 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-white/[0.08] text-[0.7rem] font-bold group-hover:bg-cyan-500/10 group-hover:text-cyan-400 group-hover:border group-hover:border-cyan-500/20 transition-all duration-300">
                        {a.symbol.substring(0, 2)}
                      </div>
                      <div>
                        <div className="font-bold text-white flex items-center gap-1.5">
                          <span>{a.symbol}</span>
                          <span className="text-[9px] font-bold text-cyan-400 opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 transition-all duration-300 bg-cyan-500/10 px-1.5 py-0.5 rounded border border-cyan-500/20">
                            Technicals →
                          </span>
                        </div>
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
                          parseFloat(displayVolume) > 2.0
                            ? "bg-gradient-to-r from-indigo-500 to-indigo-700 text-white shadow-[0_0_12px_rgba(99,102,241,0.4)]"
                            : "bg-white/[0.05] text-slate-400"
                        }`}
                      >
                        {displayVolume}
                      </span>
                      {displayControl && (
                        <span
                          className={`text-[0.68rem] font-bold ${
                            displayControl === "BUYERS"
                              ? "text-emerald-400"
                              : displayControl === "SELLERS"
                              ? "text-rose-400"
                              : "text-slate-500"
                          }`}
                        >
                          {displayControl === "BUYERS"
                            ? "Buyers in Control"
                            : displayControl === "SELLERS"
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
                        color: displayRsi < 35 ? "#10b981" : displayRsi > 65 ? "#f43f5e" : "#94a3b8",
                      }}
                    >
                      {displayRsi ?? "N/A"} {displayRsi && displayRsi < 35 ? "(Oversold)" : displayRsi && displayRsi > 65 ? "(Overbought)" : ""}
                    </span>
                  </td>

                  {/* Trend (EMA 20/50) */}
                  <td className="px-3 py-3">
                    {tfInfo?.ema20 && tfInfo?.ema50 ? (
                      <div className="flex flex-col gap-1">
                        <span
                          className={`w-max rounded px-2 py-0.5 text-[0.7rem] font-bold ${
                            tfInfo.ema20 >= tfInfo.ema50
                              ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-400"
                              : "bg-rose-500/10 border border-rose-500/30 text-rose-400"
                          }`}
                        >
                          {tfInfo.ema20 >= tfInfo.ema50 ? "▲ Bullish" : "▼ Bearish"}
                        </span>
                        <span className="text-[0.62rem] text-slate-500 font-mono">
                          20:{tfInfo.ema20.toFixed(2)} / 50:{tfInfo.ema50.toFixed(2)}
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-600 font-bold">—</span>
                    )}
                  </td>

                  {/* MACD */}
                  <td className="px-3 py-3">
                    {tfInfo?.macd ? (
                      <div className="flex flex-col gap-1 font-mono">
                        <div className="text-[11px] font-semibold text-slate-300">
                          {tfInfo.macd.macd.toFixed(2)} / {tfInfo.macd.signal.toFixed(2)}
                        </div>
                        <span
                          className={`w-max rounded px-1.5 py-0.5 text-[0.65rem] font-bold ${
                            tfInfo.macd.histogram >= 0
                              ? "bg-emerald-500/10 border border-emerald-500/20 text-emerald-400"
                              : "bg-rose-500/10 border border-rose-500/20 text-rose-400"
                          }`}
                        >
                          {tfInfo.macd.histogram >= 0 ? "+" : ""}{tfInfo.macd.histogram.toFixed(2)}
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-600 font-bold">—</span>
                    )}
                  </td>

                  {/* Bollinger Bands */}
                  <td className="px-3 py-3">
                    {tfInfo?.bb ? (
                      <div className="flex flex-col gap-1">
                        <span
                          className={`w-max rounded px-2 py-0.5 text-[0.68rem] font-bold ${
                            a.price >= tfInfo.bb.upper
                              ? "bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.25)] animate-pulse"
                              : a.price <= tfInfo.bb.lower
                              ? "bg-rose-500/15 border border-rose-500/40 text-rose-400 shadow-[0_0_10px_rgba(244,63,94,0.25)] animate-pulse"
                              : "bg-white/[0.03] border border-white/[0.05] text-slate-400"
                          }`}
                        >
                          {a.price >= tfInfo.bb.upper
                            ? "▲ Breakout"
                            : a.price <= tfInfo.bb.lower
                            ? "▼ Breakdown"
                            : "Inside Bands"}
                        </span>
                        <span className="text-[0.62rem] text-slate-500 font-mono">
                          [{tfInfo.bb.lower.toFixed(1)} - {tfInfo.bb.upper.toFixed(1)}]
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-600 font-bold">—</span>
                    )}
                  </td>




              </tr>
            )})}
          </tbody>
        </table>
      </div>

      {selectedAsset && (
        <AssetTechnicalDetailModal
          asset={assets.find((item) => item.symbol === selectedAsset.symbol) || selectedAsset}
          timeframe={timeframe}
          onClose={() => setSelectedAsset(null)}
        />
      )}
    </div>
  );
}
