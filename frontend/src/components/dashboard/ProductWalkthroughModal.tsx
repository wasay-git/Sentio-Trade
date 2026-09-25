// ============================================================================
// SENTIO TRADE — INTERACTIVE PRODUCT WALKTHROUGH MODAL
// Step-by-step visual product tour showcasing the 4 core pillars
// ============================================================================

"use client";

import { useState } from "react";

interface ProductWalkthroughModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateTab: (tabId: string) => void;
}

export function ProductWalkthroughModal({
  isOpen,
  onClose,
  onNavigateTab,
}: ProductWalkthroughModalProps) {
  const [currentStep, setCurrentStep] = useState(0);

  if (!isOpen) return null;

  const steps = [
    {
      step: 1,
      badge: "Real-Time Ingestion",
      title: "Market Radar & Multi-Timeframe Ticks",
      description:
        "Sentio Trade connects directly to Binance WebSockets. Instead of staring at charts, observe live prices, 24h volume surges, and RSI status across 10 timeframes simultaneously in one clean matrix.",
      targetTab: "radar",
      highlightText: "Explore Radar",
      icon: "📡",
    },
    {
      step: 2,
      badge: "Logical Confluence",
      title: "Build Multi-Condition Alert Rules",
      description:
        "Ordinary alerts only check a price line. Sentio Trade lets you stack Boolean conditions: 'Price in zone AND RSI < 30 AND Volume > 2.0x'. The cloud engine observes the market 24/7 so you never suffer FOMO.",
      targetTab: "rules",
      highlightText: "Open Rule Manager",
      icon: "⚙️",
    },
    {
      step: 3,
      badge: "Sub-Second Dispatch",
      title: "Direct WhatsApp & Email Delivery",
      description:
        "When your exact confluence triggers, alerts are dispatched to your WhatsApp or Email with actionable metrics: price state, volume surge multiplier, technical status, and why it matters.",
      targetTab: "settings",
      highlightText: "Configure Channels",
      icon: "⚡",
    },
    {
      step: 4,
      badge: "Discipline & Journaling",
      title: "Trading Journal & Tilt Prevention",
      description:
        "Log your executions, measure R-multiples, track win rate, and tag emotional triggers (FOMO, revenge trading, rule-following). Review daily lessons to continually improve your edge.",
      targetTab: "journal",
      highlightText: "Open Journal",
      icon: "📓",
    },
  ];

  const activeStep = steps[currentStep];

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      onClose();
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative flex w-full max-w-xl flex-col rounded-2xl border border-white/[0.1] bg-slate-950/95 shadow-2xl overflow-hidden">
        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4 bg-slate-900/60">
          <div className="flex items-center gap-2">
            <span className="text-lg">{activeStep.icon}</span>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">
              Product Tour • Step {currentStep + 1} of {steps.length}
            </span>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.06] hover:text-white transition"
          >
            ✕
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <span className="rounded-full bg-indigo-500/20 border border-indigo-400/30 px-2.5 py-0.5 text-[10px] font-mono font-bold text-indigo-300">
              {activeStep.badge}
            </span>
            <h3 className="text-xl font-black text-white tracking-tight">
              {activeStep.title}
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed pt-1">
              {activeStep.description}
            </p>
          </div>

          {/* Stepper Dots */}
          <div className="flex items-center justify-center gap-2 pt-2">
            {steps.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentStep(idx)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  idx === currentStep ? "w-8 bg-indigo-500" : "w-2 bg-slate-700 hover:bg-slate-600"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="border-t border-white/[0.08] bg-slate-900/80 px-6 py-4 flex items-center justify-between">
          <button
            onClick={handlePrev}
            disabled={currentStep === 0}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              currentStep === 0 ? "opacity-30 cursor-not-allowed text-slate-500" : "text-slate-300 hover:text-white hover:bg-white/[0.05]"
            }`}
          >
            ← Previous
          </button>

          <div className="flex items-center gap-3">
            <button
              onClick={() => {
                onNavigateTab(activeStep.targetTab);
                onClose();
              }}
              className="rounded-xl border border-white/[0.1] bg-white/[0.04] px-4 py-2 text-xs font-bold text-slate-300 hover:bg-white/[0.08] hover:text-white transition"
            >
              {activeStep.highlightText}
            </button>

            <button
              onClick={handleNext}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white hover:bg-indigo-500 transition shadow-md shadow-indigo-600/20"
            >
              {currentStep === steps.length - 1 ? "Finish Tour" : "Next →"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
