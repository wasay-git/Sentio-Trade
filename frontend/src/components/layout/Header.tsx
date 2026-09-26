// ============================================================================
// SENTIO TRADE — HEADER COMPONENT
// ============================================================================

"use client";

import Link from "next/link";
import { Logo } from "./Logo";

interface HeaderProps {
  isConnected: boolean;
  activeSignals: number;
  user: any;
  onAuthClick: () => void;
  onOpenTour?: () => void;
  onOpenSupport?: () => void;
  onOpenGuide?: () => void;
  onOpenReview?: () => void;
}

export function Header({
  isConnected,
  activeSignals,
  user,
  onAuthClick,
  onOpenTour,
  onOpenSupport,
  onOpenGuide,
  onOpenReview,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.07] bg-[rgba(3,7,18,0.85)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between px-6 py-3">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-3 hover:opacity-90 transition">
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
          </Link>
        </div>

        {/* Stats & Actions */}
        <div className="flex items-center gap-3">
          {/* Review Modal Trigger */}
          {onOpenReview && (
            <button
              onClick={onOpenReview}
              className="hidden sm:inline-flex items-center gap-1 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-white/[0.08] hover:text-white transition"
            >
              <span>Review</span>
            </button>
          )}

          {/* Quick Tour Button */}
          {onOpenTour && (
            <button
              onClick={onOpenTour}
              className="hidden md:inline-flex items-center gap-1 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-white/[0.08] hover:text-white transition"
            >
              <span>Tour</span>
            </button>
          )}

          {/* Guide Button */}
          {onOpenGuide && (
            <button
              onClick={onOpenGuide}
              className="hidden md:inline-flex items-center gap-1 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-white/[0.08] hover:text-white transition"
            >
              <span>Rule Guide</span>
            </button>
          )}

          {/* Support Button */}
          {onOpenSupport && (
            <button
              onClick={onOpenSupport}
              className="inline-flex items-center gap-1 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-white/[0.08] hover:text-white transition"
            >
              <span>Support</span>
            </button>
          )}

          <div className="flex items-center gap-2 rounded-full border border-indigo-500/30 bg-white/[0.03] px-3.5 py-1 text-xs text-slate-400 font-mono">
            Rules: <strong className="text-indigo-400">{activeSignals}</strong>
          </div>

          {user ? (
            <button
              onClick={onAuthClick}
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold text-white transition hover:-translate-y-0.5 bg-white/[0.05] border border-white/[0.07] hover:bg-white/[0.1] cursor-pointer"
            >
              {user.fullName || "Trader"}
            </button>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold text-white transition hover:-translate-y-0.5 bg-indigo-500/20 border border-indigo-500/40 hover:bg-indigo-500/35 cursor-pointer font-mono"
            >
              Sign In
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
