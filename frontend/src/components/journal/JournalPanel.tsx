// ============================================================================
// SENTIO TRADE — TRADING JOURNAL & PERFORMANCE ANALYTICS PANEL
// Executive KPIs, Trade Bro Psychological Insights, Timeline & Table Views, CSV Export
// ============================================================================

"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { api } from "@/lib/api";
import type { JournalEntry, JournalStats } from "@/lib/types";
import { JournalModal } from "./JournalModal";

interface JournalPanelProps {
  user: any;
}

export function JournalPanel({ user }: JournalPanelProps) {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [stats, setStats] = useState<JournalStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchSymbol, setSearchSymbol] = useState("");
  const [outcomeFilter, setOutcomeFilter] = useState<string>("ALL");
  const [viewMode, setViewMode] = useState<"timeline" | "table">("timeline");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);
  const [expandedEntryId, setExpandedEntryId] = useState<string | null>(null);

  const loadJournalData = useCallback(async () => {
    try {
      setIsLoading(true);
      const [entriesRes, statsRes] = await Promise.allSettled([
        api.getJournalEntries({ userId: user?.id }),
        api.getJournalStats(user?.id),
      ]);
      if (entriesRes.status === "fulfilled") {
        setEntries(entriesRes.value || []);
      }
      if (statsRes.status === "fulfilled") {
        setStats(statsRes.value);
      }
    } catch (err) {
      console.error("[JournalPanel] Failed to load data:", err);
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadJournalData();
  }, [loadJournalData]);

  // Filtered entries
  const filteredEntries = useMemo(() => {
    return entries.filter((e) => {
      const matchSymbol = searchSymbol.trim() === "" || e.symbol.toUpperCase().includes(searchSymbol.trim().toUpperCase());
      const matchOutcome = outcomeFilter === "ALL" || e.outcome === outcomeFilter;
      return matchSymbol && matchOutcome;
    });
  }, [entries, searchSymbol, outcomeFilter]);

  // Handle Save (Create or Update)
  const handleSaveEntry = async (data: Partial<JournalEntry>) => {
    if (editingEntry) {
      await api.updateJournalEntry(editingEntry.id, { ...data, userId: user?.id });
    } else {
      await api.createJournalEntry({ ...data, userId: user?.id });
    }
    await loadJournalData();
  };

  // Handle Delete
  const handleDeleteEntry = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this trade from your journal?")) return;
    try {
      await api.deleteJournalEntry(id, user?.id);
      await loadJournalData();
    } catch (err) {
      console.error("[JournalPanel] Delete error:", err);
    }
  };

  // Seed initial sample data if empty
  const handleSeedSamples = async () => {
    const samples: Partial<JournalEntry>[] = [
      {
        symbol: "BTCUSDT",
        direction: "LONG",
        entryPrice: 62400,
        exitPrice: 65100,
        stopLoss: 61500,
        takeProfit: 66000,
        positionSize: 2000,
        setupConfluence: ["4H Key Level", "15m RSI Divergence", "Volume Spike"],
        emotionalState: "Disciplined",
        rating: 9,
        notes: "Clean sweep of Monday lows followed by aggressive 15m RSI bullish divergence and reclaim of VWAP.",
        lessonsLearned: "Patience paid off. Held through minor pullback without panic closing.",
      },
      {
        symbol: "ETHUSDT",
        direction: "SHORT",
        entryPrice: 1910,
        exitPrice: 1945,
        stopLoss: 1930,
        takeProfit: 1840,
        positionSize: 1500,
        setupConfluence: ["Trendline Break"],
        emotionalState: "FOMO",
        rating: 4,
        notes: "Entered without waiting for 1h candle close confirmation. Chased the red candle down.",
        lessonsLearned: "Never short into major daily support without multi-timeframe confirmation.",
      },
      {
        symbol: "SOLUSDT",
        direction: "LONG",
        entryPrice: 71.50,
        exitPrice: 78.20,
        stopLoss: 69.80,
        takeProfit: 80.00,
        positionSize: 1000,
        setupConfluence: ["Order Block", "EMA Trend Follow", "Volume Spike"],
        emotionalState: "Confident",
        rating: 10,
        notes: "Textbook 1h order block test on high volume. Scaled out 75% at local resistance.",
        lessonsLearned: "Let winners run to target. Scaling out locked in solid R-multiple.",
      },
      {
        symbol: "NVDA",
        direction: "LONG",
        entryPrice: 124.50,
        exitPrice: null,
        stopLoss: 121.00,
        takeProfit: 132.00,
        positionSize: 1200,
        setupConfluence: ["Break & Retest", "News Catalyst"],
        emotionalState: "Disciplined",
        rating: 8,
        notes: "Post-earnings consolidation breakout. Trade currently open and riding trend.",
        lessonsLearned: "Monitoring daily close for trailing stop adjustment.",
      },
    ];

    try {
      setIsLoading(true);
      for (const sample of samples) {
        await api.createJournalEntry({ ...sample, userId: user?.id });
      }
      await loadJournalData();
    } catch (err) {
      console.error("[JournalPanel] Seed error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  // Export to CSV
  const handleExportCSV = () => {
    if (entries.length === 0) return;

    const headers = [
      "Date",
      "Symbol",
      "Direction",
      "Outcome",
      "Entry Price",
      "Exit Price",
      "Stop Loss",
      "Take Profit",
      "Position Size",
      "Return %",
      "Net PnL ($)",
      "R-Multiple",
      "Emotion",
      "Rating",
      "Confluences",
      "Notes",
    ];

    const rows = entries.map((e) => [
      `"${new Date(e.enteredAt).toLocaleString()}"`,
      `"${e.symbol}"`,
      `"${e.direction}"`,
      `"${e.outcome}"`,
      e.entryPrice,
      e.exitPrice ?? "",
      e.stopLoss ?? "",
      e.takeProfit ?? "",
      e.positionSize,
      e.pnlPercentage ?? "",
      e.pnl ?? "",
      e.rMultiple ?? "",
      `"${e.emotionalState}"`,
      e.rating,
      `"${(e.setupConfluence || []).join("; ")}"`,
      `"${(e.notes || "").replace(/"/g, '""')}"`,
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `Sentio_Trade_Journal_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Trade Bro psychological insight message
  const tradeBroPsychInsight = useMemo(() => {
    if (!stats || stats.totalTrades === 0) return null;

    const fomoOrRevenge = stats.emotionBreakdown.filter(
      (b) => b.emotion.includes("FOMO") || b.emotion.includes("Revenge")
    );
    const safeEmotions = stats.emotionBreakdown.filter(
      (b) => b.emotion.includes("Disciplined") || b.emotion.includes("Confident") || b.emotion.includes("Calm")
    );

    const fomoTotalTrades = fomoOrRevenge.reduce((acc, cur) => acc + cur.count, 0);
    const fomoLossPnl = fomoOrRevenge.reduce((acc, cur) => acc + (cur.avgPnl * cur.count), 0);

    const safeWins = safeEmotions.reduce((acc, cur) => acc + (cur.winRate * cur.count) / 100, 0);
    const safeCount = safeEmotions.reduce((acc, cur) => acc + cur.count, 0);
    const safeWinRate = safeCount > 0 ? (safeWins / safeCount) * 100 : 0;

    if (fomoTotalTrades > 0 && fomoLossPnl < 0) {
      return {
        tone: "warning",
        title: "Trade Bro Post-Mortem Insight",
        message: `Bro, when trading with Disciplined or Confident conviction, your win rate sits at ${safeWinRate.toFixed(
          0
        )}%! However, impulsive FOMO & Revenge entries cost you -$${Math.abs(fomoLossPnl).toFixed(
          2
        )} in avoidable drawdowns. Eliminate emotional impulse clicks and your equity curve will skyrocket.`,
      };
    }

    if (stats.disciplineScore >= 80) {
      return {
        tone: "stellar",
        title: "Trade Bro Execution Review",
        message: `Outstanding discipline score (${stats.disciplineScore}%)! You're executing like a prop firm desk trader. Maintaining positive risk-to-reward (+${stats.avgRMultiple}R avg) gives you a solid mathematical edge. Keep protecting capital.`,
      };
    }

    return {
      tone: "neutral",
      title: "Trade Bro Mindset Soundboard",
      message: `You've logged ${stats.totalTrades} closed trades with a win rate of ${stats.winRate}%. Ensure every trade has pre-planned stop loss and clear multi-timeframe confluence before firing order tickets.`,
    };
  }, [stats]);

  return (
    <div className="flex flex-col gap-6">
      {/* ── Top Executive KPI Cards ────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Net Realized P&L */}
        <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-slate-950/70 p-5 shadow-xl backdrop-blur-xl transition hover:border-white/[0.15]">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400 mb-2">
            <span>Net Realized P&L</span>
            <span className="text-base">💰</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span
              className={`text-2xl font-black tracking-tight font-mono ${
                (stats?.totalPnl || 0) >= 0 ? "text-emerald-400" : "text-rose-400"
              }`}
            >
              {(stats?.totalPnl || 0) >= 0 ? "+$" : "-$"}
              {Math.abs(stats?.totalPnl || 0).toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
            <span className="text-xs text-slate-500 font-medium">USD</span>
          </div>
          <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400 border-t border-white/[0.05] pt-2">
            <span>Avg Trade: <strong className="text-slate-200 font-mono">{(stats?.avgPnl || 0) >= 0 ? "+$" : "-$"}{Math.abs(stats?.avgPnl || 0).toFixed(2)}</strong></span>
            <span>Best: <strong className="text-emerald-400 font-mono">+${(stats?.bestTradePnl || 0).toFixed(2)}</strong></span>
          </div>
        </div>

        {/* Win Rate */}
        <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-slate-950/70 p-5 shadow-xl backdrop-blur-xl transition hover:border-white/[0.15]">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400 mb-2">
            <span>Win Rate</span>
            <span className="text-base">🎯</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black tracking-tight font-mono text-white">
              {stats?.winRate ?? 0}%
            </span>
            <span className="rounded bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 text-[10px] font-bold text-indigo-300">
              {stats?.winningTrades ?? 0}W - {stats?.losingTrades ?? 0}L - {stats?.breakevenTrades ?? 0}BE
            </span>
          </div>
          {/* Progress bar */}
          <div className="mt-3 w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-gradient-to-r from-indigo-500 to-emerald-400 h-1.5 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(0, stats?.winRate ?? 0))}%` }}
            />
          </div>
        </div>

        {/* Profit Factor & Payoff */}
        <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-slate-950/70 p-5 shadow-xl backdrop-blur-xl transition hover:border-white/[0.15]">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400 mb-2">
            <span>Profit Factor</span>
            <span className="text-base">📊</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-black tracking-tight font-mono text-white">
              {stats?.profitFactor ? (stats.profitFactor > 50 ? "∞" : stats.profitFactor.toFixed(2)) : "0.00"}
            </span>
            <span
              className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                (stats?.profitFactor || 0) >= 2.0
                  ? "bg-emerald-500/10 text-emerald-300 border border-emerald-500/20"
                  : (stats?.profitFactor || 0) >= 1.2
                  ? "bg-blue-500/10 text-blue-300 border border-blue-500/20"
                  : "bg-slate-800 text-slate-400"
              }`}
            >
              {(stats?.profitFactor || 0) >= 2.0 ? "Elite Edge" : (stats?.profitFactor || 0) >= 1.2 ? "Profitable" : "Sub-Optimal"}
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400 border-t border-white/[0.05] pt-2">
            <span>Avg R: <strong className="text-slate-200 font-mono">{(stats?.avgRMultiple || 0) >= 0 ? "+" : ""}{(stats?.avgRMultiple || 0).toFixed(2)}R</strong></span>
            <span>Payoff: <strong className="text-slate-200 font-mono">{stats?.payoffRatio?.toFixed(2) || "0.00"}x</strong></span>
          </div>
        </div>

        {/* Discipline Score */}
        <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-slate-950/70 p-5 shadow-xl backdrop-blur-xl transition hover:border-white/[0.15]">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400 mb-2">
            <span>Discipline Score</span>
            <span className="text-xs font-mono text-emerald-400">Strict</span>
          </div>
          <div className="flex items-baseline gap-2">
            <span
              className={`text-2xl font-black tracking-tight font-mono ${
                (stats?.disciplineScore ?? 100) >= 80 ? "text-emerald-400" : "text-amber-400"
              }`}
            >
              {stats?.disciplineScore ?? 100}%
            </span>
            <span
              className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                (stats?.disciplineScore ?? 100) >= 80
                  ? "bg-emerald-500/10 text-emerald-300 border border-emerald-500/20"
                  : "bg-amber-500/10 text-amber-300 border border-amber-500/20"
              }`}
            >
              {(stats?.disciplineScore ?? 100) >= 80 ? "Apex Control" : "Impulse Risk"}
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400 border-t border-white/[0.05] pt-2">
            <span>Non-FOMO Trades</span>
            <span className="text-slate-300 font-mono font-medium">
              {stats?.totalTrades ? Math.round((stats.disciplineScore / 100) * stats.totalTrades) : 0} / {stats?.totalTrades || 0}
            </span>
          </div>
        </div>
      </div>

      {/* ── Trade Bro Psychological Insight Banner ───────────────────────────── */}
      {tradeBroPsychInsight && (
        <div
          className={`rounded-2xl border p-4 shadow-xl backdrop-blur-xl flex items-start gap-3.5 transition ${
            tradeBroPsychInsight.tone === "warning"
              ? "border-amber-500/30 bg-amber-950/20 shadow-amber-500/5"
              : tradeBroPsychInsight.tone === "stellar"
              ? "border-emerald-500/30 bg-emerald-950/20 shadow-emerald-500/5"
              : "border-indigo-500/30 bg-indigo-950/20 shadow-indigo-500/5"
          }`}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900/80 border border-white/[0.08] text-xs font-mono font-bold text-indigo-400">
            {tradeBroPsychInsight.tone === "warning" ? "!" : tradeBroPsychInsight.tone === "stellar" ? "+" : "AI"}
          </div>
          <div className="flex-1">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-1">
              {tradeBroPsychInsight.title}
            </h4>
            <p className="text-xs leading-relaxed text-slate-300">
              {tradeBroPsychInsight.message}
            </p>
          </div>
        </div>
      )}

      {/* ── Interactive Controls & Filter Bar ───────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-slate-950/60 p-3 shadow-xl backdrop-blur-xl">
        {/* Left: Search & Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <input
              type="text"
              value={searchSymbol}
              onChange={(e) => setSearchSymbol(e.target.value)}
              placeholder="Search symbol (e.g. BTC)..."
              className="rounded-lg border border-white/[0.08] bg-slate-900/90 pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-indigo-400 focus:outline-none w-48 sm:w-56"
            />
            <span className="absolute left-2.5 top-2 text-xs text-slate-500">🔍</span>
          </div>

          <div className="flex rounded-lg border border-white/[0.06] bg-slate-900/60 p-0.5">
            {["ALL", "WIN", "LOSS", "OPEN"].map((f) => (
              <button
                key={f}
                onClick={() => setOutcomeFilter(f)}
                className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                  outcomeFilter === f
                    ? "bg-indigo-500 text-white shadow-sm shadow-indigo-500/30"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {f === "ALL" ? "All Trades" : f === "WIN" ? "Wins" : f === "LOSS" ? "Losses" : "Open"}
              </button>
            ))}
          </div>
        </div>

        {/* Right: View Switcher & Action Buttons */}
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-white/[0.06] bg-slate-900/60 p-0.5">
            <button
              onClick={() => setViewMode("timeline")}
              className={`rounded px-2.5 py-1 text-xs font-semibold flex items-center gap-1 transition ${
                viewMode === "timeline"
                  ? "bg-white/[0.1] text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
              title="Timeline Cards View"
            >
              <span>🗂️</span> Cards
            </button>
            <button
              onClick={() => setViewMode("table")}
              className={`rounded px-2.5 py-1 text-xs font-semibold flex items-center gap-1 transition ${
                viewMode === "table"
                  ? "bg-white/[0.1] text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
              title="Compact Ledger Table"
            >
              <span>📋</span> Table
            </button>
          </div>

          <button
            onClick={handleExportCSV}
            disabled={entries.length === 0}
            className="rounded-lg border border-white/[0.08] bg-slate-900/80 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-white/[0.05] hover:text-white transition disabled:opacity-40"
            title="Download CSV report"
          >
            Export CSV
          </button>

          <button
            onClick={() => {
              setEditingEntry(null);
              setIsModalOpen(true);
            }}
            className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-500 to-purple-600 px-4 py-1.5 text-xs font-bold text-white shadow-lg shadow-indigo-500/25 hover:from-indigo-400 hover:to-purple-500 transition hover:scale-[1.02] active:scale-[0.98]"
          >
            <span>+</span> Log Trade
          </button>
        </div>
      </div>

      {/* ── Main Content: Timeline Cards vs Compact Table ────────────────────── */}
      {isLoading ? (
        <div className="flex h-64 items-center justify-center rounded-2xl border border-white/[0.08] bg-slate-950/40">
          <div className="flex flex-col items-center gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-400 border-t-transparent" />
            <span className="text-xs font-medium text-slate-400">Loading Trade Journal...</span>
          </div>
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.1] bg-slate-950/40 p-12 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-2xl mb-4">
            📓
          </div>
          <h3 className="text-base font-bold text-white mb-1">
            {entries.length === 0 ? "No Trades Recorded Yet" : "No Trades Match Your Filter"}
          </h3>
          <p className="text-xs text-slate-400 max-w-md mb-5">
            {entries.length === 0
              ? "Start tracking your technical confluence setups, emotional discipline, and risk-to-reward R-multiples to build your institutional edge."
              : "Try adjusting your search symbol or outcome filter to see your recorded entries."}
          </p>
          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                setEditingEntry(null);
                setIsModalOpen(true);
              }}
              className="rounded-lg bg-gradient-to-r from-indigo-500 to-purple-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-indigo-500/25 hover:from-indigo-400 hover:to-purple-500 transition"
            >
              + Log First Trade
            </button>
            {entries.length === 0 && (
              <button
                onClick={handleSeedSamples}
                className="rounded-lg border border-white/[0.1] bg-white/[0.04] px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-white/[0.08] hover:text-white transition"
              >
                ⚡ Load Sample Playbook
              </button>
            )}
          </div>
        </div>
      ) : viewMode === "timeline" ? (
        /* ── Timeline Cards View ────────────────────────────────────────────── */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredEntries.map((entry) => {
            const isExpanded = expandedEntryId === entry.id;
            const isWin = entry.outcome === "WIN";
            const isLoss = entry.outcome === "LOSS";
            const isOpen = entry.outcome === "OPEN";

            return (
              <div
                key={entry.id}
                className="group relative rounded-2xl border border-white/[0.08] bg-slate-950/70 p-5 shadow-xl backdrop-blur-xl transition hover:border-indigo-500/30 hover:bg-slate-900/40 flex flex-col justify-between"
              >
                <div>
                  {/* Card Header: Symbol, Direction, Date & Outcome */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <span className="text-base font-black tracking-tight text-white font-mono">
                        {entry.symbol}
                      </span>
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                          entry.direction === "LONG"
                            ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                            : "bg-rose-500/15 text-rose-300 border border-rose-500/30"
                        }`}
                      >
                        {entry.direction}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {new Date(entry.enteredAt).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          isWin
                            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                            : isLoss
                            ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                            : isOpen
                            ? "bg-blue-500/20 text-blue-300 border border-blue-500/30"
                            : "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                        }`}
                      >
                        {isOpen ? "🔵 OPEN" : entry.outcome}
                      </span>

                      {/* Menu Actions */}
                      <button
                        onClick={() => {
                          setEditingEntry(entry);
                          setIsModalOpen(true);
                        }}
                        className="rounded p-1 text-slate-400 hover:bg-white/[0.06] hover:text-white transition"
                        title="Edit entry"
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => handleDeleteEntry(entry.id)}
                        className="rounded p-1 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300 transition"
                        title="Delete entry"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>

                  {/* Financial & Performance Stats Row */}
                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-900/60 p-3 border border-white/[0.05] mb-3 text-center">
                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase font-medium">Return %</span>
                      <span
                        className={`text-sm font-bold font-mono ${
                          entry.pnlPercentage === null
                            ? "text-slate-500"
                            : entry.pnlPercentage >= 0
                            ? "text-emerald-400"
                            : "text-rose-400"
                        }`}
                      >
                        {entry.pnlPercentage !== null
                          ? `${entry.pnlPercentage >= 0 ? "+" : ""}${entry.pnlPercentage.toFixed(2)}%`
                          : "Active"}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase font-medium">Realized P&L</span>
                      <span
                        className={`text-sm font-bold font-mono ${
                          entry.pnl === null
                            ? "text-slate-500"
                            : entry.pnl >= 0
                            ? "text-emerald-400"
                            : "text-rose-400"
                        }`}
                      >
                        {entry.pnl !== null
                          ? `${entry.pnl >= 0 ? "+$" : "-$"}${Math.abs(entry.pnl).toFixed(2)}`
                          : "Active"}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-400 block uppercase font-medium">Risk Multiple</span>
                      <span
                        className={`text-sm font-bold font-mono ${
                          entry.rMultiple === null
                            ? "text-slate-500"
                            : entry.rMultiple >= 0
                            ? "text-emerald-400"
                            : "text-rose-400"
                        }`}
                      >
                        {entry.rMultiple !== null
                          ? `${entry.rMultiple >= 0 ? "+" : ""}${entry.rMultiple.toFixed(2)}R`
                          : "—"}
                      </span>
                    </div>
                  </div>

                  {/* Price Levels */}
                  <div className="flex items-center justify-between text-[11px] text-slate-400 mb-3 px-1">
                    <span>Entry: <strong className="text-slate-200 font-mono">${entry.entryPrice}</strong></span>
                    {entry.exitPrice && (
                      <span>Exit: <strong className="text-slate-200 font-mono">${entry.exitPrice}</strong></span>
                    )}
                    {entry.stopLoss && (
                      <span>SL: <strong className="text-rose-300 font-mono">${entry.stopLoss}</strong></span>
                    )}
                    <span>Size: <strong className="text-slate-200 font-mono">${entry.positionSize}</strong></span>
                  </div>

                  {/* Confluences */}
                  {entry.setupConfluence && entry.setupConfluence.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-3">
                      {entry.setupConfluence.map((c, i) => (
                        <span
                          key={i}
                          className="rounded-md bg-white/[0.04] border border-white/[0.06] px-2 py-0.5 text-[10px] font-medium text-slate-300"
                        >
                          ⚡ {c}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Notes / Lessons Preview */}
                  {entry.notes && (
                    <p className="text-xs text-slate-300 leading-relaxed line-clamp-2 mb-2 bg-slate-900/30 rounded-lg p-2 border border-white/[0.03]">
                      💭 {entry.notes}
                    </p>
                  )}

                  {/* Expanded Lessons Learned */}
                  {isExpanded && entry.lessonsLearned && (
                    <div className="mt-2 text-xs text-indigo-200 leading-relaxed bg-indigo-950/30 rounded-lg p-2.5 border border-indigo-500/20">
                      <strong>🎯 Post-Mortem Lesson:</strong> {entry.lessonsLearned}
                    </div>
                  )}
                </div>

                {/* Footer: Mindset & Expand */}
                <div className="border-t border-white/[0.05] pt-3 mt-2 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${
                        entry.emotionalState.includes("FOMO") || entry.emotionalState.includes("Revenge")
                          ? "bg-rose-500/15 text-rose-300 border border-rose-500/30"
                          : "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                      }`}
                    >
                      {entry.emotionalState.includes("FOMO")
                        ? "FOMO"
                        : entry.emotionalState.includes("Revenge")
                        ? "Revenge"
                        : entry.emotionalState.includes("Confident")
                        ? "Confident"
                        : entry.emotionalState.includes("Disciplined")
                        ? "Disciplined"
                        : entry.emotionalState}
                    </span>
                    <span className="text-[10px] text-slate-500">
                      Quality: {entry.rating}/10
                    </span>
                  </div>

                  {entry.lessonsLearned && (
                    <button
                      onClick={() => setExpandedEntryId(isExpanded ? null : entry.id)}
                      className="text-[11px] font-medium text-indigo-400 hover:text-indigo-300 transition"
                    >
                      {isExpanded ? "Hide Review ▲" : "Review Post-Mortem ▼"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ── Compact Institutional Table View ───────────────────────────────── */
        <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-slate-950/70 shadow-xl backdrop-blur-xl">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.08] bg-slate-900/60 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Asset</th>
                <th className="px-4 py-3">Side</th>
                <th className="px-4 py-3">Outcome</th>
                <th className="px-4 py-3 text-right">Entry</th>
                <th className="px-4 py-3 text-right">Exit</th>
                <th className="px-4 py-3 text-right">Return %</th>
                <th className="px-4 py-3 text-right">Net P&L ($)</th>
                <th className="px-4 py-3 text-right">R:R</th>
                <th className="px-4 py-3">Mindset</th>
                <th className="px-4 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {filteredEntries.map((e) => (
                <tr key={e.id} className="hover:bg-white/[0.02] transition">
                  <td className="px-4 py-3 text-slate-400 font-mono">
                    {new Date(e.enteredAt).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                  </td>
                  <td className="px-4 py-3 font-bold text-white font-mono">{e.symbol}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        e.direction === "LONG"
                          ? "bg-emerald-500/15 text-emerald-300"
                          : "bg-rose-500/15 text-rose-300"
                      }`}
                    >
                      {e.direction}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                        e.outcome === "WIN"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : e.outcome === "LOSS"
                          ? "bg-rose-500/20 text-rose-300"
                          : e.outcome === "OPEN"
                          ? "bg-blue-500/20 text-blue-300"
                          : "bg-amber-500/20 text-amber-300"
                      }`}
                    >
                      {e.outcome}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-slate-300">${e.entryPrice}</td>
                  <td className="px-4 py-3 text-right font-mono text-slate-300">
                    {e.exitPrice ? `$${e.exitPrice}` : "—"}
                  </td>
                  <td
                    className={`px-4 py-3 text-right font-mono font-bold ${
                      e.pnlPercentage === null
                        ? "text-slate-500"
                        : e.pnlPercentage >= 0
                        ? "text-emerald-400"
                        : "text-rose-400"
                    }`}
                  >
                    {e.pnlPercentage !== null
                      ? `${e.pnlPercentage >= 0 ? "+" : ""}${e.pnlPercentage.toFixed(2)}%`
                      : "OPEN"}
                  </td>
                  <td
                    className={`px-4 py-3 text-right font-mono font-bold ${
                      e.pnl === null
                        ? "text-slate-500"
                        : e.pnl >= 0
                        ? "text-emerald-400"
                        : "text-rose-400"
                    }`}
                  >
                    {e.pnl !== null
                      ? `${e.pnl >= 0 ? "+$" : "-$"}${Math.abs(e.pnl).toFixed(2)}`
                      : "OPEN"}
                  </td>
                  <td
                    className={`px-4 py-3 text-right font-mono font-semibold ${
                      e.rMultiple === null
                        ? "text-slate-500"
                        : e.rMultiple >= 0
                        ? "text-emerald-400"
                        : "text-rose-400"
                    }`}
                  >
                    {e.rMultiple !== null ? `${e.rMultiple >= 0 ? "+" : ""}${e.rMultiple.toFixed(2)}R` : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                        e.emotionalState.includes("FOMO") || e.emotionalState.includes("Revenge")
                          ? "text-rose-300 bg-rose-500/10 border border-rose-500/20"
                          : "text-emerald-300 bg-emerald-500/10 border border-emerald-500/20"
                      }`}
                    >
                      {e.emotionalState}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        onClick={() => {
                          setEditingEntry(e);
                          setIsModalOpen(true);
                        }}
                        className="rounded p-1 text-slate-400 hover:text-white transition"
                        title="Edit"
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => handleDeleteEntry(e.id)}
                        className="rounded p-1 text-slate-400 hover:text-rose-300 transition"
                        title="Delete"
                      >
                        🗑️
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Log / Edit Trade Modal ─────────────────────────────────────────── */}
      <JournalModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingEntry(null);
        }}
        onSave={handleSaveEntry}
        initialData={editingEntry}
      />
    </div>
  );
}
