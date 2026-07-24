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
    <header className="sticky top-0 z-50 border-b border-white/[0.07] bg-[rgba(12,10,7,0.85)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between px-6 py-3">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-yellow-600 text-sm font-black text-white shadow-[0_0_25px_rgba(212,175,55,0.25)]">
            ST
          </div>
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

          <div className="flex items-center gap-2 rounded-full border border-amber-500/30 bg-white/[0.03] px-4 py-1.5 text-sm text-slate-400">
            Active Rules:{" "}
            <strong className="text-amber-400">{activeSignals}</strong>
          </div>

          <button
            onClick={onSimulateEvent}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 px-4 py-2 text-sm font-bold text-white shadow-[0_0_15px_rgba(16,185,129,0.3)] transition hover:-translate-y-0.5 hover:shadow-[0_0_25px_rgba(16,185,129,0.5)]"
          >
            Simulate Event
          </button>

          <button
            onClick={onCreateRule}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-600 px-4 py-2 text-sm font-bold text-white shadow-[var(--glow-indigo)] transition hover:-translate-y-0.5 hover:brightness-110"
          >
            + Create Rule
          </button>

          <button
            onClick={onAuthClick}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold text-white transition hover:-translate-y-0.5 ${
              user
                ? "bg-white/[0.05] border border-white/[0.07] hover:bg-white/[0.1]"
                : "bg-amber-500/20 border border-amber-500/40 hover:bg-amber-500/35"
            }`}
          >
            {user ? `${user.fullName || "Trader"}` : "Sign In"}
          </button>
        </div>
      </div>
    </header>
  );
}
