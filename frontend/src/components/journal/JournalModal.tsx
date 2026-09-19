// ============================================================================
// SENTIO TRADE — INTERACTIVE TRADE JOURNAL MODAL
// Real-time P&L / R-Multiple auto-calculation, Confluences & Mindset Tagging
// ============================================================================

"use client";

import { useState, useEffect, useMemo } from "react";
import type { JournalEntry } from "@/lib/types";

interface JournalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (entry: Partial<JournalEntry>) => Promise<void>;
  initialData?: JournalEntry | null;
}

const COMMON_SYMBOLS = ["BTCUSDT", "ETHUSDT", "SOLUSDT", "NVDA", "AAPL", "EURUSD"];

const DEFAULT_CONFLUENCES = [
  "4H Key Level",
  "15m RSI Divergence",
  "VWAP Bounce",
  "Break & Retest",
  "Volume Spike",
  "MACD Crossover",
  "Order Block",
  "EMA Trend Follow",
  "Liquidity Sweep",
  "News Catalyst",
];

const EMOTIONS = [
  { id: "Disciplined", label: "Disciplined", icon: "🧘", desc: "Followed trading plan strictly", safe: true },
  { id: "Confident", label: "Confident", icon: "🔥", desc: "High conviction confluence setup", safe: true },
  { id: "Calm", label: "Calm / Steady", icon: "⚖️", desc: "Composed, objective mindset", safe: true },
  { id: "FOMO", label: "FOMO", icon: "⚠️", desc: "Chased move without proper entry", safe: false },
  { id: "Revenge", label: "Revenge", icon: "😡", desc: "Urge to win back past loss", safe: false },
  { id: "Anxious", label: "Anxious", icon: "😰", desc: "Oversized or fearful execution", safe: false },
];

