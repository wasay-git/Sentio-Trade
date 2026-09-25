// ============================================================================
// SENTIO TRADE — SUBSCRIPTION PROMPT MODAL
// Gracefully prompts Free (Observer) users to upgrade when accessing rules.
// ============================================================================

"use client";

interface SubscriptionPromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpgradeClick: () => void;
}

export function SubscriptionPromptModal({ isOpen, onClose, onUpgradeClick }: SubscriptionPromptModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-[rgba(3,5,9,0.85)] backdrop-blur-sm">
      <div className="glass-panel w-[90%] max-w-[450px] border-indigo-500/30 p-6 text-center shadow-[0_0_50px_rgba(99,102,241,0.15)] fade-in">
        
        {/* Premium Icon */}
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        </div>

        {/* Title */}
        <h3 className="text-lg font-black text-white tracking-wide">
          Unlock Confluence Rules
        </h3>
        
        {/* Description */}
        <p className="mt-3 text-sm text-slate-400 leading-relaxed">
          You are currently on the <span className="font-bold text-indigo-400 uppercase">Observer</span> tier. 
          Automated multi-condition confluence triggers are a premium feature.
        </p>
        <p className="mt-2 text-xs text-indigo-300 font-semibold italic">
          Keep everyday&apos;s FOMO away with only $0.75 a day.
        </p>

        {/* Feature Highlights */}
        <div className="my-5 rounded-xl bg-white/[0.02] border border-white/[0.04] p-3 text-left space-y-2 text-xs text-slate-300">
          <div className="flex items-start gap-2">
            <span className="text-indigo-400 font-extrabold">✓</span>
            <span>Combine indicators (RSI, MACD, EMA, Volume)</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-indigo-400 font-extrabold">✓</span>
            <span>Trigger automated alerts across multiple timeframes</span>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-indigo-400 font-extrabold">✓</span>
            <span>Deliver real-time signals to WhatsApp and Email</span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2">
          <button
            onClick={onUpgradeClick}
            className="w-full rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 py-2.5 text-xs font-black text-white shadow-[0_0_15px_rgba(99,102,241,0.35)] hover:-translate-y-0.5 transition"
          >
            Upgrade to Strategist ($23/mo)
          </button>
          
          <button
            onClick={onClose}
            className="w-full rounded-xl border border-white/[0.06] bg-white/[0.02] py-2.5 text-xs font-bold text-slate-400 hover:text-white hover:bg-white/[0.04] transition"
          >
            Maybe Later
          </button>
        </div>
      </div>
    </div>
  );
}
