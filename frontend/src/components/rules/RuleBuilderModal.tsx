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
  
  // Price Condition State
  const [priceEnabled, setPriceEnabled] = useState(true);
  const [priceType, setPriceType] = useState<"ABOVE" | "BELOW" | "ZONE">("ZONE");
  const [priceMin, setPriceMin] = useState("218");
  const [priceMax, setPriceMax] = useState("222");
  const [priceValue, setPriceValue] = useState("220");

  // Volume Condition State
  const [volumeEnabled, setVolumeEnabled] = useState(true);
  const [volumeMultiplier, setVolumeMultiplier] = useState("2.5");
  const [volumeTimeframe, setVolumeTimeframe] = useState("1m");

  // RSI Condition State
  const [rsiEnabled, setRsiEnabled] = useState(true);
  const [rsiThreshold, setRsiThreshold] = useState("35");
  const [rsiOperator, setRsiOperator] = useState("<=");
  const [rsiTimeframe, setRsiTimeframe] = useState("1m");

  // EMA Crossover State
  const [emaEnabled, setEmaEnabled] = useState(false);
  const [emaOperator, setEmaOperator] = useState(">");
  const [emaTimeframe, setEmaTimeframe] = useState("1m");

  // News Sentiment State
  const [newsEnabled, setNewsEnabled] = useState(false);
  const [newsMinScore, setNewsMinScore] = useState("0.7");
  const [newsUrgencyLevels, setNewsUrgencyLevels] = useState<Urgency[]>(["BREAKING", "WATCH"]);

  // MACD Condition State
  const [macdEnabled, setMacdEnabled] = useState(false);
  const [macdOperator, setMacdOperator] = useState(">");
  const [macdTimeframe, setMacdTimeframe] = useState("1m");

  // Bollinger Bands State
  const [bbEnabled, setBbEnabled] = useState(false);
  const [bbCheckType, setBbCheckType] = useState<"UPPER" | "LOWER">("UPPER");
  const [bbTimeframe, setBbTimeframe] = useState("1m");

  const [cooldown, setCooldown] = useState("60");
  const [operator, setOperator] = useState<"AND" | "OR">("AND");
  const [errorMsg, setErrorMsg] = useState("");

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
      setErrorMsg("");
    }
  }, [isOpen, defaultSymbol, watchlistSymbols, existingRuleSymbols]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!symbol) return;

    setErrorMsg("");
    const conditions: RuleCondition[] = [];

    if (priceEnabled) {
      if (priceType === "ZONE") {
        const minVal = parseFloat(priceMin);
        const maxVal = parseFloat(priceMax);
        if (isNaN(minVal) || isNaN(maxVal)) {
          setErrorMsg("Please enter valid minimum and maximum prices.");
          return;
        }
        conditions.push({ type: "PRICE_ZONE", params: { min: minVal, max: maxVal } });
      } else if (priceType === "ABOVE") {
        const val = parseFloat(priceValue);
        if (isNaN(val)) {
          setErrorMsg("Please enter a valid price threshold.");
          return;
        }
        conditions.push({ type: "PRICE_ABOVE", params: { value: val } });
      } else if (priceType === "BELOW") {
        const val = parseFloat(priceValue);
        if (isNaN(val)) {
          setErrorMsg("Please enter a valid price threshold.");
          return;
        }
        conditions.push({ type: "PRICE_BELOW", params: { value: val } });
      }
    }

    if (volumeEnabled) {
      const mult = parseFloat(volumeMultiplier);
      if (isNaN(mult)) {
        setErrorMsg("Please enter a valid volume surge multiplier.");
        return;
      }
      conditions.push({ type: "VOLUME_SPIKE", params: { multiplier: mult, timeframe: volumeTimeframe } });
    }

    if (rsiEnabled) {
      const rsiVal = parseFloat(rsiThreshold);
      if (isNaN(rsiVal) || rsiVal < 0 || rsiVal > 100) {
        setErrorMsg("Please enter a valid RSI threshold (0-100).");
        return;
      }
      conditions.push({ type: "RSI_THRESHOLD", params: { value: rsiVal, operator: rsiOperator, timeframe: rsiTimeframe } });
    }

    if (emaEnabled) {
      conditions.push({ type: "EMA_CROSSOVER", params: { operator: emaOperator, timeframe: emaTimeframe } });
    }

    if (newsEnabled) {
      const minScore = parseFloat(newsMinScore);
      if (isNaN(minScore) || minScore < 0 || minScore > 1) {
        setErrorMsg("Please enter a valid news sentiment score between 0.0 and 1.0.");
        return;
      }
      if (newsUrgencyLevels.length === 0) {
        setErrorMsg("Please select at least one breaking news urgency level.");
        return;
      }
      conditions.push({ type: "NEWS_SENTIMENT", params: { minScore, urgencyLevels: newsUrgencyLevels } });
    }

    if (macdEnabled) {
      conditions.push({ type: "MACD_CROSSOVER", params: { operator: macdOperator, timeframe: macdTimeframe } });
    }

    if (bbEnabled) {
      conditions.push({ type: "BOLLINGER_BAND_BREAKOUT", params: { checkType: bbCheckType, timeframe: bbTimeframe } });
    }

    if (conditions.length === 0) {
      setErrorMsg("Please enable at least one indicator condition.");
      return;
    }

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
          <form onSubmit={handleSubmit} className="space-y-5">
            {errorMsg && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs font-bold text-rose-400">
                ⚠️ {errorMsg}
              </div>
            )}

            {/* Symbol */}
            <div>
              <label className="mb-1.5 block text-sm font-bold text-slate-400">Target Symbol</label>
              <select
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
                className="w-full rounded-xl border border-white/[0.07] bg-[var(--bg-input)] px-4 py-2.5 text-white outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 text-sm font-semibold"
              >
                {symbols.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            {/* Trigger Condition Operator (AND or OR) */}
            <div>
              <label className="mb-1.5 block text-sm font-bold text-slate-400">Trigger Alert When</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setOperator("AND")}
                  className={`rounded-xl border p-3 text-center transition flex flex-col items-center justify-center gap-1 outline-none ${
                    operator === "AND"
                      ? "border-cyan-500 bg-cyan-500/[0.08] text-white"
                      : "border-white/[0.07] bg-white/[0.02] text-slate-400 hover:border-white/10"
                  }`}
                >
                  <span className="text-xs font-bold">All conditions hit (AND)</span>
                  <span className="text-[0.62rem] text-slate-500 font-medium">Triggers only when every setting aligns</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOperator("OR")}
                  className={`rounded-xl border p-3 text-center transition flex flex-col items-center justify-center gap-1 outline-none ${
                    operator === "OR"
                      ? "border-cyan-500 bg-cyan-500/[0.08] text-white"
                      : "border-white/[0.07] bg-white/[0.02] text-slate-400 hover:border-white/10"
                  }`}
                >
                  <span className="text-xs font-bold">Only 1 condition hits (OR)</span>
                  <span className="text-[0.62rem] text-slate-500 font-medium">Triggers as soon as any setting is met</span>
                </button>
              </div>
            </div>

            {/* Indicator List */}
            <div className="space-y-4">
              <label className="block text-sm font-bold text-slate-400">Confluence Indicators</label>

              {/* Price Constraint card */}
              <div className={`rounded-xl border p-4 transition-all duration-300 ${priceEnabled ? 'border-cyan-500/40 bg-cyan-500/[0.02]' : 'border-white/[0.04] bg-white/[0.01] opacity-60'}`}>
                <div className="flex items-center justify-between mb-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={priceEnabled}
                      onChange={(e) => setPriceEnabled(e.target.checked)}
                      className="h-4 w-4 rounded border-white/10 bg-slate-900 text-cyan-500 accent-cyan-500 cursor-pointer"
                    />
                    <span className="text-xs font-bold text-slate-200">1. Price Thresholds</span>
                  </label>
                  {priceEnabled && (
                    <select
                      value={priceType}
                      onChange={(e) => setPriceType(e.target.value as any)}
                      className="rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2 py-1 text-[11px] text-white outline-none font-bold"
                    >
                      <option value="ZONE">Price Zone (Min/Max)</option>
                      <option value="ABOVE">Price Above</option>
                      <option value="BELOW">Price Below</option>
                    </select>
                  )}
                </div>
                {priceEnabled && (
                  <div className="pt-2">
                    {priceType === "ZONE" ? (
                      <div className="flex items-center gap-3">
                        <input
                          type="number"
                          step="0.01"
                          value={priceMin}
                          onChange={(e) => setPriceMin(e.target.value)}
                          className="flex-1 rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-3 py-1.5 text-xs text-white outline-none focus:border-indigo-500 font-semibold"
                          placeholder="Min price"
                        />
                        <span className="text-slate-500 text-xs">—</span>
                        <input
                          type="number"
                          step="0.01"
                          value={priceMax}
                          onChange={(e) => setPriceMax(e.target.value)}
                          className="flex-1 rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-3 py-1.5 text-xs text-white outline-none focus:border-indigo-500 font-semibold"
                          placeholder="Max price"
                        />
                      </div>
                    ) : (
                      <input
                        type="number"
                        step="0.01"
                        value={priceValue}
                        onChange={(e) => setPriceValue(e.target.value)}
                        className="w-full rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-3 py-1.5 text-xs text-white outline-none focus:border-indigo-500 font-semibold"
                        placeholder="Enter target price threshold"
                      />
                    )}
                  </div>
                )}
              </div>

              {/* Volume Surge card */}
              <div className={`rounded-xl border p-4 transition-all duration-300 ${volumeEnabled ? 'border-cyan-500/40 bg-cyan-500/[0.02]' : 'border-white/[0.04] bg-white/[0.01] opacity-60'}`}>
                <div className="flex items-center justify-between mb-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={volumeEnabled}
                      onChange={(e) => setVolumeEnabled(e.target.checked)}
                      className="h-4 w-4 rounded border-white/10 bg-slate-900 text-cyan-500 accent-cyan-500 cursor-pointer"
                    />
                    <span className="text-xs font-bold text-slate-200">2. Volume Surge Multiplier</span>
                  </label>
                  {volumeEnabled && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-slate-500 font-bold uppercase">Timeframe:</span>
                      <select
                        value={volumeTimeframe}
                        onChange={(e) => setVolumeTimeframe(e.target.value)}
                        className="rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2 py-0.5 text-[11px] text-white outline-none font-bold"
                      >
                        <option value="1m">1m</option>
                        <option value="5m">5m</option>
                        <option value="15m">15m</option>
                        <option value="1h">1h</option>
                        <option value="4h">4h</option>
                        <option value="1d">1d</option>
                      </select>
                    </div>
                  )}
                </div>
                {volumeEnabled && (
                  <div className="space-y-2 pt-2">
                    <div className="flex items-center gap-4">
                      <input
                        type="range"
                        min="0.5"
                        max="20.0"
                        step="0.1"
                        value={volumeMultiplier}
                        onChange={(e) => setVolumeMultiplier(e.target.value)}
                        className="flex-1 accent-cyan-400 cursor-pointer h-1 rounded-lg bg-white/[0.08]"
                      />
                      <span className="font-mono text-xs font-bold text-cyan-400 w-12 text-right">
                        {parseFloat(volumeMultiplier).toFixed(1)}x
                      </span>
                    </div>
                    <div className="text-[10px] font-semibold text-slate-500">
                      Evaluates relative to the 20-period SMA volume candle on the {volumeTimeframe} timeframe.
                    </div>
                  </div>
                )}
              </div>

              {/* RSI card */}
              <div className={`rounded-xl border p-4 transition-all duration-300 ${rsiEnabled ? 'border-cyan-500/40 bg-cyan-500/[0.02]' : 'border-white/[0.04] bg-white/[0.01] opacity-60'}`}>
                <div className="flex items-center justify-between mb-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rsiEnabled}
                      onChange={(e) => setRsiEnabled(e.target.checked)}
                      className="h-4 w-4 rounded border-white/10 bg-slate-900 text-cyan-500 accent-cyan-500 cursor-pointer"
                    />
                    <span className="text-xs font-bold text-slate-200">3. RSI (14) Threshold</span>
                  </label>
                  {rsiEnabled && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-slate-500 font-bold uppercase">Timeframe:</span>
                      <select
                        value={rsiTimeframe}
                        onChange={(e) => setRsiTimeframe(e.target.value)}
                        className="rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2 py-0.5 text-[11px] text-white outline-none font-bold"
                      >
                        <option value="1m">1m</option>
                        <option value="5m">5m</option>
                        <option value="15m">15m</option>
                        <option value="1h">1h</option>
                        <option value="4h">4h</option>
                        <option value="1d">1d</option>
                      </select>
                    </div>
                  )}
                </div>
                {rsiEnabled && (
                  <div className="flex gap-3 pt-2">
                    <select
                      value={rsiOperator}
                      onChange={(e) => setRsiOperator(e.target.value)}
                      className="w-28 rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2 py-1.5 text-xs text-white outline-none font-semibold"
                    >
                      <option value="&lt;=">&lt;= Less/Equal</option>
                      <option value="&gt;=">&gt;= Greater/Equal</option>
                    </select>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={rsiThreshold}
                      onChange={(e) => setRsiThreshold(e.target.value)}
                      className="flex-1 rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-3 py-1.5 text-xs text-white outline-none font-semibold font-mono"
                    />
                  </div>
                )}
              </div>

              {/* EMA Crossover card */}
              <div className={`rounded-xl border p-4 transition-all duration-300 ${emaEnabled ? 'border-cyan-500/40 bg-cyan-500/[0.02]' : 'border-white/[0.04] bg-white/[0.01] opacity-60'}`}>
                <div className="flex items-center justify-between mb-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={emaEnabled}
                      onChange={(e) => setEmaEnabled(e.target.checked)}
                      className="h-4 w-4 rounded border-white/10 bg-slate-900 text-cyan-500 accent-cyan-500 cursor-pointer"
                    />
                    <span className="text-xs font-bold text-slate-200">4. EMA 20 / 50 Crossover</span>
                  </label>
                  {emaEnabled && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-slate-500 font-bold uppercase">Timeframe:</span>
                      <select
                        value={emaTimeframe}
                        onChange={(e) => setEmaTimeframe(e.target.value)}
                        className="rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2 py-0.5 text-[11px] text-white outline-none font-bold"
                      >
                        <option value="1m">1m</option>
                        <option value="5m">5m</option>
                        <option value="15m">15m</option>
                        <option value="1h">1h</option>
                        <option value="4h">4h</option>
                        <option value="1d">1d</option>
                      </select>
                    </div>
                  )}
                </div>
                {emaEnabled && (
                  <div className="pt-2">
                    <select
                      value={emaOperator}
                      onChange={(e) => setEmaOperator(e.target.value)}
                      className="w-full rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs text-white outline-none font-semibold"
                    >
                      <option value="&gt;">Bullish: EMA 20 &gt;= EMA 50 (Golden Cross potential)</option>
                      <option value="&lt;">Bearish: EMA 20 &lt;= EMA 50 (Death Cross potential)</option>
                    </select>
                  </div>
                )}
              </div>

              {/* MACD Crossover card */}
              <div className={`rounded-xl border p-4 transition-all duration-300 ${macdEnabled ? 'border-cyan-500/40 bg-cyan-500/[0.02]' : 'border-white/[0.04] bg-white/[0.01] opacity-60'}`}>
                <div className="flex items-center justify-between mb-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={macdEnabled}
                      onChange={(e) => setMacdEnabled(e.target.checked)}
                      className="h-4 w-4 rounded border-white/10 bg-slate-900 text-cyan-500 accent-cyan-500 cursor-pointer"
                    />
                    <span className="text-xs font-bold text-slate-200">5. MACD Momentum Crossover</span>
                  </label>
                  {macdEnabled && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-slate-500 font-bold uppercase">Timeframe:</span>
                      <select
                        value={macdTimeframe}
                        onChange={(e) => setMacdTimeframe(e.target.value)}
                        className="rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2 py-0.5 text-[11px] text-white outline-none font-bold"
                      >
                        <option value="1m">1m</option>
                        <option value="5m">5m</option>
                        <option value="15m">15m</option>
                        <option value="1h">1h</option>
                        <option value="4h">4h</option>
                        <option value="1d">1d</option>
                      </select>
                    </div>
                  )}
                </div>
                {macdEnabled && (
                  <div className="pt-2">
                    <select
                      value={macdOperator}
                      onChange={(e) => setMacdOperator(e.target.value)}
                      className="w-full rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs text-white outline-none font-semibold"
                    >
                      <option value="&gt;">Bullish: MACD Line &gt;= Signal Line (Momentum expansion)</option>
                      <option value="&lt;">Bearish: MACD Line &lt;= Signal Line (Momentum contraction)</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Bollinger Bands card */}
              <div className={`rounded-xl border p-4 transition-all duration-300 ${bbEnabled ? 'border-cyan-500/40 bg-cyan-500/[0.02]' : 'border-white/[0.04] bg-white/[0.01] opacity-60'}`}>
                <div className="flex items-center justify-between mb-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={bbEnabled}
                      onChange={(e) => setBbEnabled(e.target.checked)}
                      className="h-4 w-4 rounded border-white/10 bg-slate-900 text-cyan-500 accent-cyan-500 cursor-pointer"
                    />
                    <span className="text-xs font-bold text-slate-200">6. Bollinger Bands Breakout</span>
                  </label>
                  {bbEnabled && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-slate-500 font-bold uppercase">Timeframe:</span>
                      <select
                        value={bbTimeframe}
                        onChange={(e) => setBbTimeframe(e.target.value)}
                        className="rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2 py-0.5 text-[11px] text-white outline-none font-bold"
                      >
                        <option value="1m">1m</option>
                        <option value="5m">5m</option>
                        <option value="15m">15m</option>
                        <option value="1h">1h</option>
                        <option value="4h">4h</option>
                        <option value="1d">1d</option>
                      </select>
                    </div>
                  )}
                </div>
                {bbEnabled && (
                  <div className="pt-2">
                    <select
                      value={bbCheckType}
                      onChange={(e) => setBbCheckType(e.target.value as any)}
                      className="w-full rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs text-white outline-none font-semibold"
                    >
                      <option value="UPPER">Upper Band Breakout: Price &gt;= Upper Band (Overbought/Strength)</option>
                      <option value="LOWER">Lower Band Breakdown: Price &lt;= Lower Band (Oversold/Weakness)</option>
                    </select>
                  </div>
                )}
              </div>

              {/* News Sentiment card */}
              <div className={`rounded-xl border p-4 transition-all duration-300 ${newsEnabled ? 'border-cyan-500/40 bg-cyan-500/[0.02]' : 'border-white/[0.04] bg-white/[0.01] opacity-60'}`}>
                <div className="flex items-center justify-between mb-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={newsEnabled}
                      onChange={(e) => setNewsEnabled(e.target.checked)}
                      className="h-4 w-4 rounded border-white/10 bg-slate-900 text-cyan-500 accent-cyan-500 cursor-pointer"
                    />
                    <span className="text-xs font-bold text-slate-200">7. Breaking News Sentiment</span>
                  </label>
                </div>
                {newsEnabled && (
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center gap-4">
                      <span className="text-xs text-slate-400 font-semibold">Min Score:</span>
                      <input
                        type="range"
                        min="0.0"
                        max="1.0"
                        step="0.05"
                        value={newsMinScore}
                        onChange={(e) => setNewsMinScore(e.target.value)}
                        className="flex-1 accent-cyan-400 cursor-pointer h-1 rounded-lg bg-white/[0.08]"
                      />
                      <span className="font-mono text-xs font-bold text-cyan-400 w-12 text-right">
                        {(parseFloat(newsMinScore) * 100).toFixed(0)}%
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-slate-400 font-semibold">Urgencies:</span>
                      <div className="flex gap-2">
                        {["BREAKING", "WATCH", "LOW"].map((level) => {
                          const active = newsUrgencyLevels.includes(level as any);
                          return (
                            <button
                              type="button"
                              key={level}
                              onClick={() => {
                                if (active) {
                                  setNewsUrgencyLevels(newsUrgencyLevels.filter(u => u !== level));
                                } else {
                                  setNewsUrgencyLevels([...newsUrgencyLevels, level as any]);
                                }
                              }}
                              className={`rounded px-2.5 py-1 text-[10px] font-bold transition ${
                                active
                                  ? "bg-indigo-500/20 border border-indigo-500/40 text-indigo-300"
                                  : "bg-white/[0.02] border border-white/[0.05] text-slate-500 hover:text-slate-400"
                              }`}
                            >
                              {level}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Cooldown */}
            <div>
              <label className="mb-1.5 block text-sm font-bold text-slate-400">Alert Cooldown (minutes)</label>
              <input
                type="number"
                value={cooldown}
                onChange={(e) => setCooldown(e.target.value)}
                className="w-full rounded-xl border border-white/[0.07] bg-[var(--bg-input)] px-4 py-2.5 text-white outline-none focus:border-indigo-500 text-sm font-semibold font-mono"
              />
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-2">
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
