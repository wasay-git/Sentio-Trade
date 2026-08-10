// ============================================================================
// SENTIO TRADE — ASSET TECHNICAL DETAILS MODAL COMPONENT
// Premium, user-friendly pop-up detailing all 18 indicators & oscillators.
// ============================================================================

"use client";

import { useState } from "react";
import type { LiveAssetState } from "@/lib/types";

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
  
  // Extract indicator values (fallback to baseline asset properties for legacy support if needed)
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

  // Compute Confluence Score (Count bullish vs bearish rules)
  let bullishSignals = 0;
  let bearishSignals = 0;
  let totalSignals = 0;

  // 1. RSI
  if (rsi !== null && rsi !== undefined) {
    totalSignals++;
    if (rsi < 35) bullishSignals++;
    else if (rsi > 65) bearishSignals++;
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
    if (macd.histogram >= 0) bullishSignals++;
    else bearishSignals++;
  }
  // 4. Bollinger Bands
  if (bb) {
    totalSignals++;
    if (price >= bb.upper) bullishSignals++;
    else if (price <= bb.lower) bearishSignals++;
    else bullishSignals++; // neutral-leaning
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
  }
  // 7. Awesome Oscillator
  if (ao !== null) {
    totalSignals++;
    if (ao >= 0) bullishSignals++;
    else bearishSignals++;
  }
  // 8. Momentum
  if (momentum !== null) {
    totalSignals++;
    if (momentum >= 0) bullishSignals++;
    else bearishSignals++;
  }
  // 9. Williams %R
  if (williamsR !== null) {
    totalSignals++;
    if (williamsR <= -80) bullishSignals++;
    else if (williamsR >= -20) bearishSignals++;
  }
  // 10. Ultimate Oscillator
  if (ultimateOscillator !== null) {
    totalSignals++;
    if (ultimateOscillator < 30) bullishSignals++;
    else if (ultimateOscillator > 70) bearishSignals++;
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md transition-opacity duration-300">
      {/* Modal Container */}
      <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-white/[0.08] bg-[rgba(10,15,30,0.95)] p-6 shadow-2xl transition-all duration-300">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-slate-400 hover:text-white transition"
          aria-label="Close modal"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="h-6 w-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Header Block */}
        <div className="mb-6 border-b border-white/[0.07] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-cyan-500/10 text-cyan-400 text-lg font-bold border border-cyan-500/20">
              {asset.symbol.substring(0, 2)}
            </div>
            <div>
              <h2 className="text-xl font-black text-white flex items-center gap-2">
                <span>{asset.symbol}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-white/[0.06] text-slate-400 font-bold uppercase tracking-wider">{timeframe} interval</span>
              </h2>
              <p className="text-sm font-semibold text-slate-400">{asset.name}</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-6">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Live Price</span>
              <p className="text-2xl font-black font-mono text-white">${price.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">24h Change</span>
              <p className={`text-sm font-black flex items-center gap-1 ${asset.change >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                {asset.change >= 0 ? "▲" : "▼"} {Math.abs(asset.change).toFixed(2)}%
              </p>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Volume Surge</span>
              <p className="text-sm font-black font-mono text-cyan-400">{volumeSurge} Normal</p>
            </div>
            {control && (
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Order Book Control</span>
                <p className={`text-sm font-black ${control === "BUYERS" ? "text-emerald-400" : control === "SELLERS" ? "text-rose-400" : "text-slate-400"}`}>
                  {control === "BUYERS" ? "Buyers Dominating" : control === "SELLERS" ? "Sellers Dominating" : "Balanced Flow"}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Confluence Score Panel */}
        <div className="mb-6 rounded-xl border border-white/[0.05] bg-white/[0.01] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-slate-200">Indicator Confluence Matrix</h3>
            <p className="text-xs font-semibold text-slate-500 mt-0.5">Aggregated directional signal strength across all calculated algorithms.</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="w-48 bg-slate-900 rounded-full h-3 border border-white/[0.07] overflow-hidden">
              <div 
                className={`h-full rounded-full transition-all duration-500 bg-gradient-to-r ${
                  confluencePercentage >= 60 
                    ? "from-emerald-500 to-teal-400" 
                    : confluencePercentage <= 40 
                    ? "from-rose-500 to-orange-400" 
                    : "from-cyan-500 to-indigo-400"
                }`}
                style={{ width: `${confluencePercentage}%` }}
              ></div>
            </div>
            <span className="text-lg font-black font-mono text-white">{confluencePercentage}% Bullish</span>
          </div>
        </div>

        {/* Indicators Layout Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          {/* COLUMN 1: OSCILLATORS */}
          <div className="space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 border-b border-white/[0.05] pb-1">Oscillators & Momentum</h3>
            
            {/* RSI */}
            <div className="rounded-lg border border-white/[0.04] bg-white/[0.01] p-3 flex flex-col justify-between hover:border-white/10 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-200">Relative Strength Index (RSI 14)</span>
                <span className={`text-xs font-black font-mono ${rsi && rsi < 30 ? "text-emerald-400" : rsi && rsi > 70 ? "text-rose-400" : "text-slate-300"}`}>
                  {rsi !== null ? rsi.toFixed(1) : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between mt-2 pt-1 border-t border-white/[0.02]">
                <button onClick={() => toggleClue('rsi')} className="text-[10px] font-bold text-cyan-400 hover:underline">How it works?</button>
                <span className="text-[10px] font-bold text-slate-500">
                  {rsi && rsi < 30 ? "Oversold (Bullish Reversal)" : rsi && rsi > 70 ? "Overbought (Bearish Correction)" : "Neutral Momentum"}
                </span>
              </div>
              {activeClue === 'rsi' && (
                <div className="mt-2 text-[10px] leading-relaxed text-slate-400 bg-slate-950/80 p-2.5 rounded border border-white/[0.06]">
                  RSI measures the speed and change of price movements. Values below 30 suggest the asset is oversold (buying opportunity), while values above 70 indicate it is overbought (risk of correction).
                </div>
              )}
            </div>

            {/* Stochastic */}
            <div className="rounded-lg border border-white/[0.04] bg-white/[0.01] p-3 flex flex-col justify-between hover:border-white/10 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-200">Stochastic Oscillator (%K / %D)</span>
                <span className="text-xs font-black font-mono text-slate-300">
                  {stoch ? `%K: ${stoch.k} / %D: ${stoch.d}` : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between mt-2 pt-1 border-t border-white/[0.02]">
                <button onClick={() => toggleClue('stoch')} className="text-[10px] font-bold text-cyan-400 hover:underline">How it works?</button>
                <span className="text-[10px] font-bold text-slate-500">
                  {stoch && stoch.k < 20 ? "Oversold Zone" : stoch && stoch.k > 80 ? "Overbought Zone" : stoch && stoch.k >= stoch.d ? "Bullish Cross" : "Bearish Cross"}
                </span>
              </div>
              {activeClue === 'stoch' && (
                <div className="mt-2 text-[10px] leading-relaxed text-slate-400 bg-slate-950/80 p-2.5 rounded border border-white/[0.06]">
                  Stochastic compares a closing price to its price range over 14 periods. A bullish crossover occurs when the %K line crosses above the %D signal line (especially below 20).
                </div>
              )}
            </div>

            {/* Stochastic RSI */}
            <div className="rounded-lg border border-white/[0.04] bg-white/[0.01] p-3 flex flex-col justify-between hover:border-white/10 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-200">Stochastic RSI Fast</span>
                <span className="text-xs font-black font-mono text-slate-300">
                  {stochRsi ? `%K: ${stochRsi.k} / %D: ${stochRsi.d}` : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between mt-2 pt-1 border-t border-white/[0.02]">
                <button onClick={() => toggleClue('stochrsi')} className="text-[10px] font-bold text-cyan-400 hover:underline">How it works?</button>
                <span className="text-[10px] font-bold text-slate-500">
                  {stochRsi && stochRsi.k < 20 ? "Deep Oversold" : stochRsi && stochRsi.k > 80 ? "Extreme Overbought" : "Trending"}
                </span>
              </div>
              {activeClue === 'stochrsi' && (
                <div className="mt-2 text-[10px] leading-relaxed text-slate-400 bg-slate-950/80 p-2.5 rounded border border-white/[0.06]">
                  StochRSI applies the Stochastic formula directly to RSI values rather than standard prices. This makes it highly sensitive to overbought/oversold extreme shifts.
                </div>
              )}
            </div>

            {/* CCI */}
            <div className="rounded-lg border border-white/[0.04] bg-white/[0.01] p-3 flex flex-col justify-between hover:border-white/10 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-200">Commodity Channel Index (CCI)</span>
                <span className={`text-xs font-black font-mono ${cci && cci < -100 ? "text-emerald-400" : cci && cci > 100 ? "text-rose-400" : "text-slate-300"}`}>
                  {cci !== null ? cci.toFixed(2) : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between mt-2 pt-1 border-t border-white/[0.02]">
                <button onClick={() => toggleClue('cci')} className="text-[10px] font-bold text-cyan-400 hover:underline">How it works?</button>
                <span className="text-[10px] font-bold text-slate-500">
                  {cci && cci < -100 ? "Oversold Reversal" : cci && cci > 100 ? "Overbought Correction" : "Neutral"}
                </span>
              </div>
              {activeClue === 'cci' && (
                <div className="mt-2 text-[10px] leading-relaxed text-slate-400 bg-slate-950/80 p-2.5 rounded border border-white/[0.06]">
                  CCI measures price relative to its average. Values below -100 indicate price is far below average (buying pressure returning); values above +100 indicate overbought levels.
                </div>
              )}
            </div>

            {/* ADX */}
            <div className="rounded-lg border border-white/[0.04] bg-white/[0.01] p-3 flex flex-col justify-between hover:border-white/10 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-200">Average Directional Index (ADX Trend Strength)</span>
                <span className={`text-xs font-black font-mono ${adx && adx >= 25 ? "text-cyan-400" : "text-slate-300"}`}>
                  {adx !== null ? adx.toFixed(1) : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between mt-2 pt-1 border-t border-white/[0.02]">
                <button onClick={() => toggleClue('adx')} className="text-[10px] font-bold text-cyan-400 hover:underline">How it works?</button>
                <span className="text-[10px] font-bold text-slate-500">
                  {adx && adx >= 25 ? "Strong Trend Underway" : "Weak/Range-Bound"}
                </span>
              </div>
              {activeClue === 'adx' && (
                <div className="mt-2 text-[10px] leading-relaxed text-slate-400 bg-slate-950/80 p-2.5 rounded border border-white/[0.06]">
                  ADX measures trend strength regardless of direction. Values above 25 indicate a strong trending environment (excellent for moving average strategies), whereas values below 20 suggest a range-bound market.
                </div>
              )}
            </div>

            {/* Awesome Oscillator */}
            <div className="rounded-lg border border-white/[0.04] bg-white/[0.01] p-3 flex flex-col justify-between hover:border-white/10 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-200">Awesome Oscillator (AO)</span>
                <span className={`text-xs font-black font-mono ${ao && ao >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                  {ao !== null ? ao.toFixed(4) : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between mt-2 pt-1 border-t border-white/[0.02]">
                <button onClick={() => toggleClue('ao')} className="text-[10px] font-bold text-cyan-400 hover:underline">How it works?</button>
                <span className="text-[10px] font-bold text-slate-500 font-mono">
                  {ao && ao >= 0 ? "Bullish Momentum" : "Bearish Momentum"}
                </span>
              </div>
              {activeClue === 'ao' && (
                <div className="mt-2 text-[10px] leading-relaxed text-slate-400 bg-slate-950/80 p-2.5 rounded border border-white/[0.06]">
                  Awesome Oscillator compares recent market momentum (5-period SMA) with historical momentum (34-period SMA). Crossover above 0 indicates short-term momentum is growing faster than long-term (Bullish).
                </div>
              )}
            </div>

            {/* Williams %R */}
            <div className="rounded-lg border border-white/[0.04] bg-white/[0.01] p-3 flex flex-col justify-between hover:border-white/10 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-200">Williams Percent Range (%R)</span>
                <span className={`text-xs font-black font-mono ${williamsR && williamsR <= -80 ? "text-emerald-400" : williamsR && williamsR >= -20 ? "text-rose-400" : "text-slate-300"}`}>
                  {williamsR !== null ? williamsR.toFixed(1) : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between mt-2 pt-1 border-t border-white/[0.02]">
                <button onClick={() => toggleClue('williams')} className="text-[10px] font-bold text-cyan-400 hover:underline">How it works?</button>
                <span className="text-[10px] font-bold text-slate-500">
                  {williamsR && williamsR <= -80 ? "Oversold levels" : williamsR && williamsR >= -20 ? "Overbought levels" : "Neutral Range"}
                </span>
              </div>
              {activeClue === 'williams' && (
                <div className="mt-2 text-[10px] leading-relaxed text-slate-400 bg-slate-950/80 p-2.5 rounded border border-white/[0.06]">
                  Williams %R is a momentum indicator that reflects the level of the close relative to the high-low range over 14 periods. It scales from 0 to -100. Readings below -80 show oversold conditions.
                </div>
              )}
            </div>

            {/* Ultimate Oscillator */}
            <div className="rounded-lg border border-white/[0.04] bg-white/[0.01] p-3 flex flex-col justify-between hover:border-white/10 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-200">Ultimate Oscillator (UO)</span>
                <span className={`text-xs font-black font-mono ${ultimateOscillator && ultimateOscillator < 30 ? "text-emerald-400" : ultimateOscillator && ultimateOscillator > 70 ? "text-rose-400" : "text-slate-300"}`}>
                  {ultimateOscillator !== null ? ultimateOscillator.toFixed(1) : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between mt-2 pt-1 border-t border-white/[0.02]">
                <button onClick={() => toggleClue('uo')} className="text-[10px] font-bold text-cyan-400 hover:underline">How it works?</button>
                <span className="text-[10px] font-bold text-slate-500">
                  {ultimateOscillator && ultimateOscillator < 30 ? "Oversold Reversal" : ultimateOscillator && ultimateOscillator > 70 ? "Overbought Risk" : "Stable Range"}
                </span>
              </div>
              {activeClue === 'uo' && (
                <div className="mt-2 text-[10px] leading-relaxed text-slate-400 bg-slate-950/80 p-2.5 rounded border border-white/[0.06]">
                  Ultimate Oscillator combines price action over three timeframes (7, 14, 28 periods) to reduce false divergence signals. Buying power is bullish when UO rises from oversold levels below 30.
                </div>
              )}
            </div>
          </div>

          {/* COLUMN 2: TREND & VOLATILITY */}
          <div className="space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 border-b border-white/[0.05] pb-1">Trend & Volatility Filters</h3>
            
            {/* Bollinger Bands */}
            <div className="rounded-lg border border-white/[0.04] bg-white/[0.01] p-3 flex flex-col justify-between hover:border-white/10 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-200">Bollinger Bands Breakout</span>
                <span className="text-xs font-black font-mono text-slate-300">
                  {bb ? `[${bb.lower.toFixed(2)} - ${bb.upper.toFixed(2)}]` : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between mt-2 pt-1 border-t border-white/[0.02]">
                <button onClick={() => toggleClue('bb')} className="text-[10px] font-bold text-cyan-400 hover:underline">How it works?</button>
                <span className="text-[10px] font-bold text-slate-500">
                  {bb && price >= bb.upper ? "▲ Upper Band Breakout" : bb && price <= bb.lower ? "▼ Lower Band Breakdown" : "Inside Bands"}
                </span>
              </div>
              {activeClue === 'bb' && (
                <div className="mt-2 text-[10px] leading-relaxed text-slate-400 bg-slate-950/80 p-2.5 rounded border border-white/[0.06]">
                  Bollinger Bands consist of an SMA (middle) and standard deviations (upper/lower). Price touching or breaking above the upper band signals volatility breakout and strong buying momentum.
                </div>
              )}
            </div>

            {/* MACD */}
            <div className="rounded-lg border border-white/[0.04] bg-white/[0.01] p-3 flex flex-col justify-between hover:border-white/10 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-200">MACD Convergence/Divergence</span>
                <span className="text-xs font-black font-mono text-slate-300">
                  {macd ? `${macd.macd.toFixed(2)} / ${macd.signal.toFixed(2)}` : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between mt-2 pt-1 border-t border-white/[0.02]">
                <button onClick={() => toggleClue('macd')} className="text-[10px] font-bold text-cyan-400 hover:underline">How it works?</button>
                <span className={`text-[10px] font-bold ${macd && macd.histogram >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                  {macd ? `${macd.histogram >= 0 ? "+" : ""}${macd.histogram.toFixed(2)} Histogram` : ""}
                </span>
              </div>
              {activeClue === 'macd' && (
                <div className="mt-2 text-[10px] leading-relaxed text-slate-400 bg-slate-950/80 p-2.5 rounded border border-white/[0.06]">
                  MACD subtracts the 26 EMA from the 12 EMA. A signal line crossover occurs when the MACD line crosses above the 9 EMA signal line (positive histogram), indicating accelerating bullish momentum.
                </div>
              )}
            </div>

            {/* Ichimoku Base Line */}
            <div className="rounded-lg border border-white/[0.04] bg-white/[0.01] p-3 flex flex-col justify-between hover:border-white/10 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-200">Ichimoku Cloud Base Line</span>
                <span className="text-xs font-black font-mono text-slate-300">
                  {ichimoku ? ichimoku.base.toFixed(4) : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between mt-2 pt-1 border-t border-white/[0.02]">
                <button onClick={() => toggleClue('ichimoku')} className="text-[10px] font-bold text-cyan-400 hover:underline">How it works?</button>
                <span className="text-[10px] font-bold text-slate-500">
                  {ichimoku && price >= ichimoku.base ? "Bullish (Price > Base Line)" : "Bearish (Price < Base Line)"}
                </span>
              </div>
              {activeClue === 'ichimoku' && (
                <div className="mt-2 text-[10px] leading-relaxed text-slate-400 bg-slate-950/80 p-2.5 rounded border border-white/[0.06]">
                  The Ichimoku Base Line (Kijun-Sen) represents the midpoint of the 26-period high and low. If the asset price is trading above the Base Line, it confirms a strong macro bullish trend.
                </div>
              )}
            </div>

            {/* VWMA */}
            <div className="rounded-lg border border-white/[0.04] bg-white/[0.01] p-3 flex flex-col justify-between hover:border-white/10 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-200">Volume Weighted Moving Average (VWMA)</span>
                <span className="text-xs font-black font-mono text-slate-300">
                  {vwma ? vwma.toFixed(2) : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between mt-2 pt-1 border-t border-white/[0.02]">
                <button onClick={() => toggleClue('vwma')} className="text-[10px] font-bold text-cyan-400 hover:underline">How it works?</button>
                <span className="text-[10px] font-bold text-slate-500">
                  {vwma && price >= vwma ? "Bullish (Price > VWMA)" : "Bearish (Price < VWMA)"}
                </span>
              </div>
              {activeClue === 'vwma' && (
                <div className="mt-2 text-[10px] leading-relaxed text-slate-400 bg-slate-950/80 p-2.5 rounded border border-white/[0.06]">
                  VWMA averages prices weighting them by the trading volume that occurred on each period. When the asset price trades above the VWMA, it signifies strong, volume-backed buying pressure.
                </div>
              )}
            </div>

            {/* HMA */}
            <div className="rounded-lg border border-white/[0.04] bg-white/[0.01] p-3 flex flex-col justify-between hover:border-white/10 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-200">Hull Moving Average (HMA 9)</span>
                <span className="text-xs font-black font-mono text-slate-300">
                  {hma ? hma.toFixed(2) : "—"}
                </span>
              </div>
              <div className="flex items-center justify-between mt-2 pt-1 border-t border-white/[0.02]">
                <button onClick={() => toggleClue('hma')} className="text-[10px] font-bold text-cyan-400 hover:underline">How it works?</button>
                <span className="text-[10px] font-bold text-slate-500">
                  {hma && price >= hma ? "Bullish (Price > HMA)" : "Bearish (Price < HMA)"}
                </span>
              </div>
              {activeClue === 'hma' && (
                <div className="mt-2 text-[10px] leading-relaxed text-slate-400 bg-slate-950/80 p-2.5 rounded border border-white/[0.06]">
                  HMA resolves lagging issues by utilizing weighted moving averages in combination. It is highly responsive to price direction changes while remaining extremely smooth.
                </div>
              )}
            </div>

            {/* SMA & EMA Levels Table */}
            <div className="rounded-lg border border-white/[0.04] bg-white/[0.01] p-3 flex flex-col">
              <span className="text-xs font-bold text-slate-200 mb-2">Moving Average Confluence Levels</span>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[10px] border-collapse font-mono">
                  <thead>
                    <tr className="border-b border-white/[0.07] text-slate-500">
                      <th className="py-1">Length</th>
                      <th className="py-1">SMA Level</th>
                      <th className="py-1">EMA Level</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[10, 20, 30, 50, 100, 200].map((period) => {
                      const smaVal = smaValues[period];
                      const emaVal = emaValues[period];
                      return (
                        <tr key={period} className="border-b border-white/[0.02] text-slate-300">
                          <td className="py-1 font-bold text-slate-400">{period}</td>
                          <td className="py-1">{smaVal ? `$${smaVal.toLocaleString(undefined, { minimumFractionDigits: 2 })}` : "—"}</td>
                          <td className="py-1">{emaVal ? `$${emaVal.toLocaleString(undefined, { minimumFractionDigits: 2 })}` : "—"}</td>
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
