// ============================================================================
// SENTIO TRADE — WATCHLIST TABLE COMPONENT
// ============================================================================

"use client";

import type { LiveAssetState } from "@/lib/types";
import { useState, useEffect } from "react";
import { AssetTechnicalDetailModal } from "./AssetTechnicalDetailModal";
import { formatSymbol, getCoinFullName } from "@/lib/formatters";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";

interface WatchlistTableProps {
  assets: LiveAssetState[];
  isLoading?: boolean;
}

const FILTERS: { label: string; value: string }[] = [
  { label: "All Assets", value: "ALL" },
  { label: "Equities", value: "EQUITY" },
  { label: "Crypto", value: "CRYPTO" },
  { label: "Forex", value: "FOREX" },
  { label: "Commodities", value: "COMMODITY" },
];

export function WatchlistTable({ assets, isLoading }: WatchlistTableProps) {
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
          Market Radar
        </h2>
        <div className="flex items-center gap-2.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Interval:
          </span>
          <select
            value={timeframe}
            onChange={(e) => handleTimeframeChange(e.target.value)}
            className="rounded border border-white/[0.08] bg-slate-950 px-2 py-1 text-xs font-bold text-indigo-400 outline-none transition hover:border-white/20 focus:border-indigo-500/50 cursor-pointer min-w-[70px]"
          >
            <option value="1m">1m</option>
            <option value="5m">5m</option>
            <option value="15m">15m</option>
            <option value="30m">30m</option>
            <option value="1h">1h</option>
            <option value="2h">2h</option>
            <option value="4h">4h</option>
            <option value="1d">1d</option>
            <option value="1w">1w</option>
            <option value="1M">1M</option>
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
                { label: "Actions" }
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
            {assets.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-16 text-center">
                  <LoadingSpinner size="md" label="Connecting to Binance WebSocket stream..." />
                </td>
              </tr>
            ) : (
              assets.map((a) => {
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
                    {(() => {
                      const fmt = formatSymbol(a.symbol);
                      return (
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-white/[0.08] text-[0.7rem] font-bold group-hover:bg-indigo-500/10 group-hover:text-indigo-400 group-hover:border group-hover:border-indigo-500/20 transition-all duration-300">
                            {fmt.base.substring(0, 2)}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5 font-bold text-white">
                              <span>{fmt.pair}</span>
                              {fmt.isFutures && (
                                <span className="rounded bg-cyan-500/10 border border-cyan-500/30 px-1 py-0.5 text-[7px] font-bold text-cyan-400 font-mono tracking-wide">
                                  FUTURES
                                </span>
                              )}
                            </div>
                            <div className="text-[0.72rem] text-slate-400 font-medium">{getCoinFullName(a.symbol)}</div>
                          </div>
                        </div>
                      );
                    })()}
                  </td>

                  {/* Price */}
                  <td className="px-3 py-3 font-mono font-bold text-white">
                    ${a.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>

                  {/* Volume */}
                  <td className="px-3 py-3">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[0.7rem] font-bold font-mono ${
                            parseFloat(displayVolume) >= 2.0
                              ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30"
                              : "bg-white/[0.04] text-slate-400"
                          }`}
                        >
                          {(displayVolume ?? "1.0").toString().replace(/x+$/i, "")}x
                        </span>
                        {/* Micro Volume Bar */}
                        <div className="w-12 h-1.5 bg-slate-900 rounded-full overflow-hidden border border-white/[0.06] hidden sm:block">
                          <div 
                            className={`h-full rounded-full ${parseFloat(displayVolume) >= 2.0 ? "bg-indigo-400" : "bg-slate-600"}`}
                            style={{ width: `${Math.min(100, (parseFloat(displayVolume) / 3) * 100)}%` }}
                          />
                        </div>
                      </div>
                      {displayControl && (
                        <span
                          className={`text-[0.68rem] font-bold flex items-center gap-1 ${
                            displayControl === "BUYERS"
                              ? "text-emerald-400"
                              : displayControl === "SELLERS"
                              ? "text-rose-400"
                              : "text-slate-500"
                          }`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${displayControl === "BUYERS" ? "bg-emerald-400" : displayControl === "SELLERS" ? "bg-rose-400" : "bg-slate-500"}`} />
                          {displayControl === "BUYERS"
                            ? "Buyers Dominant"
                            : displayControl === "SELLERS"
                            ? "Sellers Dominant"
                            : "Neutral Flow"}
                        </span>
                      )}
                    </div>
                  </td>

                  {/* RSI (Enhanced Precision Scale) */}
                  <td className="px-3 py-3">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <span
                          className="font-mono font-bold text-xs"
                          style={{
                            color: displayRsi < 35 ? "#34d399" : displayRsi > 65 ? "#fb7185" : "#94a3b8",
                          }}
                        >
                          {displayRsi ? displayRsi.toFixed(1) : "—"}
                        </span>
                        <span
                          className={`text-[9px] font-bold px-1 rounded font-mono ${
                            displayRsi < 35
                              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                              : displayRsi > 65
                              ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                              : "text-slate-500"
                          }`}
                        >
                          {displayRsi < 35 ? "OVERSOLD" : displayRsi > 65 ? "OVERBOUGHT" : "MID"}
                        </span>
                      </div>
                      {/* Micro Range Meter */}
                      {displayRsi && (
                        <div className="relative w-20 h-1 rounded-full bg-slate-900 border border-white/[0.06] overflow-visible">
                          <div className="absolute left-0 top-0 bottom-0 w-[30%] bg-emerald-500/30 rounded-l-full" />
                          <div className="absolute right-0 top-0 bottom-0 w-[30%] bg-rose-500/30 rounded-r-full" />
                          <div 
                            className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-2 w-2 rounded-full border border-slate-950 ${
                              displayRsi < 35 ? "bg-emerald-400" : displayRsi > 65 ? "bg-rose-400" : "bg-slate-300"
                            }`}
                            style={{ left: `${Math.min(100, Math.max(0, displayRsi))}%` }}
                          />
                        </div>
                      )}
                    </div>
                  </td>

                  {/* Trend (EMA 20/50) */}
                  <td className="px-3 py-3">
                    {tfInfo?.ema20 && tfInfo?.ema50 ? (
                      <div className="flex flex-col gap-1">
                        <span
                          className={`w-max rounded px-2 py-0.5 text-[0.7rem] font-bold font-mono flex items-center gap-1 ${
                            tfInfo.ema20 >= tfInfo.ema50
                              ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-400"
                              : "bg-rose-500/10 border border-rose-500/30 text-rose-400"
                          }`}
                        >
                          {tfInfo.ema20 >= tfInfo.ema50 ? "▲ BULLISH" : "▼ BEARISH"}
                        </span>
                        <span className="text-[0.62rem] text-slate-500 font-mono">
                          20:${tfInfo.ema20.toFixed(1)} / 50:${tfInfo.ema50.toFixed(1)}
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

                  {/* Actions */}
                  <td className="px-3 py-3">
                    <span className="text-xs font-bold text-indigo-400 group-hover:text-indigo-300 transition duration-300 flex items-center gap-1">
                      <span>Technicals</span>
                      <span className="transform group-hover:translate-x-1 transition-transform duration-300">→</span>
                    </span>
                  </td>




              </tr>
            )})
          )}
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
