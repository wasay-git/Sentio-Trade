// ============================================================================
// SENTIO TRADE — ONBOARDING ACTIVATION CHECKLIST
// Guides new users through setup milestones to maximize activation & retention
// ============================================================================

"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api";

interface OnboardingChecklistProps {
  watchlistCount: number;
  rulesCount: number;
  preferences: any;
  onNavigateTab: (tabId: string) => void;
  onOpenRuleBuilder: () => void;
  userId?: string;
}

export function OnboardingChecklist({
  watchlistCount,
  rulesCount,
  preferences,
  onNavigateTab,
  onOpenRuleBuilder,
  userId,
}: OnboardingChecklistProps) {
  const [isDismissed, setIsDismissed] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
    const dismissed = localStorage.getItem("sentio_onboarding_dismissed");
    if (dismissed === "true") {
      setIsDismissed(true);
    }
  }, []);

  const handleDismiss = () => {
    setIsDismissed(true);
    localStorage.setItem("sentio_onboarding_dismissed", "true");
  };

  // Step 1: Watchlist contains at least 1 coin
  const step1Done = watchlistCount > 0;

  // Step 2: WhatsApp or Email configured
  const step2Done = !!(
    (preferences?.whatsappEnabled && preferences?.whatsappNumber) ||
    (preferences?.emailEnabled && preferences?.emailAddress)
  );

  // Step 3: At least 1 confluence rule created
  const step3Done = rulesCount > 0;

  // Step 4: Local check for journal interaction or explore
  const [step4Done, setStep4Done] = useState(false);

  useEffect(() => {
    const journalDone = localStorage.getItem("sentio_first_journal_done");
    if (journalDone === "true") {
      setStep4Done(true);
    }
  }, []);

  const completedCount = [step1Done, step2Done, step3Done, step4Done].filter(Boolean).length;
  const progressPercent = Math.round((completedCount / 4) * 100);

  if (isDismissed) return null;

  return (
    <div className="mb-6 rounded-2xl border border-indigo-500/30 bg-gradient-to-r from-indigo-950/40 via-slate-900/60 to-purple-950/30 p-5 shadow-xl backdrop-blur-xl transition">
      {/* Top Header */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/20 border border-indigo-400/30 text-indigo-400 font-bold text-sm">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-white text-sm tracking-tight">
                Quick Setup Checklist
              </h3>
              <span className="rounded-full bg-indigo-500/20 border border-indigo-400/30 px-2 py-0.2 text-[10px] font-mono font-bold text-indigo-300">
                {progressPercent}% Complete
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Complete these 4 rapid steps to activate your 24/7 automated alert stream.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-semibold text-slate-300 hover:bg-white/[0.08] transition"
          >
            {isCollapsed ? "Expand" : "Collapse"}
          </button>
          <button
            onClick={handleDismiss}
            className="rounded-lg border border-transparent p-1 text-slate-500 hover:text-slate-300 transition"
            title="Dismiss checklist"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all duration-500 rounded-full"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Tasks List */}
      {!isCollapsed && (
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Step 1 */}
          <div
            onClick={() => onNavigateTab("radar")}
            className={`cursor-pointer rounded-xl border p-3.5 transition ${
              step1Done
                ? "border-emerald-500/30 bg-emerald-950/20"
                : "border-white/[0.08] bg-white/[0.02] hover:border-indigo-500/40 hover:bg-white/[0.04]"
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">Step 1</span>
              {step1Done ? (
                <span className="text-emerald-400 font-bold text-xs">✓ Done</span>
              ) : (
                <span className="text-indigo-400 text-xs font-bold">Action →</span>
              )}
            </div>
            <h4 className="text-xs font-bold text-white">Select Watchlist Coins</h4>
            <p className="mt-1 text-[11px] text-slate-400">
              Pin top assets like BTC, ETH, or SOL to your live radar.
            </p>
          </div>

          {/* Step 2 */}
          <div
            onClick={() => onNavigateTab("settings")}
            className={`cursor-pointer rounded-xl border p-3.5 transition ${
              step2Done
                ? "border-emerald-500/30 bg-emerald-950/20"
                : "border-white/[0.08] bg-white/[0.02] hover:border-indigo-500/40 hover:bg-white/[0.04]"
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">Step 2</span>
              {step2Done ? (
                <span className="text-emerald-400 font-bold text-xs">✓ Connected</span>
              ) : (
                <span className="text-indigo-400 text-xs font-bold">Connect →</span>
              )}
            </div>
            <h4 className="text-xs font-bold text-white">Connect WhatsApp/Email</h4>
            <p className="mt-1 text-[11px] text-slate-400">
              Add your phone or email to receive instantaneous dispatches.
            </p>
          </div>

          {/* Step 3 */}
          <div
            onClick={onOpenRuleBuilder}
            className={`cursor-pointer rounded-xl border p-3.5 transition ${
              step3Done
                ? "border-emerald-500/30 bg-emerald-950/20"
                : "border-white/[0.08] bg-white/[0.02] hover:border-indigo-500/40 hover:bg-white/[0.04]"
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">Step 3</span>
              {step3Done ? (
                <span className="text-emerald-400 font-bold text-xs">✓ 1+ Active</span>
              ) : (
                <span className="text-indigo-400 text-xs font-bold">Build →</span>
              )}
            </div>
            <h4 className="text-xs font-bold text-white">Create Confluence Rule</h4>
            <p className="mt-1 text-[11px] text-slate-400">
              Combine RSI, Bollinger Bands, or Volume Spikes into an alert rule.
            </p>
          </div>

          {/* Step 4 */}
          <div
            onClick={() => {
              onNavigateTab("journal");
              setStep4Done(true);
              localStorage.setItem("sentio_first_journal_done", "true");
            }}
            className={`cursor-pointer rounded-xl border p-3.5 transition ${
              step4Done
                ? "border-emerald-500/30 bg-emerald-950/20"
                : "border-white/[0.08] bg-white/[0.02] hover:border-indigo-500/40 hover:bg-white/[0.04]"
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">Step 4</span>
              {step4Done ? (
                <span className="text-emerald-400 font-bold text-xs">✓ Explored</span>
              ) : (
                <span className="text-indigo-400 text-xs font-bold">Explore →</span>
              )}
            </div>
            <h4 className="text-xs font-bold text-white">Explore Trade Journal</h4>
            <p className="mt-1 text-[11px] text-slate-400">
              Track win rate, tag emotional tilt, and write pre-market notes.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
