// ============================================================================
// SENTIO TRADE — TRADE BRO "COMING SOON" PREVIEW PANEL
// High-Converting Teaser for V2 Launch (Desk Partner, Vision Critique, SMC)
// ============================================================================

"use client";

import { useState } from "react";

interface TradeBroComingSoonProps {
  onExploreRadar?: () => void;
  onExploreRules?: () => void;
}

export function TradeBroComingSoon({ onExploreRadar, onExploreRules }: TradeBroComingSoonProps) {
  const [emailInput, setEmailInput] = useState("");
  const [isSubscribed, setIsSubscribed] = useState(false);

  const handleNotifyMe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim()) return;
    setIsSubscribed(true);
  };

  return (
    <div className="flex h-[calc(100vh-210px)] min-h-[620px] flex-col rounded-xl border border-white/[0.08] bg-slate-950/70 shadow-2xl backdrop-blur-xl overflow-y-auto">
      {/* ── Top Ambient Banner ────────────────────────────────────────────────── */}
      <div className="relative overflow-hidden border-b border-white/[0.07] bg-gradient-to-r from-indigo-950/40 via-purple-950/30 to-slate-900/40 px-6 py-6 sm:px-10">
        <div className="absolute top-0 right-1/4 -z-10 h-64 w-64 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 right-10 -z-10 h-48 w-48 rounded-full bg-purple-500/10 blur-2xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-[11px] font-bold text-amber-300">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
                V2 Private Preview
              </span>
              <span className="rounded-full border border-indigo-400/30 bg-indigo-500/10 px-2.5 py-0.5 text-[10px] font-bold text-indigo-300">
                Multimodal AI
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Your Trade Bro <span className="bg-gradient-to-r from-indigo-400 via-purple-300 to-pink-400 bg-clip-text text-transparent">AI Desk Partner</span>
            </h1>
            <p className="mt-1.5 max-w-2xl text-xs sm:text-sm text-slate-400 leading-relaxed">
              We&apos;re putting the final polish on our multimodal prop-desk soundboard. It doesn&apos;t just chat—it stress-tests your setups, enforces strict invalidation, and critiques your chart screenshots before you pull the trigger.
            </p>
          </div>

          <div className="flex items-center gap-3">
            {onExploreRadar && (
              <button
                onClick={onExploreRadar}
                className="rounded-xl border border-white/[0.1] bg-white/[0.04] px-4 py-2 text-xs font-bold text-slate-300 hover:bg-white/[0.08] hover:text-white transition shadow-sm"
              >
                View Market Radar
              </button>
            )}
            {onExploreRules && (
              <button
                onClick={onExploreRules}
                className="rounded-xl bg-gradient-to-r from-indigo-500 to-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-indigo-500/20 hover:from-indigo-600 hover:to-indigo-700 transition hover:scale-[1.02]"
              >
                Set Confluence Alerts
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Feature Highlights Grid ───────────────────────────────────────────── */}
      <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Card 1: Multimodal AI Vision */}
        <div className="relative group rounded-2xl border border-white/[0.08] bg-slate-900/60 p-5 shadow-lg backdrop-blur-md hover:border-indigo-500/40 transition duration-300 flex flex-col justify-between">
          <div className="absolute top-0 right-0 h-24 w-24 bg-indigo-500/5 rounded-full blur-xl group-hover:bg-indigo-500/10 transition" />
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-500/10 border border-indigo-400/20 text-indigo-400 mb-4 shadow-sm">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <h3 className="text-sm font-bold text-white tracking-wide">AI Vision Chart Critique</h3>
            <p className="mt-2 text-xs text-slate-400 leading-relaxed">
              Paste (<kbd className="rounded bg-white/10 px-1 py-0.5 text-[10px] text-slate-300">Ctrl+V</kbd>) any TradingView or exchange screenshot. Trade Bro inspects your visible indicators, candles, and drawn levels to spot exposed stops or hidden liquidity sweeps.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-white/[0.05] flex items-center gap-1.5 text-[11px] font-semibold text-indigo-300">
            <span>Powered by GPT-4o Vision</span>
          </div>
        </div>

        {/* Card 2: SMC & Harmonic Pattern Engine */}
        <div className="relative group rounded-2xl border border-white/[0.08] bg-slate-900/60 p-5 shadow-lg backdrop-blur-md hover:border-purple-500/40 transition duration-300 flex flex-col justify-between">
          <div className="absolute top-0 right-0 h-24 w-24 bg-purple-500/5 rounded-full blur-xl group-hover:bg-purple-500/10 transition" />
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-500/10 border border-purple-400/20 text-purple-400 mb-4 shadow-sm">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
            <h3 className="text-sm font-bold text-white tracking-wide">Automated SMC & Harmonics</h3>
            <p className="mt-2 text-xs text-slate-400 leading-relaxed">
              Algorithmic scanning of 3-candle Fair Value Gaps (FVGs), resting Buy-Side and Sell-Side liquidity pools, and ABCD harmonic extension targets (Equal Leg $CD = AB$).
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-white/[0.05] flex items-center gap-1.5 text-[11px] font-semibold text-purple-300">
            <span>Direct Binance 15m/1h Kline Feed</span>
          </div>
        </div>

        {/* Card 3: Trader DNA & Anti-FOMO Guardian */}
        <div className="relative group rounded-2xl border border-white/[0.08] bg-slate-900/60 p-5 shadow-lg backdrop-blur-md hover:border-emerald-500/40 transition duration-300 flex flex-col justify-between">
          <div className="absolute top-0 right-0 h-24 w-24 bg-emerald-500/5 rounded-full blur-xl group-hover:bg-emerald-500/10 transition" />
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/10 border border-emerald-400/20 text-emerald-400 mb-4 shadow-sm">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <h3 className="text-sm font-bold text-white tracking-wide">Trader DNA & Discipline</h3>
            <p className="mt-2 text-xs text-slate-400 leading-relaxed">
              No generic bot answers. Trade Bro acts like a senior prop trader: protects capital, flags revenge trading after stop-outs, and rejects negative expectancy setups with thin risk-to-reward.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-white/[0.05] flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
            <span>Continuous Psychological Grounding</span>
          </div>
        </div>
      </div>

      {/* ── Interactive Teaser Preview ─────────────────────────────────────────── */}
      <div className="px-6 sm:px-8 pb-8 flex-1 flex flex-col justify-center">
        <div className="rounded-2xl border border-white/[0.08] bg-slate-900/80 p-5 sm:p-6 shadow-xl backdrop-blur-md max-w-4xl mx-auto w-full">
          <div className="flex items-center justify-between border-b border-white/[0.06] pb-3 mb-4">
            <div className="flex items-center gap-2">
              <div className="flex h-3 w-3 rounded-full bg-rose-500/80" />
              <div className="flex h-3 w-3 rounded-full bg-amber-500/80" />
              <div className="flex h-3 w-3 rounded-full bg-emerald-500/80" />
              <span className="ml-2 text-xs font-mono text-slate-400">Trade Bro Soundboard Live Simulation</span>
            </div>
            <span className="rounded bg-indigo-500/20 border border-indigo-400/30 px-2 py-0.5 text-[10px] font-bold text-indigo-300">
              Demo Preview
            </span>
          </div>

          {/* Sample Chat Message Feed */}
          <div className="space-y-3 text-xs">
            {/* User message */}
            <div className="flex justify-end">
              <div className="max-w-[80%] rounded-2xl rounded-tr-none bg-gradient-to-br from-indigo-600 to-indigo-700 px-4 py-2.5 text-white shadow-md">
                <p>Thinking of longing BTC at $63,800 with stop at $63,200 and target at $65,500. 15m RSI bouncing off 32.</p>
              </div>
            </div>

            {/* Trade Bro Response */}
            <div className="flex justify-start">
              <div className="max-w-[85%] rounded-2xl rounded-tl-none bg-slate-950/90 border border-white/[0.08] px-4 py-3 text-slate-200 shadow-md">
                <div className="flex items-center gap-1.5 border-b border-white/[0.06] pb-1.5 mb-2 text-[10px] font-bold text-indigo-300">
                  <span>Your Trade Bro</span>
                  <span className="rounded bg-indigo-500/20 px-1 py-0.2 text-[8px] text-indigo-200">BTCUSDT</span>
                </div>
                <p className="leading-relaxed">
                  Your risk-to-reward ratio is 2.8:1, which is healthy. But notice the 15m Fair Value Gap upper boundary sits at $64,250 with order flow currently neutral. If you take this, wait for the 15m candle to close back inside the demand wick before pulling the trigger, and keep your invalidation firmly at $63,200.
                </p>
              </div>
            </div>
          </div>

          {/* Waitlist / Launch Notification */}
          <div className="mt-6 pt-5 border-t border-white/[0.06] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <span className="text-xs font-bold text-white block">Get Early Access When Trade Bro Opens</span>
              <span className="text-[11px] text-slate-400">Be first in line to access AI vision chart critique and conversational setup audits.</span>
            </div>

            {isSubscribed ? (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-2 text-xs font-bold text-emerald-300">
                <span>✓ You&apos;re on the priority notification list!</span>
              </div>
            ) : (
              <form onSubmit={handleNotifyMe} className="flex items-center gap-2 w-full sm:w-auto">
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="Enter your email"
                  required
                  className="rounded-xl border border-white/[0.1] bg-slate-950/80 px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-400 focus:outline-none focus:ring-1 focus:ring-indigo-400"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-gradient-to-r from-indigo-500 to-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-md hover:from-indigo-600 hover:to-indigo-700 transition"
                >
                  Notify Me
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
