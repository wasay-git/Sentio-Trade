// ============================================================================
// SENTIO TRADE — RULE BUILDER MODAL COMPONENT
// ============================================================================

"use client";

import { useState, useEffect } from "react";
import type { RuleCondition, ChannelType, Urgency } from "@/lib/types";

interface RuleBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (rule: {
    assetSymbol: string;
    name: string;
    conditions: RuleCondition[];
    channels: ChannelType[];
    urgencyFilter: Urgency[];
    cooldownMinutes: number;
    confluenceOperator: "AND" | "OR";
  }) => void;
  defaultSymbol?: string;
  watchlistSymbols?: string[];
  existingRuleSymbols?: string[];
}

export function RuleBuilderModal({
  isOpen,
  onClose,
  onSave,
  defaultSymbol,
  watchlistSymbols = [],
  existingRuleSymbols = [],
}: RuleBuilderModalProps) {
  // Only display symbols in user's watchlist that do NOT already have rules configured
  const symbols = watchlistSymbols.filter((sym) => !existingRuleSymbols.includes(sym));

  const [symbol, setSymbol] = useState("");
  const [priceMin, setPriceMin] = useState("218");
  const [priceMax, setPriceMax] = useState("222");
  const [volumeMultiplier, setVolumeMultiplier] = useState("2.5");
  const [rsiThreshold, setRsiThreshold] = useState("35");
  const [rsiOperator, setRsiOperator] = useState("<=");
  const [cooldown, setCooldown] = useState("60");
  const [operator, setOperator] = useState<"AND" | "OR">("AND");

  // Keep target symbol select in sync with available and default symbol selection
  useEffect(() => {
    if (isOpen) {
      if (defaultSymbol && symbols.includes(defaultSymbol)) {
        setSymbol(defaultSymbol);
      } else if (symbols.length > 0) {
        setSymbol(symbols[0]);
      } else {
        setSymbol("");
      }
    }
  }, [isOpen, defaultSymbol, watchlistSymbols, existingRuleSymbols]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!symbol) return;

    const conditions: RuleCondition[] = [
      { type: "PRICE_ZONE", params: { min: parseFloat(priceMin), max: parseFloat(priceMax) } },
      { type: "VOLUME_SPIKE", params: { multiplier: parseFloat(volumeMultiplier) } },
      { type: "RSI_THRESHOLD", params: { value: parseFloat(rsiThreshold), operator: rsiOperator } },
    ];

    // Notification dispatch channels are globally controlled via user Settings.
    // We store all channels on creation to keep them compatible, settings router does the routing.
    const defaultChannels: ChannelType[] = ["TELEGRAM", "WHATSAPP", "EMAIL", "DISCORD", "IN_APP"];

    onSave({
      assetSymbol: symbol,
      name: `${symbol} Confluence Rule`,
      conditions,
      channels: defaultChannels,
      urgencyFilter: ["BREAKING", "WATCH"],
      cooldownMinutes: parseInt(cooldown, 10),
      confluenceOperator: operator,
    });
  };

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-[rgba(3,5,9,0.85)] backdrop-blur-sm">
      <div className="glass-panel w-[90%] max-w-[650px] max-h-[90vh] overflow-y-auto border-indigo-500/35 p-6">
        <div className="mb-4 flex items-center justify-between border-b border-white/[0.07] pb-3">
          <h2 className="text-lg font-bold text-white">Create Alert Rule</h2>
          <button onClick={onClose} className="text-xl text-white hover:text-rose-400">X</button>
        </div>

        {symbols.length === 0 ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-5 text-center text-sm text-slate-300">
              No available assets for new rules. 
              <br />
              Either your watchlist is empty, or every watched asset already has a rule configured. (1 rule per asset limit).
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-white/[0.07] px-5 py-2 text-sm font-bold text-slate-400 transition hover:text-white"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            {/* Symbol */}
            <div className="mb-5">
              <label className="mb-1.5 block text-sm font-bold text-slate-400">Target Symbol</label>
              <select
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
                className="w-full rounded-xl border border-white/[0.07] bg-[var(--bg-input)] px-4 py-2.5 text-white outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              >
                {symbols.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            {/* Trigger Condition Operator (AND or OR) */}
            <div className="mb-5">
              <label className="mb-1.5 block text-sm font-bold text-slate-400">Trigger Alert When</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setOperator("AND")}
                  className={`rounded-xl border p-3.5 text-center transition flex flex-col items-center justify-center gap-1 outline-none ${
                    operator === "AND"
                      ? "border-cyan-500 bg-cyan-500/[0.08] text-white"
                      : "border-white/[0.07] bg-white/[0.02] text-slate-400 hover:border-white/10"
                  }`}
                >
                  <span className="text-sm font-bold">All conditions hit (AND)</span>
                  <span className="text-[0.68rem] text-slate-500">Triggers only when every setting aligns</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOperator("OR")}
                  className={`rounded-xl border p-3.5 text-center transition flex flex-col items-center justify-center gap-1 outline-none ${
                    operator === "OR"
                      ? "border-cyan-500 bg-cyan-500/[0.08] text-white"
                      : "border-white/[0.07] bg-white/[0.02] text-slate-400 hover:border-white/10"
                  }`}
                >
                  <span className="text-sm font-bold">Only 1 condition hits (OR)</span>
                  <span className="text-[0.68rem] text-slate-500">Triggers as soon as any setting is met</span>
                </button>
              </div>
            </div>

            {/* Price Zone */}
            <div className="mb-5">
              <label className="mb-1.5 block text-sm font-bold text-slate-400">1. Price Zone (Support / Resistance)</label>
              <div className="flex gap-3">
                <input
                  type="number"
                  step="0.01"
                  value={priceMin}
                  onChange={(e) => setPriceMin(e.target.value)}
                  className="flex-1 rounded-xl border border-white/[0.07] bg-[var(--bg-input)] px-4 py-2.5 text-white outline-none focus:border-indigo-500"
                  placeholder="Min price"
                />
                <span className="self-center text-slate-500">—</span>
                <input
                  type="number"
                  step="0.01"
                  value={priceMax}
                  onChange={(e) => setPriceMax(e.target.value)}
                  className="flex-1 rounded-xl border border-white/[0.07] bg-[var(--bg-input)] px-4 py-2.5 text-white outline-none focus:border-indigo-500"
                  placeholder="Max price"
                />
              </div>
            </div>

            {/* Volume */}
            <div className="mb-5">
              <label className="mb-1 block text-sm font-bold text-slate-400">
                2. Volume Surge Multiplier
              </label>
              <div className="flex items-center gap-4">
                <input
                  type="range"
                  min="0.5"
                  max="20.0"
                  step="0.1"
                  value={volumeMultiplier}
                  onChange={(e) => setVolumeMultiplier(e.target.value)}
                  className="flex-1 accent-cyan-400 cursor-pointer h-1.5 rounded-lg bg-white/[0.08]"
                />
                <span className="font-mono text-sm font-bold text-cyan-400 w-16 text-right">
                  {parseFloat(volumeMultiplier).toFixed(1)}x
                </span>
              </div>
              <div className="mt-1.5 text-xs font-semibold text-slate-500">
                {parseFloat(volumeMultiplier) < 1.0 && (
                  <span className="text-rose-400/80">Low Volume (Less than average trading activity)</span>
                )}
                {parseFloat(volumeMultiplier) >= 1.0 && parseFloat(volumeMultiplier) <= 1.2 && (
                  <span className="text-slate-400/80">Neutral Average (Normal retail trade activity)</span>
                )}
                {parseFloat(volumeMultiplier) > 1.2 && parseFloat(volumeMultiplier) < 2.5 && (
                  <span className="text-cyan-400/80">Elevated Volume (Rising trader interest)</span>
                )}
                {parseFloat(volumeMultiplier) >= 2.5 && parseFloat(volumeMultiplier) < 6.0 && (
                  <span className="text-emerald-400">High Volume (Potential breakout or trend reversal)</span>
                )}
                {parseFloat(volumeMultiplier) >= 6.0 && parseFloat(volumeMultiplier) < 12.0 && (
                  <span className="text-indigo-400 font-bold">Institutional Spike (Large block trade volume)</span>
                )}
                {parseFloat(volumeMultiplier) >= 12.0 && (
                  <span className="text-purple-400 font-bold animate-pulse">Extreme Crypto Volatility Spike (Panic accumulation / selloff)</span>
                )}
              </div>
            </div>

            {/* RSI */}
            <div className="mb-5">
              <div className="mb-1 flex items-center justify-between">
                <label className="text-sm font-bold text-slate-400">3. RSI(14) Threshold</label>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Lookback Periods: 14 (Standard)</span>
              </div>
              <div className="flex gap-3">
                <select
                  value={rsiOperator}
                  onChange={(e) => setRsiOperator(e.target.value)}
                  className="w-24 rounded-xl border border-white/[0.07] bg-[var(--bg-input)] px-3 py-2.5 text-white outline-none focus:border-indigo-500 text-sm font-semibold"
                >
                  <option value="&lt;=">&lt;= (Less than)</option>
                  <option value="&gt;=">&gt;= (Greater than)</option>
                </select>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={rsiThreshold}
                  onChange={(e) => setRsiThreshold(e.target.value)}
                  className="flex-1 rounded-xl border border-white/[0.07] bg-[var(--bg-input)] px-4 py-2.5 text-white outline-none focus:border-indigo-500 text-sm font-semibold font-mono"
                />
              </div>
              <div className="mt-2 rounded-xl bg-white/[0.02] border border-white/[0.04] p-3 text-xs text-slate-500 space-y-1.5">
                <p>
                  💡 <strong className="text-slate-300">RSI &lt;= 35 (Oversold):</strong> Price is oversold/undervalued. This signals a high potential for a bullish rebound or support bounce.
                </p>
                <p>
                  💡 <strong className="text-slate-300">RSI &gt;= 65 (Overbought):</strong> Price is overbought/overvalued. This signals a high potential for a bearish pullback or resistance drop.
                </p>
                <p className="text-[10px] text-slate-600 leading-normal pt-1 border-t border-white/[0.04]">
                  * The parenthesis digit "14" represents the lookback window. The system uses the last 14 trade ticks to calculate the average gains/losses ratio.
                </p>
              </div>
            </div>

            {/* Cooldown */}
            <div className="mb-6">
              <label className="mb-1.5 block text-sm font-bold text-slate-400">4. Alert Cooldown (minutes)</label>
              <input
                type="number"
                value={cooldown}
                onChange={(e) => setCooldown(e.target.value)}
                className="w-full rounded-xl border border-white/[0.07] bg-[var(--bg-input)] px-4 py-2.5 text-white outline-none focus:border-indigo-500"
              />
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-white/[0.07] px-5 py-2 text-sm font-bold text-slate-400 transition hover:text-white"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 px-5 py-2 text-sm font-bold text-white shadow-[0_0_15px_rgba(16,185,129,0.3)] transition hover:-translate-y-0.5"
              >
                Save &amp; Activate Rule
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
