// ============================================================================
// SENTIO TRADE — RULE BUILDER MODAL COMPONENT
// ============================================================================

"use client";

import { useState, useEffect } from "react";
import type { RuleCondition, ChannelType, Urgency, AlertRule } from "@/lib/types";
import { formatSymbol } from "@/lib/formatters";

interface RuleBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (rule: {
    assetSymbol: string;
    name: string;
    conditions: RuleCondition[];
    channels: ChannelType[];
    cooldownMinutes: number;
    confluenceOperator: "AND" | "OR";
  }) => void;
  defaultSymbol?: string;
  initialRule?: AlertRule | null;
  watchlistSymbols?: string[];
  existingRuleSymbols?: string[];
  userTier?: 'OBSERVER' | 'STRATEGIST' | 'MARKET_MAKER';
  onUpgradeRequired?: () => void;
}

export function RuleBuilderModal({
  isOpen,
  onClose,
  onSave,
  defaultSymbol,
  initialRule,
  watchlistSymbols = [],
  existingRuleSymbols = [],
  userTier = 'OBSERVER',
  onUpgradeRequired,
}: RuleBuilderModalProps) {
  // Paid tier (STRATEGIST) has unlimited rules, so they can set multiple rules per asset.
  const isPaidTier = userTier === 'STRATEGIST';
  const symbols = isPaidTier || initialRule
    ? (initialRule && !watchlistSymbols.includes(initialRule.assetSymbol)
        ? [initialRule.assetSymbol, ...watchlistSymbols]
        : watchlistSymbols)
    : watchlistSymbols.filter((sym) => !existingRuleSymbols.includes(sym));

  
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
  const [emaPeriod, setEmaPeriod] = useState("CROSSOVER_50");
  const [emaOperator, setEmaOperator] = useState(">");
  const [emaTimeframe, setEmaTimeframe] = useState("1m");

  // SMA Crossover State
  const [smaEnabled, setSmaEnabled] = useState(false);
  const [smaPeriod, setSmaPeriod] = useState("20");
  const [smaOperator, setSmaOperator] = useState(">");
  const [smaTimeframe, setSmaTimeframe] = useState("1m");

  // MACD Condition State
  const [macdEnabled, setMacdEnabled] = useState(false);
  const [macdOperator, setMacdOperator] = useState(">");
  const [macdTimeframe, setMacdTimeframe] = useState("1m");

  // Bollinger Bands State
  const [bbEnabled, setBbEnabled] = useState(false);
  const [bbCheckType, setBbCheckType] = useState<"UPPER" | "LOWER">("UPPER");
  const [bbTimeframe, setBbTimeframe] = useState("1m");

  // Stochastic Oscillator State
  const [stochEnabled, setStochEnabled] = useState(false);
  const [stochThreshold, setStochThreshold] = useState("20");
  const [stochOperator, setStochOperator] = useState("<=");
  const [stochTimeframe, setStochTimeframe] = useState("1m");

  // CCI State
  const [cciEnabled, setCciEnabled] = useState(false);
  const [cciThreshold, setCciThreshold] = useState("-100");
  const [cciOperator, setCciOperator] = useState("<=");
  const [cciTimeframe, setCciTimeframe] = useState("1m");

  // ADX State
  const [adxEnabled, setAdxEnabled] = useState(false);
  const [adxThreshold, setAdxThreshold] = useState("25");
  const [adxOperator, setAdxOperator] = useState(">=");
  const [adxTimeframe, setAdxTimeframe] = useState("1m");

  // Awesome Oscillator State
  const [aoEnabled, setAoEnabled] = useState(false);
  const [aoOperator, setAoOperator] = useState(">");
  const [aoTimeframe, setAoTimeframe] = useState("1m");

  // Momentum State
  const [momEnabled, setMomEnabled] = useState(false);
  const [momThreshold, setMomThreshold] = useState("0");
  const [momOperator, setMomOperator] = useState(">=");
  const [momTimeframe, setMomTimeframe] = useState("1m");

  // Stochastic RSI State
  const [stochRsiEnabled, setStochRsiEnabled] = useState(false);
  const [stochRsiThreshold, setStochRsiThreshold] = useState("20");
  const [stochRsiOperator, setStochRsiOperator] = useState("<=");
  const [stochRsiTimeframe, setStochRsiTimeframe] = useState("1m");

  // Williams %R State
  const [williamsEnabled, setWilliamsEnabled] = useState(false);
  const [williamsThreshold, setWilliamsThreshold] = useState("-80");
  const [williamsOperator, setWilliamsOperator] = useState("<=");
  const [williamsTimeframe, setWilliamsTimeframe] = useState("1m");

  // Ultimate Oscillator State
  const [uoEnabled, setUoEnabled] = useState(false);
  const [uoThreshold, setUoThreshold] = useState("30");
  const [uoOperator, setUoOperator] = useState("<=");
  const [uoTimeframe, setUoTimeframe] = useState("1m");

  // Ichimoku Cloud State
  const [ichimokuEnabled, setIchimokuEnabled] = useState(false);
  const [ichimokuOperator, setIchimokuOperator] = useState(">");
  const [ichimokuTimeframe, setIchimokuTimeframe] = useState("1m");

  // VWMA State
  const [vwmaEnabled, setVwmaEnabled] = useState(false);
  const [vwmaOperator, setVwmaOperator] = useState(">");
  const [vwmaTimeframe, setVwmaTimeframe] = useState("1m");

  // HMA State
  const [hmaEnabled, setHmaEnabled] = useState(false);
  const [hmaOperator, setHmaOperator] = useState(">");
  const [hmaTimeframe, setHmaTimeframe] = useState("1m");

  const [cooldown, setCooldown] = useState("60");
  const [operator, setOperator] = useState<"AND" | "OR">("AND");
  const [errorMsg, setErrorMsg] = useState("");

  // Dynamically calculate active conditions to enforce Strategist 5-condition cap
  const activeConditionsCount = [
    priceEnabled,
    volumeEnabled,
    rsiEnabled,
    emaEnabled,
    smaEnabled,
    macdEnabled,
    bbEnabled,
    stochEnabled,
    cciEnabled,
    adxEnabled,
    aoEnabled,
    momEnabled,
    stochRsiEnabled,
    williamsEnabled,
    uoEnabled,
    ichimokuEnabled,
    vwmaEnabled,
    hmaEnabled
  ].filter(Boolean).length;

  const isStrategistLimitReached = false;

  const handleToggle = (currentVal: boolean, setter: (val: boolean) => void) => {
    setter(!currentVal);
  };

  // Clear modal inputs when closed
  useEffect(() => {
    if (!isOpen) {
      setSymbol("");
      setErrorMsg("");
    }
  }, [isOpen]);

  // Initialize symbol only once when opening the modal or if no symbol is selected yet
  useEffect(() => {
    if (isOpen && !symbol) {
      if (initialRule) {
        setSymbol(initialRule.assetSymbol);
      } else if (defaultSymbol && symbols.includes(defaultSymbol)) {
        setSymbol(defaultSymbol);
      } else if (symbols.length > 0) {
        setSymbol(symbols[0]);
      }
    }
  }, [isOpen, defaultSymbol, symbols, symbol, initialRule]);

  // Populate form fields when opening in edit mode with initialRule
  useEffect(() => {
    if (isOpen && initialRule) {
      setSymbol(initialRule.assetSymbol);
      setCooldown(String(initialRule.cooldownMinutes || 60));
      setOperator(initialRule.confluenceOperator || "AND");

      // Reset all conditions first
      setPriceEnabled(false);
      setVolumeEnabled(false);
      setRsiEnabled(false);
      setEmaEnabled(false);
      setSmaEnabled(false);
      setMacdEnabled(false);
      setBbEnabled(false);
      setStochEnabled(false);
      setCciEnabled(false);
      setAdxEnabled(false);
      setAoEnabled(false);
      setMomEnabled(false);
      setStochRsiEnabled(false);
      setWilliamsEnabled(false);
      setUoEnabled(false);
      setIchimokuEnabled(false);
      setVwmaEnabled(false);
      setHmaEnabled(false);

      // Populate conditions from initialRule
      initialRule.conditions?.forEach((c: any) => {
        if (c.type === "PRICE_ZONE") {
          setPriceEnabled(true);
          setPriceType("ZONE");
          setPriceMin(String(c.params.min));
          setPriceMax(String(c.params.max));
        } else if (c.type === "PRICE_ABOVE") {
          setPriceEnabled(true);
          setPriceType("ABOVE");
          setPriceValue(String(c.params.value));
        } else if (c.type === "PRICE_BELOW") {
          setPriceEnabled(true);
          setPriceType("BELOW");
          setPriceValue(String(c.params.value));
        } else if (c.type === "VOLUME_SPIKE") {
          setVolumeEnabled(true);
          setVolumeMultiplier(String(c.params.multiplier));
          if (c.params.timeframe) setVolumeTimeframe(c.params.timeframe);
        } else if (c.type === "RSI_THRESHOLD") {
          setRsiEnabled(true);
          setRsiThreshold(String(c.params.value));
          if (c.params.operator) setRsiOperator(c.params.operator);
          if (c.params.timeframe) setRsiTimeframe(c.params.timeframe);
        } else if (c.type === "EMA_CROSSOVER") {
          setEmaEnabled(true);
          if (c.params.operator) setEmaOperator(c.params.operator);
          if (c.params.timeframe) setEmaTimeframe(c.params.timeframe);
        } else if (c.type === "MACD_CROSSOVER") {
          setMacdEnabled(true);
          if (c.params.operator) setMacdOperator(c.params.operator);
          if (c.params.timeframe) setMacdTimeframe(c.params.timeframe);
        } else if (c.type === "BOLLINGER_BAND_BREAKOUT") {
          setBbEnabled(true);
          if (c.params.checkType) setBbCheckType(c.params.checkType);
          if (c.params.timeframe) setBbTimeframe(c.params.timeframe);
        }
      });
    }
  }, [isOpen, initialRule]);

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
      if (emaPeriod === "CROSSOVER_50") {
        conditions.push({ type: "EMA_CROSSOVER", params: { operator: emaOperator, timeframe: emaTimeframe } });
      } else {
        conditions.push({ type: "EMA_CROSSOVER", params: { period: parseInt(emaPeriod, 10), operator: emaOperator, timeframe: emaTimeframe } });
      }
    }

    if (smaEnabled) {
      conditions.push({ type: "SMA_CROSSOVER", params: { period: parseInt(smaPeriod, 10), operator: smaOperator, timeframe: smaTimeframe } });
    }

    if (macdEnabled) {
      conditions.push({ type: "MACD_CROSSOVER", params: { operator: macdOperator, timeframe: macdTimeframe } });
    }

    if (bbEnabled) {
      conditions.push({ type: "BOLLINGER_BAND_BREAKOUT", params: { checkType: bbCheckType, timeframe: bbTimeframe } });
    }

    if (stochEnabled) {
      const stochVal = parseFloat(stochThreshold);
      if (isNaN(stochVal)) {
        setErrorMsg("Please enter a valid Stochastic threshold.");
        return;
      }
      conditions.push({ type: "STOCHASTIC_THRESHOLD", params: { value: stochVal, operator: stochOperator, timeframe: stochTimeframe } });
    }

    if (cciEnabled) {
      const cciVal = parseFloat(cciThreshold);
      if (isNaN(cciVal)) {
        setErrorMsg("Please enter a valid CCI threshold.");
        return;
      }
      conditions.push({ type: "CCI_THRESHOLD", params: { value: cciVal, operator: cciOperator, timeframe: cciTimeframe } });
    }

    if (adxEnabled) {
      const adxVal = parseFloat(adxThreshold);
      if (isNaN(adxVal)) {
        setErrorMsg("Please enter a valid ADX threshold.");
        return;
      }
      conditions.push({ type: "ADX_THRESHOLD", params: { value: adxVal, operator: adxOperator, timeframe: adxTimeframe } });
    }

    if (aoEnabled) {
      conditions.push({ type: "AWESOME_OSCILLATOR_CROSSOVER", params: { operator: aoOperator, timeframe: aoTimeframe } });
    }

    if (momEnabled) {
      const momVal = parseFloat(momThreshold);
      if (isNaN(momVal)) {
        setErrorMsg("Please enter a valid Momentum threshold.");
        return;
      }
      conditions.push({ type: "MOMENTUM_THRESHOLD", params: { value: momVal, operator: momOperator, timeframe: momTimeframe } });
    }

    if (stochRsiEnabled) {
      const stochRsiVal = parseFloat(stochRsiThreshold);
      if (isNaN(stochRsiVal)) {
        setErrorMsg("Please enter a valid Stochastic RSI threshold.");
        return;
      }
      conditions.push({ type: "STOCH_RSI_THRESHOLD", params: { value: stochRsiVal, operator: stochRsiOperator, timeframe: stochRsiTimeframe } });
    }

    if (williamsEnabled) {
      const williamsVal = parseFloat(williamsThreshold);
      if (isNaN(williamsVal)) {
        setErrorMsg("Please enter a valid Williams %R threshold.");
        return;
      }
      conditions.push({ type: "WILLIAMS_R_THRESHOLD", params: { value: williamsVal, operator: williamsOperator, timeframe: williamsTimeframe } });
    }

    if (uoEnabled) {
      const uoVal = parseFloat(uoThreshold);
      if (isNaN(uoVal)) {
        setErrorMsg("Please enter a valid Ultimate Oscillator threshold.");
        return;
      }
      conditions.push({ type: "ULTIMATE_OSCILLATOR_THRESHOLD", params: { value: uoVal, operator: uoOperator, timeframe: uoTimeframe } });
    }

    if (ichimokuEnabled) {
      conditions.push({ type: "ICHIMOKU_CROSSOVER", params: { operator: ichimokuOperator, timeframe: ichimokuTimeframe } });
    }

    if (vwmaEnabled) {
      conditions.push({ type: "VWMA_CROSSOVER", params: { operator: vwmaOperator, timeframe: vwmaTimeframe } });
    }

    if (hmaEnabled) {
      conditions.push({ type: "HMA_CROSSOVER", params: { operator: hmaOperator, timeframe: hmaTimeframe } });
    }

    if (conditions.length === 0) {
      setErrorMsg("Please enable at least one indicator condition.");
      return;
    }

    // Notification dispatch channels are globally controlled via user Settings.
    // WhatsApp and Email alerts are routed based on user settings preferences.
    const defaultChannels: ChannelType[] = ["WHATSAPP", "EMAIL", "IN_APP"];

    if (!initialRule && (userTier === 'OBSERVER' || (userTier as string) === 'STARTER')) {
      if (existingRuleSymbols.length >= 1) {
        if (onUpgradeRequired) onUpgradeRequired();
        return;
      }
    }

    onSave({
      assetSymbol: symbol,
      name: initialRule?.name || `${symbol} Confluence Rule`,
      conditions,
      channels: initialRule?.channels || defaultChannels,
      cooldownMinutes: parseInt(cooldown, 10),
      confluenceOperator: operator,
    });
  };

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-[rgba(3,5,9,0.85)] backdrop-blur-sm">
      <div className="glass-panel w-[90%] max-w-[650px] max-h-[90vh] overflow-y-auto border-indigo-500/35 p-6">
        <div className="mb-4 flex items-center justify-between border-b border-white/[0.07] pb-3">
          <h2 className="text-lg font-bold text-white font-mono">
            {initialRule ? `Edit Rule: ${initialRule.name || initialRule.assetSymbol}` : "Create Alert Rule"}
          </h2>
          <button onClick={onClose} className="text-xl text-white hover:text-rose-400">X</button>
        </div>



        {symbols.length === 0 ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-5 text-center text-sm text-slate-300">
              No available assets for new rules. 
              <br />
              {userTier === 'STRATEGIST' 
                ? "Your watchlist is empty. Please add coins to your watchlist first." 
                : "Either your watchlist is empty, or every watched asset already has a rule configured. (1 rule per asset limit on Free plan)."}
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
                {errorMsg}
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
                  <option key={s} value={s}>{formatSymbol(s).fullLabel}</option>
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
                      ? "border-indigo-500 bg-indigo-500/[0.08] text-white"
                      : "border-white/[0.07] bg-white/[0.02] text-slate-400 hover:border-white/10"
                  }`}
                >
                  <span className="text-xs font-bold">All conditions must meet</span>
                  <span className="text-[0.62rem] text-slate-500 font-medium">Triggers only when every setting matches</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOperator("OR")}
                  className={`rounded-xl border p-3 text-center transition flex flex-col items-center justify-center gap-1 outline-none ${
                    operator === "OR"
                      ? "border-indigo-500 bg-indigo-500/[0.08] text-white"
                      : "border-white/[0.07] bg-white/[0.02] text-slate-400 hover:border-white/10"
                  }`}
                >
                  <span className="text-xs font-bold">Only 1 condition needs to meet</span>
                  <span className="text-[0.62rem] text-slate-500 font-medium">Triggers as soon as any single setting matches</span>
                </button>
              </div>
            </div>

            {/* Indicator List */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="block text-sm font-bold text-slate-400">Confluence Indicators</label>
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/25 text-indigo-400">
                  Selected: {activeConditionsCount} confluences
                </span>
              </div>

              {/* Price Constraint card */}
              <div className={`rounded-xl border p-4 transition-all duration-300 ${priceEnabled ? 'border-indigo-500/40 bg-indigo-500/[0.02]' : 'border-white/[0.04] bg-white/[0.01] opacity-60'}`}>
                <div className="flex items-center justify-between mb-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={priceEnabled}
                      onChange={() => handleToggle(priceEnabled, setPriceEnabled)}
                      disabled={!priceEnabled && isStrategistLimitReached}
                      className="h-4 w-4 rounded border-white/10 bg-slate-900 text-indigo-500 accent-indigo-500 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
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
              <div className={`rounded-xl border p-4 transition-all duration-300 ${volumeEnabled ? 'border-indigo-500/40 bg-indigo-500/[0.02]' : 'border-white/[0.04] bg-white/[0.01] opacity-60'}`}>
                <div className="flex items-center justify-between mb-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={volumeEnabled}
                      onChange={() => handleToggle(volumeEnabled, setVolumeEnabled)}
                      disabled={!volumeEnabled && isStrategistLimitReached}
                      className="h-4 w-4 rounded border-white/10 bg-slate-900 text-indigo-500 accent-indigo-500 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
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

                        <option value="30m">30m</option>

                        <option value="1h">1h</option>

                        <option value="2h">2h</option>

                        <option value="4h">4h</option>

                        <option value="1d">1d</option>

                        <option value="1w">1w</option>

                        <option value="1M">1M</option>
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
                        className="flex-1 accent-indigo-400 cursor-pointer h-1 rounded-lg bg-white/[0.08]"
                      />
                      <span className="font-mono text-xs font-bold text-indigo-400 w-12 text-right">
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
              <div className={`rounded-xl border p-4 transition-all duration-300 ${rsiEnabled ? 'border-indigo-500/40 bg-indigo-500/[0.02]' : 'border-white/[0.04] bg-white/[0.01] opacity-60'}`}>
                <div className="flex items-center justify-between mb-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rsiEnabled}
                      onChange={() => handleToggle(rsiEnabled, setRsiEnabled)}
                      disabled={!rsiEnabled && isStrategistLimitReached}
                      className="h-4 w-4 rounded border-white/10 bg-slate-900 text-indigo-500 accent-indigo-500 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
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

                        <option value="30m">30m</option>

                        <option value="1h">1h</option>

                        <option value="2h">2h</option>

                        <option value="4h">4h</option>

                        <option value="1d">1d</option>

                        <option value="1w">1w</option>

                        <option value="1M">1M</option>
                      </select>
                    </div>
                  )}
                </div>
                {rsiEnabled && (
                  <div className="flex gap-3 pt-2">
                    <select
                      value={rsiOperator}
                      onChange={(e) => setRsiOperator(e.target.value)}
                      className="w-40 rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2 py-1.5 text-xs text-white outline-none font-semibold"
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
              <div className={`rounded-xl border p-4 transition-all duration-300 ${emaEnabled ? 'border-indigo-500/40 bg-indigo-500/[0.02]' : 'border-white/[0.04] bg-white/[0.01] opacity-60'}`}>
                <div className="flex items-center justify-between mb-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={emaEnabled}
                      onChange={() => handleToggle(emaEnabled, setEmaEnabled)}
                      disabled={!emaEnabled && isStrategistLimitReached}
                      className="h-4 w-4 rounded border-white/10 bg-slate-900 text-indigo-500 accent-indigo-500 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                    />
                    <span className="text-xs font-bold text-slate-200">4. Exponential Moving Average (EMA)</span>
                  </label>
                  {emaEnabled && (
                    <div className="flex items-center gap-3">
                      <select
                        value={emaPeriod}
                        onChange={(e) => setEmaPeriod(e.target.value)}
                        className="rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2 py-0.5 text-[11px] text-white outline-none font-bold"
                      >
                        <option value="CROSSOVER_50">EMA 20/50 Crossover</option>
                        <option value="10">EMA 10</option>
                        <option value="20">EMA 20</option>
                        <option value="30">EMA 30</option>
                        <option value="50">EMA 50</option>
                        <option value="100">EMA 100</option>
                        <option value="200">EMA 200</option>
                      </select>
                      <div className="flex items-center gap-1">
                        <span className="text-[9px] text-slate-500 font-bold uppercase">TF:</span>
                        <select
                          value={emaTimeframe}
                          onChange={(e) => setEmaTimeframe(e.target.value)}
                          className="rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2 py-0.5 text-[11px] text-white outline-none font-bold"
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
                  )}
                </div>
                {emaEnabled && (
                  <div className="pt-2">
                    <select
                      value={emaOperator}
                      onChange={(e) => setEmaOperator(e.target.value)}
                      className="w-full rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs text-white outline-none font-semibold"
                    >
                      {emaPeriod === "CROSSOVER_50" ? (
                        <>
                          <option value="&gt;">Bullish: EMA 20 &gt;= EMA 50 (Golden Cross potential)</option>
                          <option value="&lt;">Bearish: EMA 20 &lt;= EMA 50 (Death Cross potential)</option>
                        </>
                      ) : (
                        <>
                          <option value="&gt;">Price &gt;= EMA {emaPeriod}</option>
                          <option value="&lt;">Price &lt;= EMA {emaPeriod}</option>
                        </>
                      )}
                    </select>
                  </div>
                )}
              </div>

              {/* MACD Crossover card */}
              <div className={`rounded-xl border p-4 transition-all duration-300 ${macdEnabled ? 'border-indigo-500/40 bg-indigo-500/[0.02]' : 'border-white/[0.04] bg-white/[0.01] opacity-60'}`}>
                <div className="flex items-center justify-between mb-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={macdEnabled}
                      onChange={() => handleToggle(macdEnabled, setMacdEnabled)}
                      disabled={!macdEnabled && isStrategistLimitReached}
                      className="h-4 w-4 rounded border-white/10 bg-slate-900 text-indigo-500 accent-indigo-500 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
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

                        <option value="30m">30m</option>

                        <option value="1h">1h</option>

                        <option value="2h">2h</option>

                        <option value="4h">4h</option>

                        <option value="1d">1d</option>

                        <option value="1w">1w</option>

                        <option value="1M">1M</option>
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
              <div className={`rounded-xl border p-4 transition-all duration-300 ${bbEnabled ? 'border-indigo-500/40 bg-indigo-500/[0.02]' : 'border-white/[0.04] bg-white/[0.01] opacity-60'}`}>
                <div className="flex items-center justify-between mb-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={bbEnabled}
                      onChange={() => handleToggle(bbEnabled, setBbEnabled)}
                      disabled={!bbEnabled && isStrategistLimitReached}
                      className="h-4 w-4 rounded border-white/10 bg-slate-900 text-indigo-500 accent-indigo-500 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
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

                        <option value="30m">30m</option>

                        <option value="1h">1h</option>

                        <option value="2h">2h</option>

                        <option value="4h">4h</option>

                        <option value="1d">1d</option>

                        <option value="1w">1w</option>

                        <option value="1M">1M</option>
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

              {/* SMA card */}
              <div className={`rounded-xl border p-4 transition-all duration-300 ${smaEnabled ? 'border-indigo-500/40 bg-indigo-500/[0.02]' : 'border-white/[0.04] bg-white/[0.01] opacity-60'}`}>
                <div className="flex items-center justify-between mb-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={smaEnabled}
                      onChange={() => handleToggle(smaEnabled, setSmaEnabled)}
                      disabled={!smaEnabled && isStrategistLimitReached}
                      className="h-4 w-4 rounded border-white/10 bg-slate-900 text-indigo-500 accent-indigo-500 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                    />
                    <span className="text-xs font-bold text-slate-200">7. Simple Moving Average (SMA)</span>
                  </label>
                  {smaEnabled && (
                    <div className="flex items-center gap-3">
                      <select
                        value={smaPeriod}
                        onChange={(e) => setSmaPeriod(e.target.value)}
                        className="rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2 py-0.5 text-[11px] text-white outline-none font-bold"
                      >
                        <option value="10">SMA 10</option>
                        <option value="20">SMA 20</option>
                        <option value="30">SMA 30</option>
                        <option value="50">SMA 50</option>
                        <option value="100">SMA 100</option>
                        <option value="200">SMA 200</option>
                      </select>
                      <div className="flex items-center gap-1">
                        <span className="text-[9px] text-slate-500 font-bold uppercase">TF:</span>
                        <select
                          value={smaTimeframe}
                          onChange={(e) => setSmaTimeframe(e.target.value)}
                          className="rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2 py-0.5 text-[11px] text-white outline-none font-bold"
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
                  )}
                </div>
                {smaEnabled && (
                  <div className="pt-2">
                    <select
                      value={smaOperator}
                      onChange={(e) => setSmaOperator(e.target.value)}
                      className="w-full rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs text-white outline-none font-semibold"
                    >
                      <option value="&gt;">Price &gt;= SMA {smaPeriod}</option>
                      <option value="&lt;">Price &lt;= SMA {smaPeriod}</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Stochastic Oscillator card */}
              <div className={`rounded-xl border p-4 transition-all duration-300 ${stochEnabled ? 'border-indigo-500/40 bg-indigo-500/[0.02]' : 'border-white/[0.04] bg-white/[0.01] opacity-60'}`}>
                <div className="flex items-center justify-between mb-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={stochEnabled}
                      onChange={() => handleToggle(stochEnabled, setStochEnabled)}
                      disabled={!stochEnabled && isStrategistLimitReached}
                      className="h-4 w-4 rounded border-white/10 bg-slate-900 text-indigo-500 accent-indigo-500 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                    />
                    <span className="text-xs font-bold text-slate-200">8. Stochastic %K Threshold</span>
                  </label>
                  {stochEnabled && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-slate-500 font-bold uppercase">TF:</span>
                      <select
                        value={stochTimeframe}
                        onChange={(e) => setStochTimeframe(e.target.value)}
                        className="rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2 py-0.5 text-[11px] text-white outline-none font-bold"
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
                  )}
                </div>
                {stochEnabled && (
                  <div className="flex gap-3 pt-2">
                    <select
                      value={stochOperator}
                      onChange={(e) => setStochOperator(e.target.value)}
                      className="w-40 rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2 py-1.5 text-xs text-white outline-none font-semibold"
                    >
                      <option value="&lt;=">&lt;= Oversold/Less</option>
                      <option value="&gt;=">&gt;= Overbought/Greater</option>
                    </select>
                    <input
                      type="number"
                      value={stochThreshold}
                      onChange={(e) => setStochThreshold(e.target.value)}
                      className="flex-1 rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-3 py-1.5 text-xs text-white outline-none font-semibold font-mono"
                    />
                  </div>
                )}
              </div>

              {/* Commodity Channel Index (CCI) card */}
              <div className={`rounded-xl border p-4 transition-all duration-300 ${cciEnabled ? 'border-indigo-500/40 bg-indigo-500/[0.02]' : 'border-white/[0.04] bg-white/[0.01] opacity-60'}`}>
                <div className="flex items-center justify-between mb-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={cciEnabled}
                      onChange={() => handleToggle(cciEnabled, setCciEnabled)}
                      disabled={!cciEnabled && isStrategistLimitReached}
                      className="h-4 w-4 rounded border-white/10 bg-slate-900 text-indigo-500 accent-indigo-500 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                    />
                    <span className="text-xs font-bold text-slate-200">9. Commodity Channel Index (CCI)</span>
                  </label>
                  {cciEnabled && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-slate-500 font-bold uppercase">TF:</span>
                      <select
                        value={cciTimeframe}
                        onChange={(e) => setCciTimeframe(e.target.value)}
                        className="rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2 py-0.5 text-[11px] text-white outline-none font-bold"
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
                  )}
                </div>
                {cciEnabled && (
                  <div className="flex gap-3 pt-2">
                    <select
                      value={cciOperator}
                      onChange={(e) => setCciOperator(e.target.value)}
                      className="w-40 rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2 py-1.5 text-xs text-white outline-none font-semibold"
                    >
                      <option value="&lt;=">&lt;= Oversold/Less</option>
                      <option value="&gt;=">&gt;= Overbought/Greater</option>
                    </select>
                    <input
                      type="number"
                      value={cciThreshold}
                      onChange={(e) => setCciThreshold(e.target.value)}
                      className="flex-1 rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-3 py-1.5 text-xs text-white outline-none font-semibold font-mono"
                    />
                  </div>
                )}
              </div>

              {/* Average Directional Index (ADX) card */}
              <div className={`rounded-xl border p-4 transition-all duration-300 ${adxEnabled ? 'border-indigo-500/40 bg-indigo-500/[0.02]' : 'border-white/[0.04] bg-white/[0.01] opacity-60'}`}>
                <div className="flex items-center justify-between mb-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={adxEnabled}
                      onChange={() => handleToggle(adxEnabled, setAdxEnabled)}
                      disabled={!adxEnabled && isStrategistLimitReached}
                      className="h-4 w-4 rounded border-white/10 bg-slate-900 text-indigo-500 accent-indigo-500 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                    />
                    <span className="text-xs font-bold text-slate-200">10. Average Directional Index (ADX)</span>
                  </label>
                  {adxEnabled && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-slate-500 font-bold uppercase">TF:</span>
                      <select
                        value={adxTimeframe}
                        onChange={(e) => setAdxTimeframe(e.target.value)}
                        className="rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2 py-0.5 text-[11px] text-white outline-none font-bold"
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
                  )}
                </div>
                {adxEnabled && (
                  <div className="flex gap-3 pt-2">
                    <select
                      value={adxOperator}
                      onChange={(e) => setAdxOperator(e.target.value)}
                      className="w-40 rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2 py-1.5 text-xs text-white outline-none font-semibold"
                    >
                      <option value="&gt;=">&gt;= Trend Strength</option>
                      <option value="&lt;=">&lt;= Weak Trend</option>
                    </select>
                    <input
                      type="number"
                      value={adxThreshold}
                      onChange={(e) => setAdxThreshold(e.target.value)}
                      className="flex-1 rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-3 py-1.5 text-xs text-white outline-none font-semibold font-mono"
                    />
                  </div>
                )}
              </div>

              {/* Awesome Oscillator card */}
              <div className={`rounded-xl border p-4 transition-all duration-300 ${aoEnabled ? 'border-indigo-500/40 bg-indigo-500/[0.02]' : 'border-white/[0.04] bg-white/[0.01] opacity-60'}`}>
                <div className="flex items-center justify-between mb-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={aoEnabled}
                      onChange={() => handleToggle(aoEnabled, setAoEnabled)}
                      disabled={!aoEnabled && isStrategistLimitReached}
                      className="h-4 w-4 rounded border-white/10 bg-slate-900 text-indigo-500 accent-indigo-500 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                    />
                    <span className="text-xs font-bold text-slate-200">11. Awesome Oscillator (AO) Crossover</span>
                  </label>
                  {aoEnabled && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-slate-500 font-bold uppercase">TF:</span>
                      <select
                        value={aoTimeframe}
                        onChange={(e) => setAoTimeframe(e.target.value)}
                        className="rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2 py-0.5 text-[11px] text-white outline-none font-bold"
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
                  )}
                </div>
                {aoEnabled && (
                  <div className="pt-2">
                    <select
                      value={aoOperator}
                      onChange={(e) => setAoOperator(e.target.value)}
                      className="w-full rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs text-white outline-none font-semibold"
                    >
                      <option value="&gt;">Bullish: AO crosses above 0-line</option>
                      <option value="&lt;">Bearish: AO crosses below 0-line</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Momentum card */}
              <div className={`rounded-xl border p-4 transition-all duration-300 ${momEnabled ? 'border-indigo-500/40 bg-indigo-500/[0.02]' : 'border-white/[0.04] bg-white/[0.01] opacity-60'}`}>
                <div className="flex items-center justify-between mb-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={momEnabled}
                      onChange={() => handleToggle(momEnabled, setMomEnabled)}
                      disabled={!momEnabled && isStrategistLimitReached}
                      className="h-4 w-4 rounded border-white/10 bg-slate-900 text-indigo-500 accent-indigo-500 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                    />
                    <span className="text-xs font-bold text-slate-200">12. Momentum Indicator (10)</span>
                  </label>
                  {momEnabled && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-slate-500 font-bold uppercase">TF:</span>
                      <select
                        value={momTimeframe}
                        onChange={(e) => setMomTimeframe(e.target.value)}
                        className="rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2 py-0.5 text-[11px] text-white outline-none font-bold"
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
                  )}
                </div>
                {momEnabled && (
                  <div className="flex gap-3 pt-2">
                    <select
                      value={momOperator}
                      onChange={(e) => setMomOperator(e.target.value)}
                      className="w-40 rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2 py-1.5 text-xs text-white outline-none font-semibold"
                    >
                      <option value="&gt;=">&gt;= Greater/Bullish</option>
                      <option value="&lt;=">&lt;= Less/Bearish</option>
                    </select>
                    <input
                      type="number"
                      value={momThreshold}
                      onChange={(e) => setMomThreshold(e.target.value)}
                      className="flex-1 rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-3 py-1.5 text-xs text-white outline-none font-semibold font-mono"
                    />
                  </div>
                )}
              </div>

              {/* Stochastic RSI card */}
              <div className={`rounded-xl border p-4 transition-all duration-300 ${stochRsiEnabled ? 'border-indigo-500/40 bg-indigo-500/[0.02]' : 'border-white/[0.04] bg-white/[0.01] opacity-60'}`}>
                <div className="flex items-center justify-between mb-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={stochRsiEnabled}
                      onChange={() => handleToggle(stochRsiEnabled, setStochRsiEnabled)}
                      disabled={!stochRsiEnabled && isStrategistLimitReached}
                      className="h-4 w-4 rounded border-white/10 bg-slate-900 text-indigo-500 accent-indigo-500 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                    />
                    <span className="text-xs font-bold text-slate-200">13. Stochastic RSI Threshold</span>
                  </label>
                  {stochRsiEnabled && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-slate-500 font-bold uppercase">TF:</span>
                      <select
                        value={stochRsiTimeframe}
                        onChange={(e) => setStochRsiTimeframe(e.target.value)}
                        className="rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2 py-0.5 text-[11px] text-white outline-none font-bold"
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
                  )}
                </div>
                {stochRsiEnabled && (
                  <div className="flex gap-3 pt-2">
                    <select
                      value={stochRsiOperator}
                      onChange={(e) => setStochRsiOperator(e.target.value)}
                      className="w-40 rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2 py-1.5 text-xs text-white outline-none font-semibold"
                    >
                      <option value="&lt;=">&lt;= Oversold/Less</option>
                      <option value="&gt;=">&gt;= Overbought/Greater</option>
                    </select>
                    <input
                      type="number"
                      value={stochRsiThreshold}
                      onChange={(e) => setStochRsiThreshold(e.target.value)}
                      className="flex-1 rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-3 py-1.5 text-xs text-white outline-none font-semibold font-mono"
                    />
                  </div>
                )}
              </div>

              {/* Williams %R card */}
              <div className={`rounded-xl border p-4 transition-all duration-300 ${williamsEnabled ? 'border-indigo-500/40 bg-indigo-500/[0.02]' : 'border-white/[0.04] bg-white/[0.01] opacity-60'}`}>
                <div className="flex items-center justify-between mb-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={williamsEnabled}
                      onChange={() => handleToggle(williamsEnabled, setWilliamsEnabled)}
                      disabled={!williamsEnabled && isStrategistLimitReached}
                      className="h-4 w-4 rounded border-white/10 bg-slate-900 text-indigo-500 accent-indigo-500 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                    />
                    <span className="text-xs font-bold text-slate-200">14. Williams Percent Range (%R)</span>
                  </label>
                  {williamsEnabled && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-slate-500 font-bold uppercase">TF:</span>
                      <select
                        value={williamsTimeframe}
                        onChange={(e) => setWilliamsTimeframe(e.target.value)}
                        className="rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2 py-0.5 text-[11px] text-white outline-none font-bold"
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
                  )}
                </div>
                {williamsEnabled && (
                  <div className="flex gap-3 pt-2">
                    <select
                      value={williamsOperator}
                      onChange={(e) => setWilliamsOperator(e.target.value)}
                      className="w-40 rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2 py-1.5 text-xs text-white outline-none font-semibold"
                    >
                      <option value="&lt;=">&lt;= Oversold (e.g. -80)</option>
                      <option value="&gt;=">&gt;= Overbought (e.g. -20)</option>
                    </select>
                    <input
                      type="number"
                      value={williamsThreshold}
                      onChange={(e) => setWilliamsThreshold(e.target.value)}
                      className="flex-1 rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-3 py-1.5 text-xs text-white outline-none font-semibold font-mono"
                    />
                  </div>
                )}
              </div>

              {/* Ultimate Oscillator card */}
              <div className={`rounded-xl border p-4 transition-all duration-300 ${uoEnabled ? 'border-indigo-500/40 bg-indigo-500/[0.02]' : 'border-white/[0.04] bg-white/[0.01] opacity-60'}`}>
                <div className="flex items-center justify-between mb-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={uoEnabled}
                      onChange={() => handleToggle(uoEnabled, setUoEnabled)}
                      disabled={!uoEnabled && isStrategistLimitReached}
                      className="h-4 w-4 rounded border-white/10 bg-slate-900 text-indigo-500 accent-indigo-500 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                    />
                    <span className="text-xs font-bold text-slate-200">15. Ultimate Oscillator (UO)</span>
                  </label>
                  {uoEnabled && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-slate-500 font-bold uppercase">TF:</span>
                      <select
                        value={uoTimeframe}
                        onChange={(e) => setUoTimeframe(e.target.value)}
                        className="rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2 py-0.5 text-[11px] text-white outline-none font-bold"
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
                  )}
                </div>
                {uoEnabled && (
                  <div className="flex gap-3 pt-2">
                    <select
                      value={uoOperator}
                      onChange={(e) => setUoOperator(e.target.value)}
                      className="w-40 rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2 py-1.5 text-xs text-white outline-none font-semibold"
                    >
                      <option value="&lt;=">&lt;= Oversold/Less</option>
                      <option value="&gt;=">&gt;= Overbought/Greater</option>
                    </select>
                    <input
                      type="number"
                      value={uoThreshold}
                      onChange={(e) => setUoThreshold(e.target.value)}
                      className="flex-1 rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-3 py-1.5 text-xs text-white outline-none font-semibold font-mono"
                    />
                  </div>
                )}
              </div>

              {/* Ichimoku Cloud Base Line card */}
              <div className={`rounded-xl border p-4 transition-all duration-300 ${ichimokuEnabled ? 'border-indigo-500/40 bg-indigo-500/[0.02]' : 'border-white/[0.04] bg-white/[0.01] opacity-60'}`}>
                <div className="flex items-center justify-between mb-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={ichimokuEnabled}
                      onChange={() => handleToggle(ichimokuEnabled, setIchimokuEnabled)}
                      disabled={!ichimokuEnabled && isStrategistLimitReached}
                      className="h-4 w-4 rounded border-white/10 bg-slate-900 text-indigo-500 accent-indigo-500 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                    />
                    <span className="text-xs font-bold text-slate-200">16. Ichimoku Base Line (Kijun-Sen)</span>
                  </label>
                  {ichimokuEnabled && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-slate-500 font-bold uppercase">TF:</span>
                      <select
                        value={ichimokuTimeframe}
                        onChange={(e) => setIchimokuTimeframe(e.target.value)}
                        className="rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2 py-0.5 text-[11px] text-white outline-none font-bold"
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
                  )}
                </div>
                {ichimokuEnabled && (
                  <div className="pt-2">
                    <select
                      value={ichimokuOperator}
                      onChange={(e) => setIchimokuOperator(e.target.value)}
                      className="w-full rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs text-white outline-none font-semibold"
                    >
                      <option value="&gt;">Price &gt;= Ichimoku Base Line</option>
                      <option value="&lt;">Price &lt;= Ichimoku Base Line</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Volume Weighted Moving Average (VWMA) card */}
              <div className={`rounded-xl border p-4 transition-all duration-300 ${vwmaEnabled ? 'border-indigo-500/40 bg-indigo-500/[0.02]' : 'border-white/[0.04] bg-white/[0.01] opacity-60'}`}>
                <div className="flex items-center justify-between mb-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={vwmaEnabled}
                      onChange={() => handleToggle(vwmaEnabled, setVwmaEnabled)}
                      disabled={!vwmaEnabled && isStrategistLimitReached}
                      className="h-4 w-4 rounded border-white/10 bg-slate-900 text-indigo-500 accent-indigo-500 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                    />
                    <span className="text-xs font-bold text-slate-200">17. Volume Weighted Moving Average (VWMA)</span>
                  </label>
                  {vwmaEnabled && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-slate-500 font-bold uppercase">TF:</span>
                      <select
                        value={vwmaTimeframe}
                        onChange={(e) => setVwmaTimeframe(e.target.value)}
                        className="rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2 py-0.5 text-[11px] text-white outline-none font-bold"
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
                  )}
                </div>
                {vwmaEnabled && (
                  <div className="pt-2">
                    <select
                      value={vwmaOperator}
                      onChange={(e) => setVwmaOperator(e.target.value)}
                      className="w-full rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs text-white outline-none font-semibold"
                    >
                      <option value="&gt;">Price &gt;= VWMA (20)</option>
                      <option value="&lt;">Price &lt;= VWMA (20)</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Hull Moving Average (HMA) card */}
              <div className={`rounded-xl border p-4 transition-all duration-300 ${hmaEnabled ? 'border-indigo-500/40 bg-indigo-500/[0.02]' : 'border-white/[0.04] bg-white/[0.01] opacity-60'}`}>
                <div className="flex items-center justify-between mb-2">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={hmaEnabled}
                      onChange={() => handleToggle(hmaEnabled, setHmaEnabled)}
                      disabled={!hmaEnabled && isStrategistLimitReached}
                      className="h-4 w-4 rounded border-white/10 bg-slate-900 text-indigo-500 accent-indigo-500 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40"
                    />
                    <span className="text-xs font-bold text-slate-200">18. Hull Moving Average (HMA)</span>
                  </label>
                  {hmaEnabled && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-slate-500 font-bold uppercase">TF:</span>
                      <select
                        value={hmaTimeframe}
                        onChange={(e) => setHmaTimeframe(e.target.value)}
                        className="rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2 py-0.5 text-[11px] text-white outline-none font-bold"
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
                  )}
                </div>
                {hmaEnabled && (
                  <div className="pt-2">
                    <select
                      value={hmaOperator}
                      onChange={(e) => setHmaOperator(e.target.value)}
                      className="w-full rounded-lg border border-white/[0.07] bg-[var(--bg-input)] px-2.5 py-1.5 text-xs text-white outline-none font-semibold"
                    >
                      <option value="&gt;">Price &gt;= HMA (9)</option>
                      <option value="&lt;">Price &lt;= HMA (9)</option>
                    </select>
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
                className="rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-5 py-2 text-sm font-bold text-white shadow-[0_0_15px_rgba(99,102,241,0.3)] transition hover:-translate-y-0.5 cursor-pointer font-mono"
              >
                {initialRule ? "Save Changes & Re-save" : "Save & Activate Rule"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
