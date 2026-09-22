// ============================================================================
// SENTIO TRADE — ASSET TECHNICAL DETAILS MODAL COMPONENT
// High-precision quantitative technical analysis terminal modal.
// Displays all 18 indicators & oscillators with authentic visual scales.
// ============================================================================

"use client";

import { useState } from "react";
import type { LiveAssetState } from "@/lib/types";
import { formatSymbol, getCoinFullName } from "@/lib/formatters";

interface AssetTechnicalDetailModalProps {
  asset: LiveAssetState;
  timeframe: string;
  onClose: () => void;
}

export function AssetTechnicalDetailModal({
  asset,
  timeframe,
  onClose,
}: AssetTechnicalDetailModalProps) {
  const tfInfo = asset.timeframes?.[timeframe];

  // Extract indicator values
  const price = asset.price;
  const rsi = tfInfo?.rsi14 ?? asset.rsi;
  const ema20 = tfInfo?.ema20 ?? null;
  const ema50 = tfInfo?.ema50 ?? null;
  const volumeSurge = tfInfo?.volume ?? asset.volume;
  const control = tfInfo?.buyerSellerControl ?? asset.buyerSellerControl;

  const macd = tfInfo?.macd || null;
  const bb = tfInfo?.bb || null;
  const stoch = tfInfo?.stoch || null;
  const cci = tfInfo?.cci ?? null;
  const adx = tfInfo?.adx ?? null;
  const ao = tfInfo?.ao ?? null;
  const momentum = tfInfo?.momentum ?? null;
  const stochRsi = tfInfo?.stochRsi || null;
  const williamsR = tfInfo?.williamsR ?? null;
  const ultimateOscillator = tfInfo?.ultimateOscillator ?? null;
  const ichimoku = tfInfo?.ichimoku || null;
  const vwma = tfInfo?.vwma ?? null;
  const hma = tfInfo?.hma ?? null;

  const smaValues = tfInfo?.sma || {};
  const emaValues = tfInfo?.ema || {};

  // Compute Quantitative Confluence Breakdown
  let bullishSignals = 0;
  let bearishSignals = 0;
  let neutralSignals = 0;
  let totalSignals = 0;

  // 1. RSI
  if (rsi !== null && rsi !== undefined) {
    totalSignals++;
    if (rsi < 35) bullishSignals++;
    else if (rsi > 65) bearishSignals++;
    else neutralSignals++;
  }
  // 2. EMA Crossover
  if (ema20 && ema50) {
    totalSignals++;
    if (ema20 >= ema50) bullishSignals++;
    else bearishSignals++;
  }
  // 3. MACD
  if (macd) {
    totalSignals++;
    if (macd.histogram > 0) bullishSignals++;
    else if (macd.histogram < 0) bearishSignals++;
    else neutralSignals++;
  }
  // 4. Bollinger Bands
  if (bb) {
    totalSignals++;
    if (price >= bb.upper) bullishSignals++;
    else if (price <= bb.lower) bearishSignals++;
    else neutralSignals++;
  }
  // 5. Stochastic
  if (stoch) {
    totalSignals++;
    if (stoch.k >= stoch.d) bullishSignals++;
    else bearishSignals++;
  }
  // 6. CCI
  if (cci !== null) {
    totalSignals++;
    if (cci < -100) bullishSignals++;
    else if (cci > 100) bearishSignals++;
    else neutralSignals++;
  }
  // 7. Awesome Oscillator
  if (ao !== null) {
    totalSignals++;
    if (ao > 0) bullishSignals++;
    else if (ao < 0) bearishSignals++;
    else neutralSignals++;
  }
  // 8. Momentum
  if (momentum !== null) {
    totalSignals++;
    if (momentum > 0) bullishSignals++;
    else if (momentum < 0) bearishSignals++;
    else neutralSignals++;
  }
  // 9. Williams %R
  if (williamsR !== null) {
    totalSignals++;
    if (williamsR <= -80) bullishSignals++;
    else if (williamsR >= -20) bearishSignals++;
    else neutralSignals++;
  }
  // 10. Ultimate Oscillator
  if (ultimateOscillator !== null) {
    totalSignals++;
    if (ultimateOscillator < 30) bullishSignals++;
    else if (ultimateOscillator > 70) bearishSignals++;
    else neutralSignals++;
  }
  // 11. Ichimoku
  if (ichimoku) {
    totalSignals++;
    if (price >= ichimoku.base) bullishSignals++;
    else bearishSignals++;
  }
  // 12. VWMA
  if (vwma !== null) {
    totalSignals++;
    if (price >= vwma) bullishSignals++;
    else bearishSignals++;
  }
  // 13. HMA
  if (hma !== null) {
    totalSignals++;
    if (price >= hma) bullishSignals++;
    else bearishSignals++;
  }

  const confluencePercentage = totalSignals > 0 ? Math.round((bullishSignals / totalSignals) * 100) : 50;

  // Active clue/explanation helper state
  const [activeClue, setActiveClue] = useState<string | null>(null);

  const toggleClue = (id: string) => {
    setActiveClue(activeClue === id ? null : id);
  };

  // Helper function to clamp percentages
  const clampPct = (val: number, min: number, max: number) => {
    return Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md transition-opacity duration-300">
      {/* Modal Container */}
      <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-white/[0.08] bg-[rgba(10,15,30,0.96)] p-6 shadow-2xl transition-all duration-300">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-slate-400 hover:text-white transition p-1.5 rounded-lg hover:bg-white/[0.05]"
          aria-label="Close modal"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="h-5 w-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Header Block */}
        <div className="mb-6 border-b border-white/[0.07] pb-4">
          {(() => {
            const fmt = formatSymbol(asset.symbol);
            return (
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400 text-lg font-bold border border-indigo-500/20">
                  {fmt.base.substring(0, 2)}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-black text-white">{fmt.pair}</h2>
                    {fmt.isFutures && (
                      <span className="rounded bg-cyan-500/10 border border-cyan-500/30 px-1.5 py-0.5 text-[9px] font-bold text-cyan-400 font-mono tracking-wide">
                        FUTURES
                      </span>
                    )}
                    <span className="text-[11px] px-2.5 py-0.5 rounded-md bg-white/[0.06] text-slate-300 font-mono font-bold uppercase tracking-wider">
                      {timeframe} interval
                    </span>
                  </div>
                  <p className="text-xs font-medium text-slate-400">{getCoinFullName(asset.symbol)}</p>
                </div>
              </div>
            );
          })()}

          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-white/[0.04]">
            <div className="rounded-lg bg-white/[0.02] border border-white/[0.04] p-2.5">
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Live Spot Price</span>
              <p className="text-lg font-black font-mono text-white mt-0.5">${price.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
            </div>
            <div className="rounded-lg bg-white/[0.02] border border-white/[0.04] p-2.5">
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">24h Change</span>
              <p className={`text-lg font-black font-mono flex items-center gap-1 mt-0.5 ${asset.change >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                {asset.change >= 0 ? "▲" : "▼"} {Math.abs(asset.change).toFixed(2)}%
              </p>
            </div>
            <div className="rounded-lg bg-white/[0.02] border border-white/[0.04] p-2.5">
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Volume Multiple</span>
              <p className="text-lg font-black font-mono text-indigo-400 mt-0.5">{(volumeSurge ?? "1.0").toString().replace(/x+$/i, "")}x</p>
            </div>
            <div className="rounded-lg bg-white/[0.02] border border-white/[0.04] p-2.5">
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Order Book Bias</span>
              <p className={`text-sm font-black mt-1.5 ${control === "BUYERS" ? "text-emerald-400" : control === "SELLERS" ? "text-rose-400" : "text-slate-400"}`}>
                {control === "BUYERS" ? "Buyers Dominant" : control === "SELLERS" ? "Sellers Dominant" : "Balanced Flow"}
              </p>
            </div>
          </div>
        </div>

        {/* Technical Confluence Matrix (Quantitative Breakdown) */}
        <div className="mb-6 rounded-xl border border-white/[0.07] bg-slate-900/60 p-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white uppercase tracking-wide">Technical Confluence Matrix</h3>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                  confluencePercentage >= 65 
                    ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30" 
                    : confluencePercentage >= 55 
                    ? "bg-teal-500/10 text-teal-300 border border-teal-500/30"
                    : confluencePercentage > 45 
                    ? "bg-slate-500/10 text-slate-300 border border-slate-500/30"
                    : confluencePercentage > 35 
                    ? "bg-orange-500/10 text-orange-400 border border-orange-500/30"
                    : "bg-rose-500/10 text-rose-400 border border-rose-500/30"
                }`}>
                  {confluencePercentage >= 65 ? "Strongly Bullish" : confluencePercentage >= 55 ? "Bullish Bias" : confluencePercentage > 45 ? "Neutral / Ranging" : confluencePercentage > 35 ? "Bearish Bias" : "Strongly Bearish"}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Multi-indicator quantitative synthesis evaluated across {totalSignals} active indicators.
              </p>
            </div>

            {/* Counts Breakdown */}
            <div className="flex items-center gap-2 text-xs font-mono">
              <span className="px-2.5 py-1 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 font-bold">
                ▲ {bullishSignals} Bullish
              </span>
              <span className="px-2.5 py-1 rounded bg-slate-800 border border-white/[0.06] text-slate-400 font-bold">
                ● {neutralSignals} Neutral
              </span>
              <span className="px-2.5 py-1 rounded bg-rose-500/10 border border-rose-500/20 text-rose-400 font-bold">
                ▼ {bearishSignals} Bearish
              </span>
            </div>
          </div>

          {/* Segmented Distribution Bar */}
          <div className="mt-3.5 space-y-1.5">
            <div className="h-2 w-full rounded-full bg-slate-950 overflow-hidden flex border border-white/[0.06]">
              <div 
                style={{ width: `${(bullishSignals / Math.max(1, totalSignals)) * 100}%` }} 
                className="bg-emerald-500 transition-all duration-500" 
                title={`${bullishSignals} Bullish`}
              />
              <div 
                style={{ width: `${(neutralSignals / Math.max(1, totalSignals)) * 100}%` }} 
                className="bg-slate-700 transition-all duration-500" 
                title={`${neutralSignals} Neutral`}
              />
              <div 
                style={{ width: `${(bearishSignals / Math.max(1, totalSignals)) * 100}%` }} 
                className="bg-rose-500 transition-all duration-500" 
                title={`${bearishSignals} Bearish`}
              />
            </div>
            <div className="flex justify-between text-[10px] font-mono text-slate-500">
              <span>0% Bullish</span>
              <span className="font-bold text-white">{confluencePercentage}% Net Bullish Score</span>
              <span>100% Bullish</span>
            </div>
          </div>
        </div>

        {/* Indicators Layout Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

          {/* COLUMN 1: OSCILLATORS & MOMENTUM */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-1.5">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">Oscillators & Momentum</h3>
              <span className="text-[10px] font-mono text-slate-500">Range: 0 to 100 / Centerline</span>
            </div>
            
            {/* 1. RSI */}
            <div className="rounded-xl border border-white/[0.06] bg-slate-900/40 p-3.5 hover:border-slate-700 transition">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-200">Relative Strength Index (RSI 14)</span>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-black font-mono ${rsi !== null && rsi < 30 ? "text-emerald-400" : rsi !== null && rsi > 70 ? "text-rose-400" : "text-slate-200"}`}>
                    {rsi !== null ? rsi.toFixed(1) : "—"}
                  </span>
                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded font-mono ${
                    rsi !== null && rsi < 30 ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30" :
                    rsi !== null && rsi > 70 ? "bg-rose-500/10 text-rose-400 border border-rose-500/30" :
                    "bg-slate-800 text-slate-400"
                  }`}>
                    {rsi !== null && rsi < 30 ? "OVERSOLD" : rsi !== null && rsi > 70 ? "OVERBOUGHT" : "NEUTRAL"}
                  </span>
                </div>
              </div>

              {/* Visual RSI Scale Track */}
              {rsi !== null && (
                <div className="my-2.5">
                  <div className="relative h-2 w-full rounded-full bg-slate-950 border border-white/[0.06] overflow-visible">
                    {/* Oversold zone highlight 0-30 */}
                    <div className="absolute left-0 top-0 bottom-0 w-[30%] bg-emerald-500/20 rounded-l-full" />
                    {/* Overbought zone highlight 70-100 */}
                    <div className="absolute right-0 top-0 bottom-0 w-[30%] bg-rose-500/20 rounded-r-full" />
                    {/* 30 & 70 mark lines */}
                    <div className="absolute left-[30%] top-[-2px] bottom-[-2px] w-[1px] bg-slate-600" />
                    <div className="absolute left-[70%] top-[-2px] bottom-[-2px] w-[1px] bg-slate-600" />
                    {/* Live indicator pip */}
                    <div 
                      className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3.5 w-3.5 rounded-full border-2 border-slate-950 shadow-md ${
                        rsi < 30 ? "bg-emerald-400" : rsi > 70 ? "bg-rose-400" : "bg-indigo-400"
                      }`}
                      style={{ left: `${Math.min(100, Math.max(0, rsi))}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[9px] font-mono text-slate-500 mt-1">
                    <span className="text-emerald-500/80">0 (Oversold &lt;30)</span>
                    <span className="text-slate-600">50</span>
                    <span className="text-rose-500/80">100 (Overbought &gt;70)</span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-white/[0.04]">
                <button onClick={() => toggleClue('rsi')} className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300">
                  {activeClue === 'rsi' ? "Hide formula" : "How it works?"}
                </button>
                <span className="text-[10px] font-semibold text-slate-400">
                  {rsi && rsi < 30 ? "Bullish reversal setup" : rsi && rsi > 70 ? "Overextended momentum" : "Stable momentum zone"}
                </span>
              </div>
              {activeClue === 'rsi' && (
                <div className="mt-2 text-[10px] leading-relaxed text-slate-300 bg-slate-950 p-2.5 rounded-lg border border-white/[0.08]">
                  Formula: RSI = 100 - (100 / (1 + RS)). Calculated over 14 bars. Values under 30 indicate sellers have exhausted momentum; values over 70 indicate high likelihood of mean reversion.
                </div>
              )}
            </div>

            {/* 2. Stochastic Oscillator */}
            <div className="rounded-xl border border-white/[0.06] bg-slate-900/40 p-3.5 hover:border-slate-700 transition">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-200">Stochastic Oscillator (%K / %D)</span>
                <div className="flex items-center gap-1.5 font-mono text-xs">
                  {stoch ? (
                    <>
                      <span className="text-cyan-400 font-bold">%K:{stoch.k}</span>
                      <span className="text-slate-500">/</span>
                      <span className="text-violet-400 font-bold">%D:{stoch.d}</span>
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ml-1 ${stoch.k >= stoch.d ? "bg-emerald-500/10 text-emerald-400" : "bg-rose-500/10 text-rose-400"}`}>
                        {stoch.k >= stoch.d ? "BULL CROSS" : "BEAR CROSS"}
                      </span>
                    </>
                  ) : <span className="text-slate-500">—</span>}
                </div>
              </div>

              {/* Stochastic Visual Meter */}
              {stoch && (
                <div className="my-2.5">
                  <div className="relative h-2 w-full rounded-full bg-slate-950 border border-white/[0.06]">
                    <div className="absolute left-0 top-0 bottom-0 w-[20%] bg-emerald-500/20 rounded-l-full" />
                    <div className="absolute right-0 top-0 bottom-0 w-[20%] bg-rose-500/20 rounded-r-full" />
                    {/* %K marker */}
                    <div 
                      className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3 w-3 rounded-full bg-cyan-400 border border-slate-950 shadow"
                      style={{ left: `${Math.min(100, Math.max(0, stoch.k))}%` }}
                      title={`%K: ${stoch.k}`}
                    />
                    {/* %D marker */}
                    <div 
                      className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3 w-3 rounded-full bg-violet-400 border border-slate-950 shadow"
                      style={{ left: `${Math.min(100, Math.max(0, stoch.d))}%` }}
                      title={`%D: ${stoch.d}`}
                    />
                  </div>
                  <div className="flex justify-between text-[9px] font-mono text-slate-500 mt-1">
                    <span>0 (Oversold &lt;20)</span>
                    <span className="text-cyan-400 font-bold">• %K Line</span>
                    <span className="text-violet-400 font-bold">• %D Signal</span>
                    <span>100 (Overbought &gt;80)</span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-white/[0.04]">
                <button onClick={() => toggleClue('stoch')} className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300">
                  {activeClue === 'stoch' ? "Hide formula" : "How it works?"}
                </button>
                <span className="text-[10px] font-semibold text-slate-400">
                  {stoch && stoch.k < 20 ? "Deep oversold territory" : stoch && stoch.k > 80 ? "Extreme overbought region" : "Standard trading cycle"}
                </span>
              </div>
              {activeClue === 'stoch' && (
                <div className="mt-2 text-[10px] leading-relaxed text-slate-300 bg-slate-950 p-2.5 rounded-lg border border-white/[0.08]">
                  Formula: %K = (Close - Lowest Low) / (Highest High - Lowest Low) * 100. %D is the 3-period SMA of %K. Bullish divergence forms when %K crosses above %D below the 20 mark.
                </div>
              )}
            </div>

            {/* 3. Stochastic RSI Fast */}
            <div className="rounded-xl border border-white/[0.06] bg-slate-900/40 p-3.5 hover:border-slate-700 transition">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-200">Stochastic RSI Fast</span>
                <div className="flex items-center gap-1.5 font-mono text-xs">
                  {stochRsi ? (
                    <>
                      <span className="text-cyan-400 font-bold">%K:{stochRsi.k}</span>
                      <span className="text-slate-500">/</span>
                      <span className="text-violet-400 font-bold">%D:{stochRsi.d}</span>
                    </>
                  ) : <span className="text-slate-500">—</span>}
                </div>
              </div>

              {stochRsi && (
                <div className="my-2.5">
                  <div className="relative h-2 w-full rounded-full bg-slate-950 border border-white/[0.06]">
                    <div 
                      className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-2.5 w-2.5 rounded-full bg-cyan-400"
                      style={{ left: `${Math.min(100, Math.max(0, stochRsi.k))}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[9px] font-mono text-slate-500 mt-1">
                    <span>Oversold &lt;20</span>
                    <span className="text-slate-300 font-bold">{stochRsi.k < 20 ? "Oversold Surge" : stochRsi.k > 80 ? "Exhaustion Zone" : "Trending"}</span>
                    <span>Overbought &gt;80</span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-white/[0.04]">
                <button onClick={() => toggleClue('stochrsi')} className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300">
                  {activeClue === 'stochrsi' ? "Hide formula" : "How it works?"}
                </button>
                <span className="text-[10px] font-semibold text-slate-400">
                  High sensitivity momentum oscillator
                </span>
              </div>
              {activeClue === 'stochrsi' && (
                <div className="mt-2 text-[10px] leading-relaxed text-slate-300 bg-slate-950 p-2.5 rounded-lg border border-white/[0.08]">
                  StochRSI computes the Stochastic formula on RSI values rather than closing prices. It identifies extreme inflection points faster than standard RSI.
                </div>
              )}
            </div>

            {/* 4. Commodity Channel Index (CCI) */}
            <div className="rounded-xl border border-white/[0.06] bg-slate-900/40 p-3.5 hover:border-slate-700 transition">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-200">Commodity Channel Index (CCI 20)</span>
                <span className={`text-xs font-black font-mono ${cci !== null && cci < -100 ? "text-emerald-400" : cci !== null && cci > 100 ? "text-rose-400" : "text-slate-200"}`}>
                  {cci !== null ? cci.toFixed(2) : "—"}
                </span>
              </div>

              {cci !== null && (
                <div className="my-2.5">
                  <div className="relative h-2 w-full rounded-full bg-slate-950 border border-white/[0.06]">
                    <div className="absolute left-1/2 top-0 bottom-0 w-[1px] bg-slate-700" />
                    <div 
                      className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3 w-3 rounded-full border border-slate-950 ${
                        cci < -100 ? "bg-emerald-400" : cci > 100 ? "bg-rose-400" : "bg-indigo-400"
                      }`}
                      style={{ left: `${clampPct(cci, -200, 200)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[9px] font-mono text-slate-500 mt-1">
                    <span className="text-emerald-400">-100 Oversold</span>
                    <span>0 Neutral</span>
                    <span className="text-rose-400">+100 Overbought</span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-white/[0.04]">
                <button onClick={() => toggleClue('cci')} className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300">
                  {activeClue === 'cci' ? "Hide formula" : "How it works?"}
                </button>
                <span className="text-[10px] font-semibold text-slate-400">
                  {cci && cci < -100 ? "Statistical mean-reversion buy" : cci && cci > 100 ? "Extended above standard deviation" : "In statistical equilibrium"}
                </span>
              </div>
              {activeClue === 'cci' && (
                <div className="mt-2 text-[10px] leading-relaxed text-slate-300 bg-slate-950 p-2.5 rounded-lg border border-white/[0.08]">
                  Measures the variation of price from its statistical mean. Readings beyond ±100 signify uncommon standard deviation extremes that frequently reverse.
                </div>
              )}
            </div>

            {/* 5. Average Directional Index (ADX) */}
            <div className="rounded-xl border border-white/[0.06] bg-slate-900/40 p-3.5 hover:border-slate-700 transition">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-200">ADX (Trend Strength Magnitude)</span>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-black font-mono ${adx !== null && adx >= 25 ? "text-cyan-400" : "text-slate-400"}`}>
                    {adx !== null ? adx.toFixed(1) : "—"}
                  </span>
                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded font-mono ${
                    adx !== null && adx >= 25 ? "bg-cyan-500/10 text-cyan-400 border border-cyan-500/30" : "bg-slate-800 text-slate-500"
                  }`}>
                    {adx !== null && adx >= 25 ? "TRENDING" : "RANGING"}
                  </span>
                </div>
              </div>

              {adx !== null && (
                <div className="my-2.5">
                  <div className="relative h-2 w-full rounded-full bg-slate-950 border border-white/[0.06] overflow-hidden">
                    <div 
                      className={`h-full transition-all duration-300 ${
                        adx >= 40 ? "bg-emerald-400" : adx >= 25 ? "bg-cyan-400" : "bg-slate-600"
                      }`}
                      style={{ width: `${Math.min(100, (adx / 60) * 100)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[9px] font-mono text-slate-500 mt-1">
                    <span>0 (Flat)</span>
                    <span className="text-cyan-400 font-bold">25 Trend Threshold</span>
                    <span>60 (Strongest)</span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-white/[0.04]">
                <button onClick={() => toggleClue('adx')} className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300">
                  {activeClue === 'adx' ? "Hide formula" : "How it works?"}
                </button>
                <span className="text-[10px] font-semibold text-slate-400">
                  {adx && adx >= 25 ? "Trend strength is confirmed" : "Low directional conviction (range)"}
                </span>
              </div>
              {activeClue === 'adx' && (
                <div className="mt-2 text-[10px] leading-relaxed text-slate-300 bg-slate-950 p-2.5 rounded-lg border border-white/[0.08]">
                  ADX evaluates trend velocity regardless of direction. Values above 25 confirm momentum trades; values below 20 indicate choppy consolidation.
                </div>
              )}
            </div>

            {/* 6. Awesome Oscillator (AO) */}
            <div className="rounded-xl border border-white/[0.06] bg-slate-900/40 p-3.5 hover:border-slate-700 transition">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-200">Awesome Oscillator (AO 5/34)</span>
                <span className={`text-xs font-black font-mono ${ao !== null && ao >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                  {ao !== null ? `${ao >= 0 ? "+" : ""}${ao.toFixed(4)}` : "—"}
                </span>
              </div>

              {ao !== null && (
                <div className="my-2.5">
                  <div className="relative h-2 w-full rounded-full bg-slate-950 border border-white/[0.06]">
                    <div className="absolute left-1/2 top-0 bottom-0 w-[1px] bg-slate-600" />
                    <div 
                      className={`absolute top-0 bottom-0 rounded ${ao >= 0 ? "bg-emerald-400 left-1/2" : "bg-rose-400 right-1/2"}`}
                      style={{ width: `${Math.min(50, Math.abs(ao) * 200)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[9px] font-mono text-slate-500 mt-1">
                    <span className="text-rose-400">- Bearish Wave</span>
                    <span>0 Axis</span>
                    <span className="text-emerald-400">+ Bullish Wave</span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-white/[0.04]">
                <button onClick={() => toggleClue('ao')} className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300">
                  {activeClue === 'ao' ? "Hide formula" : "How it works?"}
                </button>
                <span className="text-[10px] font-semibold text-slate-400 font-mono">
                  {ao && ao >= 0 ? "Positive momentum flow" : "Negative momentum flow"}
                </span>
              </div>
              {activeClue === 'ao' && (
                <div className="mt-2 text-[10px] leading-relaxed text-slate-300 bg-slate-950 p-2.5 rounded-lg border border-white/[0.08]">
                  Compares 5-period SMA against 34-period SMA of median prices. Green crossovers above 0 indicate bullish acceleration.
                </div>
              )}
            </div>

            {/* 7. Williams %R */}
            <div className="rounded-xl border border-white/[0.06] bg-slate-900/40 p-3.5 hover:border-slate-700 transition">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-200">Williams %R (14)</span>
                <span className={`text-xs font-black font-mono ${williamsR !== null && williamsR <= -80 ? "text-emerald-400" : williamsR !== null && williamsR >= -20 ? "text-rose-400" : "text-slate-200"}`}>
                  {williamsR !== null ? williamsR.toFixed(1) : "—"}
                </span>
              </div>

              {williamsR !== null && (
                <div className="my-2.5">
                  <div className="relative h-2 w-full rounded-full bg-slate-950 border border-white/[0.06]">
                    <div className="absolute left-0 top-0 bottom-0 w-[20%] bg-emerald-500/20 rounded-l-full" />
                    <div className="absolute right-0 top-0 bottom-0 w-[20%] bg-rose-500/20 rounded-r-full" />
                    <div 
                      className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-3 w-3 rounded-full border border-slate-950 ${
                        williamsR <= -80 ? "bg-emerald-400" : williamsR >= -20 ? "bg-rose-400" : "bg-indigo-400"
                      }`}
                      style={{ left: `${Math.min(100, Math.max(0, williamsR + 100))}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[9px] font-mono text-slate-500 mt-1">
                    <span className="text-emerald-400">-100 (Oversold &lt;-80)</span>
                    <span className="text-rose-400">0 (Overbought &gt;-20)</span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-white/[0.04]">
                <button onClick={() => toggleClue('williams')} className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300">
                  {activeClue === 'williams' ? "Hide formula" : "How it works?"}
                </button>
                <span className="text-[10px] font-semibold text-slate-400">
                  {williamsR && williamsR <= -80 ? "Oversold bounce zone" : williamsR && williamsR >= -20 ? "Distribution zone" : "Mid-range"}
                </span>
              </div>
              {activeClue === 'williams' && (
                <div className="mt-2 text-[10px] leading-relaxed text-slate-300 bg-slate-950 p-2.5 rounded-lg border border-white/[0.08]">
                  Scales 0 to -100. Measures the close relative to the high-low range. Under -80 denotes oversold buying opportunity.
                </div>
              )}
            </div>

            {/* 8. Ultimate Oscillator */}
            <div className="rounded-xl border border-white/[0.06] bg-slate-900/40 p-3.5 hover:border-slate-700 transition">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-200">Ultimate Oscillator (7/14/28)</span>
                <span className={`text-xs font-black font-mono ${ultimateOscillator !== null && ultimateOscillator < 30 ? "text-emerald-400" : ultimateOscillator !== null && ultimateOscillator > 70 ? "text-rose-400" : "text-slate-200"}`}>
                  {ultimateOscillator !== null ? ultimateOscillator.toFixed(1) : "—"}
                </span>
              </div>

              {ultimateOscillator !== null && (
                <div className="my-2.5">
                  <div className="relative h-2 w-full rounded-full bg-slate-950 border border-white/[0.06]">
                    <div 
                      className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-2.5 w-2.5 rounded-full ${
                        ultimateOscillator < 30 ? "bg-emerald-400" : ultimateOscillator > 70 ? "bg-rose-400" : "bg-indigo-400"
                      }`}
                      style={{ left: `${Math.min(100, Math.max(0, ultimateOscillator))}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[9px] font-mono text-slate-500 mt-1">
                    <span className="text-emerald-400">&lt;30 Oversold</span>
                    <span>50</span>
                    <span className="text-rose-400">&gt;70 Overbought</span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-white/[0.04]">
                <button onClick={() => toggleClue('uo')} className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300">
                  {activeClue === 'uo' ? "Hide formula" : "How it works?"}
                </button>
                <span className="text-[10px] font-semibold text-slate-400">
                  Multi-period divergence filter
                </span>
              </div>
              {activeClue === 'uo' && (
                <div className="mt-2 text-[10px] leading-relaxed text-slate-300 bg-slate-950 p-2.5 rounded-lg border border-white/[0.08]">
                  Combines three timeframes (7, 14, 28) to eliminate false single-timeframe spikes.
                </div>
              )}
            </div>

          </div>

          {/* COLUMN 2: TREND, VOLATILITY & MOVING AVERAGES */}
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-white/[0.07] pb-1.5">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-400">Trend & Price Envelopes</h3>
              <span className="text-[10px] font-mono text-slate-500">Channels & Moving Averages</span>
            </div>

            {/* 1. Bollinger Bands Price Channel */}
            <div className="rounded-xl border border-white/[0.06] bg-slate-900/40 p-3.5 hover:border-slate-700 transition">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-200">Bollinger Bands Channel (20, 2)</span>
                {bb && (
                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded font-mono ${
                    price >= bb.upper 
                      ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30" 
                      : price <= bb.lower 
                      ? "bg-rose-500/10 text-rose-400 border border-rose-500/30" 
                      : "bg-slate-800 text-slate-300"
                  }`}>
                    {price >= bb.upper ? "UPPER BREAKOUT" : price <= bb.lower ? "LOWER BREAKDOWN" : "INSIDE ENVELOPE"}
                  </span>
                )}
              </div>

              {/* Bollinger Channel Visual Range */}
              {bb && (
                <div className="my-2.5">
                  <div className="relative h-3 w-full rounded-lg bg-slate-950 border border-white/[0.08] overflow-visible">
                    {/* Mid SMA marker */}
                    <div className="absolute left-1/2 top-0 bottom-0 w-[1px] bg-slate-700 dashed" />
                    {/* Price position marker */}
                    <div 
                      className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-4 w-4 rounded-full border-2 border-slate-950 shadow-md flex items-center justify-center ${
                        price >= bb.upper ? "bg-emerald-400 ring-2 ring-emerald-500/30" : price <= bb.lower ? "bg-rose-400 ring-2 ring-rose-500/30" : "bg-cyan-400"
                      }`}
                      style={{ left: `${Math.min(100, Math.max(0, ((price - bb.lower) / Math.max(0.001, bb.upper - bb.lower)) * 100))}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[9px] font-mono text-slate-400 mt-1.5">
                    <span>Lower: ${bb.lower.toFixed(2)}</span>
                    <span className="text-slate-500">SMA: ${((bb.lower + bb.upper) / 2).toFixed(2)}</span>
                    <span>Upper: ${bb.upper.toFixed(2)}</span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-white/[0.04]">
                <button onClick={() => toggleClue('bb')} className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300">
                  {activeClue === 'bb' ? "Hide formula" : "How it works?"}
                </button>
                <span className="text-[10px] font-semibold text-slate-400 font-mono">
                  {bb && price >= bb.upper ? "Volatile bullish expansion" : bb && price <= bb.lower ? "Volatile downward expansion" : "Consolidating within standard dev"}
                </span>
              </div>
              {activeClue === 'bb' && (
                <div className="mt-2 text-[10px] leading-relaxed text-slate-300 bg-slate-950 p-2.5 rounded-lg border border-white/[0.08]">
                  Plots standard deviation bounds around a 20-day SMA. Breaking outside the upper band confirms high-volume volatility breakouts.
                </div>
              )}
            </div>

            {/* 2. MACD Momentum */}
            <div className="rounded-xl border border-white/[0.06] bg-slate-900/40 p-3.5 hover:border-slate-700 transition">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-200">MACD (12, 26, 9)</span>
                <div className="flex items-center gap-2 font-mono text-xs">
                  {macd ? (
                    <>
                      <span className="text-slate-300">M:{macd.macd.toFixed(2)}</span>
                      <span className="text-slate-500">/</span>
                      <span className="text-indigo-400">S:{macd.signal.toFixed(2)}</span>
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${macd.histogram >= 0 ? "bg-emerald-500/10 text-emerald-400" : "bg-rose-500/10 text-rose-400"}`}>
                        {macd.histogram >= 0 ? "+" : ""}{macd.histogram.toFixed(2)}
                      </span>
                    </>
                  ) : <span className="text-slate-500">—</span>}
                </div>
              </div>

              {/* Zero-Centered Momentum Bar */}
              {macd && (
                <div className="my-2.5">
                  <div className="relative h-2 w-full rounded-full bg-slate-950 border border-white/[0.06]">
                    <div className="absolute left-1/2 top-0 bottom-0 w-[1px] bg-slate-600" />
                    <div 
                      className={`absolute top-0 bottom-0 rounded ${macd.histogram >= 0 ? "bg-emerald-400 left-1/2" : "bg-rose-400 right-1/2"}`}
                      style={{ width: `${Math.min(50, Math.abs(macd.histogram) * 15)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[9px] font-mono text-slate-500 mt-1">
                    <span className="text-rose-400">Bearish Histogram</span>
                    <span>0.00 Axis</span>
                    <span className="text-emerald-400">Bullish Histogram</span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-white/[0.04]">
                <button onClick={() => toggleClue('macd')} className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300">
                  {activeClue === 'macd' ? "Hide formula" : "How it works?"}
                </button>
                <span className="text-[10px] font-semibold text-slate-400">
                  {macd && macd.histogram >= 0 ? "Bullish trend divergence" : "Bearish trend divergence"}
                </span>
              </div>
              {activeClue === 'macd' && (
                <div className="mt-2 text-[10px] leading-relaxed text-slate-300 bg-slate-950 p-2.5 rounded-lg border border-white/[0.08]">
                  Difference between the 12 EMA and 26 EMA. Histogram reflects the distance to the 9 EMA signal line.
                </div>
              )}
            </div>

            {/* 3. EMA 20/50 Crossover Trend */}
            <div className="rounded-xl border border-white/[0.06] bg-slate-900/40 p-3.5 hover:border-slate-700 transition">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-200">EMA Trend Alignment (20 / 50)</span>
                {ema20 && ema50 ? (
                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded font-mono ${
                    ema20 >= ema50 ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30" : "bg-rose-500/10 text-rose-400 border border-rose-500/30"
                  }`}>
                    {ema20 >= ema50 ? "▲ GOLDEN ALIGNMENT" : "▼ BEARISH SPREAD"}
                  </span>
                ) : <span className="text-slate-500">—</span>}
              </div>

              {ema20 && ema50 && (
                <div className="grid grid-cols-2 gap-2 my-2 font-mono text-xs">
                  <div className="p-2 rounded bg-slate-950 border border-white/[0.04]">
                    <span className="text-[9px] text-slate-500 uppercase block">Fast EMA (20)</span>
                    <span className="text-white font-bold">${ema20.toFixed(2)}</span>
                  </div>
                  <div className="p-2 rounded bg-slate-950 border border-white/[0.04]">
                    <span className="text-[9px] text-slate-500 uppercase block">Slow EMA (50)</span>
                    <span className="text-white font-bold">${ema50.toFixed(2)}</span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between mt-1 pt-1.5 border-t border-white/[0.04]">
                <button onClick={() => toggleClue('ema')} className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300">
                  {activeClue === 'ema' ? "Hide formula" : "How it works?"}
                </button>
                <span className="text-[10px] font-semibold text-slate-400">
                  {ema20 && ema50 && ema20 >= ema50 ? "Short-term trend leads above medium-term" : "Short-term trend lagged below medium-term"}
                </span>
              </div>
              {activeClue === 'ema' && (
                <div className="mt-2 text-[10px] leading-relaxed text-slate-300 bg-slate-950 p-2.5 rounded-lg border border-white/[0.08]">
                  Exponential moving averages apply extra weight to recent bars. Bullish bias confirmed when EMA 20 trades continuously above EMA 50.
                </div>
              )}
            </div>

            {/* 4. Ichimoku Cloud Base Line */}
            <div className="rounded-xl border border-white/[0.06] bg-slate-900/40 p-3.5 hover:border-slate-700 transition">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-200">Ichimoku Base Line (Kijun-Sen)</span>
                <span className={`text-[9px] font-bold px-2 py-0.5 rounded font-mono ${
                  ichimoku && price >= ichimoku.base ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30" : "bg-rose-500/10 text-rose-400 border border-rose-500/30"
                }`}>
                  {ichimoku && price >= ichimoku.base ? "PRICE > BASE LINE" : "PRICE < BASE LINE"}
                </span>
              </div>

              {ichimoku && (
                <div className="flex items-center justify-between text-xs font-mono my-2 p-2 rounded bg-slate-950 border border-white/[0.04]">
                  <div>
                    <span className="text-[9px] text-slate-500 block">Kijun-Sen (26 Midpoint)</span>
                    <span className="text-white font-bold">${ichimoku.base.toFixed(2)}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[9px] text-slate-500 block">Delta from Price</span>
                    <span className={`font-bold ${price >= ichimoku.base ? "text-emerald-400" : "text-rose-400"}`}>
                      {price >= ichimoku.base ? "+" : ""}{(((price - ichimoku.base) / ichimoku.base) * 100).toFixed(2)}%
                    </span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between mt-1 pt-1.5 border-t border-white/[0.04]">
                <button onClick={() => toggleClue('ichimoku')} className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300">
                  {activeClue === 'ichimoku' ? "Hide formula" : "How it works?"}
                </button>
                <span className="text-[10px] font-semibold text-slate-400">
                  Macro equilibrium confirmation
                </span>
              </div>
              {activeClue === 'ichimoku' && (
                <div className="mt-2 text-[10px] leading-relaxed text-slate-300 bg-slate-950 p-2.5 rounded-lg border border-white/[0.08]">
                  The 26-period high/low midpoint. Price staying above Kijun-Sen establishes institutional trend support.
                </div>
              )}
            </div>

            {/* 5. VWMA & HMA */}
            <div className="rounded-xl border border-white/[0.06] bg-slate-900/40 p-3.5 hover:border-slate-700 transition">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-200">Volume-Weighted & Hull Averages</span>
                <span className="text-[10px] font-mono text-slate-500">Volume & Zero-Lag</span>
              </div>

              <div className="grid grid-cols-2 gap-2 my-2 font-mono text-xs">
                <div className="p-2 rounded bg-slate-950 border border-white/[0.04]">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] text-slate-500 uppercase">VWMA (20)</span>
                    <span className={`text-[8px] font-bold px-1 rounded ${vwma && price >= vwma ? "text-emerald-400 bg-emerald-500/10" : "text-rose-400 bg-rose-500/10"}`}>
                      {vwma && price >= vwma ? "BULL" : "BEAR"}
                    </span>
                  </div>
                  <span className="text-white font-bold block mt-0.5">{vwma ? `$${vwma.toFixed(2)}` : "—"}</span>
                </div>
                <div className="p-2 rounded bg-slate-950 border border-white/[0.04]">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] text-slate-500 uppercase">HMA (9)</span>
                    <span className={`text-[8px] font-bold px-1 rounded ${hma && price >= hma ? "text-emerald-400 bg-emerald-500/10" : "text-rose-400 bg-rose-500/10"}`}>
                      {hma && price >= hma ? "BULL" : "BEAR"}
                    </span>
                  </div>
                  <span className="text-white font-bold block mt-0.5">{hma ? `$${hma.toFixed(2)}` : "—"}</span>
                </div>
              </div>

              <div className="flex items-center justify-between mt-1 pt-1.5 border-t border-white/[0.04]">
                <button onClick={() => toggleClue('vwma')} className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300">
                  {activeClue === 'vwma' ? "Hide formula" : "How it works?"}
                </button>
                <span className="text-[10px] font-semibold text-slate-400">
                  Weights volume-dense price action
                </span>
              </div>
              {activeClue === 'vwma' && (
                <div className="mt-2 text-[10px] leading-relaxed text-slate-300 bg-slate-950 p-2.5 rounded-lg border border-white/[0.08]">
                  VWMA weights price by volume volume spikes. HMA (Hull Moving Average) reduces lag while maintaining maximum smoothness.
                </div>
              )}
            </div>

            {/* 6. Moving Average Confluence Ladder */}
            <div className="rounded-xl border border-white/[0.06] bg-slate-900/40 p-3.5 hover:border-slate-700 transition">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-200">Moving Average Confluence Ladder</span>
                <span className="text-[10px] font-mono text-slate-400">Position vs Benchmarks</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-[11px] font-mono border-collapse">
                  <thead>
                    <tr className="border-b border-white/[0.06] text-slate-500 text-[9px] uppercase">
                      <th className="py-1">Period</th>
                      <th className="py-1">SMA Price</th>
                      <th className="py-1">EMA Price</th>
                      <th className="py-1 text-right">Alignment</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[10, 20, 50, 100, 200].map((period) => {
                      const smaVal = smaValues[period];
                      const emaVal = emaValues[period];
                      const isBull = emaVal ? price >= emaVal : smaVal ? price >= smaVal : true;
                      return (
                        <tr key={period} className="border-b border-white/[0.02] text-slate-300 hover:bg-white/[0.02]">
                          <td className="py-1.5 font-bold text-indigo-400">MA {period}</td>
                          <td className="py-1.5">{smaVal ? `$${smaVal.toLocaleString(undefined, { minimumFractionDigits: 2 })}` : "—"}</td>
                          <td className="py-1.5">{emaVal ? `$${emaVal.toLocaleString(undefined, { minimumFractionDigits: 2 })}` : "—"}</td>
                          <td className="py-1.5 text-right">
                            <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold ${
                              isBull ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                            }`}>
                              {isBull ? "ABOVE" : "BELOW"}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