export function JournalModal({ isOpen, onClose, onSave, initialData }: JournalModalProps) {
  const [symbol, setSymbol] = useState("BTCUSDT");
  const [direction, setDirection] = useState<"LONG" | "SHORT">("LONG");
  const [entryPrice, setEntryPrice] = useState<string>("");
  const [exitPrice, setExitPrice] = useState<string>("");
  const [stopLoss, setStopLoss] = useState<string>("");
  const [takeProfit, setTakeProfit] = useState<string>("");
  const [positionSize, setPositionSize] = useState<string>("1000");
  const [confluences, setConfluences] = useState<string[]>([]);
  const [customConfluence, setCustomConfluence] = useState("");
  const [emotionalState, setEmotionalState] = useState("Disciplined");
  const [rating, setRating] = useState<number>(8);
  const [notes, setNotes] = useState("");
  const [lessonsLearned, setLessonsLearned] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) {
      setSymbol(initialData.symbol || "BTCUSDT");
      setDirection(initialData.direction || "LONG");
      setEntryPrice(initialData.entryPrice ? String(initialData.entryPrice) : "");
      setExitPrice(initialData.exitPrice ? String(initialData.exitPrice) : "");
      setStopLoss(initialData.stopLoss ? String(initialData.stopLoss) : "");
      setTakeProfit(initialData.takeProfit ? String(initialData.takeProfit) : "");
      setPositionSize(initialData.positionSize ? String(initialData.positionSize) : "1000");
      setConfluences(initialData.setupConfluence || []);
      setEmotionalState(initialData.emotionalState || "Disciplined");
      setRating(initialData.rating || 8);
      setNotes(initialData.notes || "");
      setLessonsLearned(initialData.lessonsLearned || "");
    } else {
      setSymbol("BTCUSDT");
      setDirection("LONG");
      setEntryPrice("");
      setExitPrice("");
      setStopLoss("");
      setTakeProfit("");
      setPositionSize("1000");
      setConfluences(["4H Key Level", "Volume Spike"]);
      setEmotionalState("Disciplined");
      setRating(8);
      setNotes("");
      setLessonsLearned("");
    }
    setErrorMsg(null);
  }, [initialData, isOpen]);

  // Real-time Auto-Math Computation
  const liveCalculations = useMemo(() => {
    const entry = parseFloat(entryPrice);
    const exit = parseFloat(exitPrice);
    const sl = parseFloat(stopLoss);
    const size = parseFloat(positionSize) || 1000;

    if (isNaN(entry) || entry <= 0) {
      return { pnlPct: null, pnlDollar: null, rMultiple: null, outcome: "OPEN" as const };
    }

    if (isNaN(exit) || exit <= 0) {
      return { pnlPct: null, pnlDollar: null, rMultiple: null, outcome: "OPEN" as const };
    }

    // P&L %
    const pnlPct = direction === "LONG"
      ? ((exit - entry) / entry) * 100
      : ((entry - exit) / entry) * 100;

    // Dollar P&L
    const pnlDollar = (pnlPct / 100) * size;

    // R-Multiple
    let rMultiple: number | null = null;
    if (!isNaN(sl) && sl > 0 && Math.abs(entry - sl) > 0.0000001) {
      const riskPerUnit = Math.abs(entry - sl);
      const gainPerUnit = direction === "LONG" ? (exit - entry) : (entry - exit);
      rMultiple = gainPerUnit / riskPerUnit;
    }

    // Outcome
    let outcome: "WIN" | "LOSS" | "BREAKEVEN" = "BREAKEVEN";
    if (pnlPct > 0.05) outcome = "WIN";
    else if (pnlPct < -0.05) outcome = "LOSS";

    return {
      pnlPct: parseFloat(pnlPct.toFixed(2)),
      pnlDollar: parseFloat(pnlDollar.toFixed(2)),
      rMultiple: rMultiple !== null ? parseFloat(rMultiple.toFixed(2)) : null,
      outcome,
    };
  }, [entryPrice, exitPrice, stopLoss, positionSize, direction]);

  if (!isOpen) return null;

  const toggleConfluence = (item: string) => {
    setConfluences((prev) =>
      prev.includes(item) ? prev.filter((c) => c !== item) : [...prev, item]
    );
  };

  const handleAddCustomConfluence = (e: React.KeyboardEvent | React.MouseEvent) => {
    if ("key" in e && e.key !== "Enter") return;
    const trimmed = customConfluence.trim();
    if (trimmed && !confluences.includes(trimmed)) {
      setConfluences((prev) => [...prev, trimmed]);
      setCustomConfluence("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const entryNum = parseFloat(entryPrice);
    if (isNaN(entryNum) || entryNum <= 0) {
      setErrorMsg("Please enter a valid entry price.");
      return;
    }

    const payload: Partial<JournalEntry> = {
      symbol: symbol.trim().toUpperCase(),
      direction,
      entryPrice: entryNum,
      exitPrice: exitPrice ? parseFloat(exitPrice) : null,
      stopLoss: stopLoss ? parseFloat(stopLoss) : null,
      takeProfit: takeProfit ? parseFloat(takeProfit) : null,
      positionSize: parseFloat(positionSize) || 1000,
      setupConfluence: confluences,
      emotionalState,
      rating,
      notes: notes.trim(),
      lessonsLearned: lessonsLearned.trim(),
    };

    try {
      setIsSubmitting(true);
      await onSave(payload);
      onClose();
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to save journal trade.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl rounded-2xl border border-white/[0.1] bg-slate-950 p-6 shadow-2xl transition-all my-8 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-500 to-purple-500 text-lg shadow-lg shadow-indigo-500/20">
              📓
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-wide">
                {initialData ? "Edit Journal Entry" : "Log Trade to Journal"}
              </h2>
              <p className="text-xs text-slate-400">
                Live risk-to-reward auto-math, confluences & emotional discipline tracking
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-white/[0.06] hover:text-white transition"
          >
            ✕
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300 font-medium">
            ⚠️ {errorMsg}
          </div>
        )}

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto pr-1 space-y-5">
          {/* Row 1: Symbol & Direction */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Asset Symbol
              </label>
              <input
                type="text"
                value={symbol}
                onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                placeholder="e.g. BTCUSDT, NVDA"
                className="w-full rounded-lg border border-white/[0.1] bg-slate-900/90 px-3.5 py-2 text-sm font-bold text-white placeholder-slate-500 focus:border-indigo-400 focus:outline-none focus:ring-1 focus:ring-indigo-400"
                required
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {COMMON_SYMBOLS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSymbol(s)}
                    className={`rounded px-2 py-0.5 text-[11px] font-medium transition ${
                      symbol === s
                        ? "bg-indigo-500/30 text-indigo-300 border border-indigo-400/40"
                        : "bg-white/[0.04] text-slate-400 hover:bg-white/[0.08] hover:text-slate-200"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Trade Direction
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDirection("LONG")}
                  className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-bold transition ${
                    direction === "LONG"
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/50 shadow-lg shadow-emerald-500/10"
                      : "bg-slate-900/60 text-slate-400 border border-white/[0.06] hover:bg-white/[0.04]"
                  }`}
                >
                  <span>📈</span> LONG
                </button>
                <button
                  type="button"
                  onClick={() => setDirection("SHORT")}
                  className={`flex items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-bold transition ${
                    direction === "SHORT"
                      ? "bg-rose-500/20 text-rose-300 border border-rose-500/50 shadow-lg shadow-rose-500/10"
                      : "bg-slate-900/60 text-slate-400 border border-white/[0.06] hover:bg-white/[0.04]"
                  }`}
                >
                  <span>📉</span> SHORT
                </button>
              </div>
            </div>
          </div>

          {/* Row 2: Prices & Position Size */}
          <div className="rounded-xl border border-white/[0.08] bg-slate-900/40 p-4 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Entry Price ($) <span className="text-rose-400">*</span>
                </label>
                <input
                  type="number"
                  step="any"
                  value={entryPrice}
                  onChange={(e) => setEntryPrice(e.target.value)}
                  placeholder="64000"
                  className="w-full rounded-lg border border-white/[0.1] bg-slate-950 px-3 py-1.5 text-xs font-mono font-semibold text-white focus:border-indigo-400 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Exit Price ($)
                </label>
                <input
                  type="number"
                  step="any"
                  value={exitPrice}
                  onChange={(e) => setExitPrice(e.target.value)}
                  placeholder="Optional if Open"
                  className="w-full rounded-lg border border-white/[0.1] bg-slate-950 px-3 py-1.5 text-xs font-mono font-semibold text-white focus:border-indigo-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Stop Loss ($)
                </label>
                <input
                  type="number"
                  step="any"
                  value={stopLoss}
                  onChange={(e) => setStopLoss(e.target.value)}
                  placeholder="62500"
                  className="w-full rounded-lg border border-white/[0.1] bg-slate-950 px-3 py-1.5 text-xs font-mono font-semibold text-rose-300 focus:border-rose-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  Take Profit ($)
                </label>
                <input
                  type="number"
                  step="any"
                  value={takeProfit}
                  onChange={(e) => setTakeProfit(e.target.value)}
                  placeholder="67000"
                  className="w-full rounded-lg border border-white/[0.1] bg-slate-950 px-3 py-1.5 text-xs font-mono font-semibold text-emerald-300 focus:border-emerald-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-300">
                Position Size ($ Notional)
              </label>
              <div className="w-40">
                <input
                  type="number"
                  step="any"
                  value={positionSize}
                  onChange={(e) => setPositionSize(e.target.value)}
                  placeholder="1000"
                  className="w-full rounded-lg border border-white/[0.1] bg-slate-950 px-3 py-1.5 text-xs font-mono font-semibold text-white text-right focus:border-indigo-400 focus:outline-none"
                />
              </div>
            </div>

            {/* Live Real-Time Auto-Math Preview Panel */}
            <div className="mt-2 rounded-lg border border-indigo-500/20 bg-indigo-950/30 p-3">
              <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-indigo-300 mb-2">
                <span>⚡ Live Trade Analytics Preview</span>
                <span
                  className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                    liveCalculations.outcome === "WIN"
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                      : liveCalculations.outcome === "LOSS"
                      ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                      : liveCalculations.outcome === "BREAKEVEN"
                      ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                      : "bg-blue-500/20 text-blue-300 border border-blue-500/30"
                  }`}
                >
                  {liveCalculations.outcome === "OPEN" ? "🔵 OPEN TRADE" : liveCalculations.outcome}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded bg-slate-900/80 p-2 border border-white/[0.05]">
                  <span className="text-[10px] text-slate-400 block">Return %</span>
                  <span
                    className={`text-sm font-bold font-mono ${
                      liveCalculations.pnlPct === null
                        ? "text-slate-500"
                        : liveCalculations.pnlPct >= 0
                        ? "text-emerald-400"
                        : "text-rose-400"
                    }`}
                  >
                    {liveCalculations.pnlPct !== null
                      ? `${liveCalculations.pnlPct >= 0 ? "+" : ""}${liveCalculations.pnlPct}%`
                      : "—"}
                  </span>
                </div>

                <div className="rounded bg-slate-900/80 p-2 border border-white/[0.05]">
                  <span className="text-[10px] text-slate-400 block">Net P&L ($)</span>
                  <span
                    className={`text-sm font-bold font-mono ${
                      liveCalculations.pnlDollar === null
                        ? "text-slate-500"
                        : liveCalculations.pnlDollar >= 0
                        ? "text-emerald-400"
                        : "text-rose-400"
                    }`}
                  >
                    {liveCalculations.pnlDollar !== null
                      ? `${liveCalculations.pnlDollar >= 0 ? "+$" : "-$"}${Math.abs(
                          liveCalculations.pnlDollar
                        ).toFixed(2)}`
                      : "—"}
                  </span>
                </div>

                <div className="rounded bg-slate-900/80 p-2 border border-white/[0.05]">
                  <span className="text-[10px] text-slate-400 block">R-Multiple</span>
                  <span
                    className={`text-sm font-bold font-mono ${
                      liveCalculations.rMultiple === null
                        ? "text-slate-500"
                        : liveCalculations.rMultiple >= 0
                        ? "text-emerald-400"
                        : "text-rose-400"
                    }`}
                  >
                    {liveCalculations.rMultiple !== null
                      ? `${liveCalculations.rMultiple >= 0 ? "+" : ""}${liveCalculations.rMultiple}R`
                      : "—"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Row 3: Confluences Stack */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Setup Confluence Stack ({confluences.length} selected)
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2.5">
              {DEFAULT_CONFLUENCES.map((item) => {
                const selected = confluences.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleConfluence(item)}
                    className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                      selected
                        ? "bg-indigo-500 text-white font-semibold shadow-sm shadow-indigo-500/30"
                        : "bg-white/[0.05] text-slate-400 hover:bg-white/[0.1] hover:text-slate-200"
                    }`}
                  >
                    {selected ? "✓ " : "+ "}
                    {item}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={customConfluence}
                onChange={(e) => setCustomConfluence(e.target.value)}
                onKeyDown={handleAddCustomConfluence}
                placeholder="Add custom confluence trigger..."
                className="flex-1 rounded-lg border border-white/[0.08] bg-slate-900/70 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-indigo-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddCustomConfluence}
                className="rounded-lg bg-indigo-500/20 border border-indigo-500/40 px-3 py-1.5 text-xs font-semibold text-indigo-300 hover:bg-indigo-500/30 transition"
              >
                Add
              </button>
            </div>
          </div>

          {/* Row 4: Psychology & Mindset */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Trader Mindset & Emotion
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {EMOTIONS.map((item) => {
                const isSelected = emotionalState === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setEmotionalState(item.id)}
                    className={`flex flex-col items-start p-2.5 rounded-xl border transition text-left ${
                      isSelected
                        ? item.safe
                          ? "border-emerald-500/50 bg-emerald-500/10 shadow-lg shadow-emerald-500/10"
                          : "border-rose-500/50 bg-rose-500/10 shadow-lg shadow-rose-500/10"
                        : "border-white/[0.06] bg-slate-900/50 hover:bg-white/[0.04]"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="text-base">{item.icon}</span>
                      <span
                        className={`text-xs font-bold ${
                          isSelected
                            ? item.safe
                              ? "text-emerald-300"
                              : "text-rose-300"
                            : "text-slate-300"
                        }`}
                      >
                        {item.label}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 line-clamp-1">{item.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 5: Setup Rating Slider */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-300">
                Setup Execution Quality ({rating} / 10)
              </label>
              <span
                className={`text-[11px] font-bold ${
                  rating >= 8 ? "text-emerald-400" : rating >= 6 ? "text-blue-400" : "text-rose-400"
                }`}
              >
                {rating >= 9
                  ? "GOD TIER EXECUTION"
                  : rating >= 7
                  ? "SOLID PLAYBOOK TRADE"
                  : rating >= 5
                  ? "MEDIOCRE"
                  : "POOR EXECUTION"}
              </span>
            </div>
            <input
              type="range"
              min="1"
              max="10"
              value={rating}
              onChange={(e) => setRating(parseInt(e.target.value, 10))}
              className="w-full accent-indigo-500 cursor-pointer"
            />
          </div>

          {/* Row 6: Notes & Lessons Learned */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Trade Thesis & Execution Notes
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Key drivers, market context, catalysts, reasons for taking the trade..."
                className="w-full rounded-lg border border-white/[0.08] bg-slate-900/80 p-2.5 text-xs text-white placeholder-slate-500 focus:border-indigo-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Post-Mortem Lessons & Next Improvement
              </label>
              <textarea
                rows={2}
                value={lessonsLearned}
                onChange={(e) => setLessonsLearned(e.target.value)}
                placeholder="Did you follow your stop loss? Did you take profit too early? What did this trade teach you?"
                className="w-full rounded-lg border border-white/[0.08] bg-slate-900/80 p-2.5 text-xs text-white placeholder-slate-500 focus:border-indigo-400 focus:outline-none"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="border-t border-white/[0.08] pt-4 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/[0.1] px-4 py-2 text-xs font-semibold text-slate-400 hover:bg-white/[0.04] hover:text-white transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-lg bg-gradient-to-r from-indigo-500 to-purple-600 px-5 py-2 text-xs font-bold text-white shadow-lg shadow-indigo-500/25 hover:from-indigo-400 hover:to-purple-500 transition hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
            >
              {isSubmitting ? "Saving..." : initialData ? "Update Trade" : "Log Trade to Journal"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
