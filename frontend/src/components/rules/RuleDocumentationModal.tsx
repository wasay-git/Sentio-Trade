// ============================================================================
// SENTIO TRADE — RULE CREATION & STRATEGY DOCUMENTATION MODAL
// Comprehensive technical guide explaining multi-condition logic & recipes
// ============================================================================

"use client";

import { useState } from "react";

interface RuleDocumentationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUseRecipe?: (recipe: any) => void;
}

export function RuleDocumentationModal({
  isOpen,
  onClose,
  onUseRecipe,
}: RuleDocumentationModalProps) {
  const [activeTab, setActiveTab] = useState<"logic" | "indicators" | "recipes">("recipes");

  if (!isOpen) return null;

  const recipes = [
    {
      title: "Triple Oversold Bounce",
      description: "Catches high-probability relief bounces after prolonged capitulation without catching falling knives.",
      operator: "AND",
      conditions: [
        { type: "RSI_THRESHOLD", timeframe: "1h", operator: "<=", value: 30 },
        { type: "VOLUME_SPIKE", timeframe: "1h", multiplier: 2.0 },
        { type: "STOCHASTIC", timeframe: "15m", operator: "<=", value: 20 },
      ],
      timeframeNote: "Combines 1h macro oversold conditions with 15m micro timing.",
      cooldown: 60,
    },
    {
      title: "Golden Cross Trend Breakout",
      description: "Signals institutional momentum continuation when short-term moving averages overtake long-term trendlines with volume confirmation.",
      operator: "AND",
      conditions: [
        { type: "EMA_CROSSOVER", timeframe: "1h", fastPeriod: 20, slowPeriod: 50, direction: "BULLISH" },
        { type: "VOLUME_SPIKE", timeframe: "15m", multiplier: 1.8 },
        { type: "BOLLINGER_BAND_BREAKOUT", timeframe: "1h", band: "UPPER" },
      ],
      timeframeNote: "Filters out false breakouts by requiring both volume surge and upper band breach.",
      cooldown: 120,
    },
    {
      title: "Reversal Exhaustion Squeeze",
      description: "Identifies trend exhaustion in consolidation ranges before the major volatility expansion begins.",
      operator: "AND",
      conditions: [
        { type: "MACD_CROSSOVER", timeframe: "1h", direction: "BULLISH" },
        { type: "RSI_THRESHOLD", timeframe: "1h", operator: ">=", value: 45 },
        { type: "ADX_STRENGTH", timeframe: "1h", operator: ">=", value: 25 },
      ],
      timeframeNote: "Validates directional strength with ADX to ensure momentum is not stalling.",
      cooldown: 90,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative flex max-h-[85vh] w-full max-w-3xl flex-col rounded-2xl border border-white/[0.1] bg-slate-950/95 shadow-2xl overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4 bg-slate-900/60">
          <div>
            <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
              <svg className="w-4 h-4 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
              <span>Rule Builder Guide & Strategy Recipes</span>
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Learn how to stack conditions with zero false alarms.
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.06] hover:text-white transition"
          >
            ✕
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-white/[0.06] bg-slate-900/30 px-6 gap-4 text-xs font-semibold">
          <button
            onClick={() => setActiveTab("recipes")}
            className={`py-3 border-b-2 transition ${
              activeTab === "recipes"
                ? "border-indigo-400 text-indigo-400"
                : "border-transparent text-slate-400 hover:text-white"
            }`}
          >
            Strategy Recipes (Ready-to-Use)
          </button>
          <button
            onClick={() => setActiveTab("logic")}
            className={`py-3 border-b-2 transition ${
              activeTab === "logic"
                ? "border-indigo-400 text-indigo-400"
                : "border-transparent text-slate-400 hover:text-white"
            }`}
          >
            Confluence Logic (AND vs OR)
          </button>
          <button
            onClick={() => setActiveTab("indicators")}
            className={`py-3 border-b-2 transition ${
              activeTab === "indicators"
                ? "border-indigo-400 text-indigo-400"
                : "border-transparent text-slate-400 hover:text-white"
            }`}
          >
            Avoiding Alert Fatigue
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs text-slate-300 leading-relaxed">
          {activeTab === "recipes" && (
            <div className="space-y-4">
              <p className="text-slate-400 text-[11px]">
                Below are tested institutional multi-condition setups. Choose one to study its logic or apply it to your alert rules:
              </p>

              <div className="space-y-4">
                {recipes.map((r, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-white/[0.08] bg-slate-900/60 p-4 space-y-3 hover:border-indigo-500/30 transition"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-white text-sm tracking-wide">{r.title}</h4>
                      <span className="rounded bg-indigo-500/20 text-indigo-300 text-[10px] font-bold px-2 py-0.5 font-mono">
                        Logic: {r.operator}
                      </span>
                    </div>

                    <p className="text-slate-400 text-[11px]">{r.description}</p>

                    <div className="rounded-lg bg-black/40 border border-white/[0.05] p-3 space-y-1.5 font-mono text-[11px]">
                      <div className="text-slate-500 text-[10px] uppercase font-bold">Stacked Conditions:</div>
                      {r.conditions.map((c: any, i) => (
                        <div key={i} className="text-indigo-300 flex items-center gap-1.5">
                          <span>•</span>
                          <span>
                            {c.timeframe} {c.type}: {c.operator || c.direction || `${c.multiplier}x`} {c.value || ""}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                      <span>{r.timeframeNote}</span>
                      <span>Cooldown: {r.cooldown}m</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "logic" && (
            <div className="space-y-4">
              <div className="rounded-xl border border-indigo-500/20 bg-indigo-950/20 p-4 space-y-2">
                <h4 className="font-bold text-indigo-300 text-sm">Understanding Boolean Confluence</h4>
                <p className="text-slate-300 text-xs">
                  Sentio Trade separates itself from ordinary single-price alarm tools by evaluating multiple indicators simultaneously.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-xl border border-white/[0.08] bg-slate-900/60 p-4 space-y-2">
                  <span className="font-mono font-bold text-emerald-400 text-xs uppercase block">
                    Operator: AND (Strict Confluence)
                  </span>
                  <p className="text-[11px] text-slate-400">
                    Alert triggers <strong>ONLY</strong> when ALL conditions are true at the exact same moment.
                  </p>
                  <p className="text-[11px] text-slate-300 italic">
                    Example: Price inside Support Zone AND RSI &lt; 30 AND Volume Surge &gt; 2.0x.
                  </p>
                  <span className="text-[10px] text-emerald-400 block font-semibold">
                    Best for: High-conviction entries, eliminating 90% of false breakouts.
                  </span>
                </div>

                <div className="rounded-xl border border-white/[0.08] bg-slate-900/60 p-4 space-y-2">
                  <span className="font-mono font-bold text-purple-400 text-xs uppercase block">
                    Operator: OR (Flexible Watch)
                  </span>
                  <p className="text-[11px] text-slate-400">
                    Alert triggers when <strong>ANY</strong> of your conditions is met.
                  </p>
                  <p className="text-[11px] text-slate-300 italic">
                    Example: Price hits Take-Profit $68,000 OR RSI reaches extreme overbought &gt; 80.
                  </p>
                  <span className="text-[10px] text-purple-400 block font-semibold">
                    Best for: Multi-scenario profit taking and risk protection alerts.
                  </span>
                </div>
              </div>
            </div>
          )}

          {activeTab === "indicators" && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 space-y-3">
                <h4 className="font-bold text-white text-sm">How to Avoid Alert Fatigue</h4>
                <p className="text-slate-400 text-xs leading-relaxed">
                  The #1 killer of trader discipline is getting spammed by dozens of noisy notifications every hour. Sentio Trade gives you two critical mechanisms to prevent this:
                </p>

                <div className="space-y-2 text-xs">
                  <div className="border-l-2 border-indigo-500 pl-3 py-0.5">
                    <strong className="text-white">1. Multi-Timeframe Confirmation:</strong> Never set an alert based only on a 1-minute chart. Pair a macro condition (e.g. 1h or 4h EMA trend) with a micro trigger (15m RSI) to ensure structural context.
                  </div>
                  <div className="border-l-2 border-indigo-500 pl-3 py-0.5">
                    <strong className="text-white">2. Cooldown Timer:</strong> Every rule has a configurable cooldown (e.g. 60 or 120 minutes). Once triggered, the engine suppresses repeated triggers until the cooldown expires, ensuring you only receive one alert per structural wave.
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="border-t border-white/[0.08] bg-slate-900/80 px-6 py-3.5 flex justify-end">
          <button
            onClick={onClose}
            className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white hover:bg-indigo-500 transition"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
}
