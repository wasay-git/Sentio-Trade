// ============================================================================
// SENTIO TRADE — HEADER COMPONENT
// ============================================================================

"use client";

interface HeaderProps {
  isConnected: boolean;
  activeSignals: number;
  onSimulateEvent: () => void;
  onCreateRule: () => void;
  user: any;
  onAuthClick: () => void;
}

export function Header({
  isConnected,
  activeSignals,
  onSimulateEvent,
  onCreateRule,
  user,
  onAuthClick,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.07] bg-[rgba(13,17,26,0.85)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between px-6 py-3">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-xl font-extrabold text-white shadow-[0_0_25px_rgba(99,102,241,0.25)]">
            ⚡
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-gradient-to-r from-white to-slate-400 bg-clip-text text-xl font-extrabold tracking-tight text-transparent">
                Sentio Trade
              </span>
              <span className="rounded-full border border-cyan-500/40 bg-cyan-500/15 px-2 py-0.5 text-[0.68rem] font-bold uppercase text-cyan-400">
                SaaS Engine
              </span>
            </div>
            <p className="font-mono text-[0.72rem] text-slate-500">
              Multi-Condition Signal Convergence Router
            </p>
          </div>
        </div>

        {/* Stats & Actions */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 rounded-full border border-white/[0.07] bg-white/[0.03] px-4 py-1.5 text-sm text-slate-400">
            <div
              className={`status-beacon h-2 w-2 rounded-full ${
                isConnected ? "bg-emerald-500 shadow-[0_0_10px_#10b981]" : "bg-red-500 shadow-[0_0_10px_#f43f5e]"
              }`}
            />
            <span>
              <strong>{isConnected ? "Stream Active" : "Connecting..."}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2 rounded-full border border-cyan-500/30 bg-white/[0.03] px-4 py-1.5 text-sm text-slate-400">
            🎯 Active Signals:{" "}
            <strong className="text-cyan-400">{activeSignals}</strong>
          </div>

          <button
            onClick={onSimulateEvent}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 px-4 py-2 text-sm font-bold text-white shadow-[0_0_15px_rgba(16,185,129,0.3)] transition hover:-translate-y-0.5 hover:shadow-[0_0_25px_rgba(16,185,129,0.5)]"
          >
            ⚡ Simulate Event
          </button>

          <button
            onClick={onCreateRule}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 px-4 py-2 text-sm font-bold text-white shadow-[var(--glow-indigo)] transition hover:-translate-y-0.5 hover:brightness-110"
          >
            + Create Rule
          </button>

          <button
            onClick={onAuthClick}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold text-white transition hover:-translate-y-0.5 ${
              user
                ? "bg-white/[0.05] border border-white/[0.07] hover:bg-white/[0.1]"
                : "bg-cyan-500/20 border border-cyan-500/40 hover:bg-cyan-500/35"
            }`}
          >
            👤 {user ? `${user.fullName || "Trader"}` : "Sign In"}
          </button>
        </div>
      </div>
    </header>
  );
}
