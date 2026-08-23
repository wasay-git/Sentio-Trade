// ============================================================================
// SENTIO TRADE — HEADER COMPONENT
// ============================================================================

"use client";

import { Logo } from "./Logo";

interface HeaderProps {
  isConnected: boolean;
  activeSignals: number;
  user: any;
  onAuthClick: () => void;
}

export function Header({
  isConnected,
  activeSignals,
  user,
  onAuthClick,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.07] bg-[rgba(3,7,18,0.85)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between px-6 py-3">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <Logo className="h-10 w-10" />
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-gradient-to-r from-white to-slate-400 bg-clip-text text-xl font-extrabold tracking-tight text-transparent">
                Sentio Trade
              </span>
            </div>
            <p className="text-[0.72rem] text-slate-400">
              Real-Time Financial Intelligence Network
            </p>
          </div>
        </div>

        {/* Stats & Actions */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 rounded-full border border-indigo-500/30 bg-white/[0.03] px-4 py-1.5 text-sm text-slate-400">
            Active Rules:{" "}
            <strong className="text-indigo-400">{activeSignals}</strong>
          </div>

          <button
            onClick={onAuthClick}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold text-white transition hover:-translate-y-0.5 ${
              user
                ? "bg-white/[0.05] border border-white/[0.07] hover:bg-white/[0.1]"
                : "bg-indigo-500/20 border border-indigo-500/40 hover:bg-indigo-500/35"
            }`}
          >
            {user ? `${user.fullName || "Trader"}` : "Sign In"}
          </button>
        </div>
      </div>
    </header>
  );
}
