// ============================================================================
// SENTIO TRADE — BACKTEST PANEL COMPONENT
// ============================================================================

"use client";

interface BacktestEvent {
  date: string;
  symbol: string;
  setup: string;
  returnPct: string;
  win: boolean;
}

const PAST_EVENTS: BacktestEvent[] = [
  { date: "2026-06-14", symbol: "TSLA", setup: "RSI 31 + Vol 3.1x + EU FSD Approval", returnPct: "+5.4%", win: true },
  { date: "2026-05-02", symbol: "NVDA", setup: "RSI 34 + Vol 4.0x + AI Benchmark", returnPct: "+8.9%", win: true },
  { date: "2026-04-19", symbol: "BTC-USD", setup: "RSI 29 + Vol 2.8x + ETF Inflow", returnPct: "+6.2%", win: true },
  { date: "2026-03-11", symbol: "AAPL", setup: "RSI 33 + Vol 2.2x + Supplier News", returnPct: "-0.9%", win: false },
  { date: "2026-02-28", symbol: "GOLD", setup: "RSI 32 + Vol 2.5x + Geopolitical", returnPct: "+3.8%", win: true },
  { date: "2026-01-15", symbol: "TSLA", setup: "RSI 28 + Vol 3.4x + Delivery Beat", returnPct: "+7.1%", win: true },
];

export function BacktestPanel() {
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
      {/* Main Stats & Chart Area */}
      <div className="glass-panel">
        <div className="mb-4 border-b border-white/[0.07] pb-3">
          <h2 className="text-lg font-bold text-white">📜 Confluence Setup Historical Backtest</h2>
        </div>

        {/* KPI Cards */}
        <div className="mb-6 grid grid-cols-3 gap-4">
          <StatCard label="HISTORICAL WIN RATE" value="83.3%" sub="10 / 12 profitable setups" color="emerald" />
          <StatCard label="AVG 3-DAY RETURN" value="+4.82%" sub="Post-trigger price drift" color="cyan" />
          <StatCard label="PROFIT FACTOR" value="3.42" sub="Gross gains / gross losses" color="amber" />
        </div>

        {/* Equity Curve Placeholder */}
        <div className="mb-3 text-sm font-bold text-white">
          📈 Cumulative Strategy Returns — Confluence Signals vs Buy &amp; Hold
        </div>
        <div className="flex h-56 items-center justify-center rounded-xl border border-white/[0.07] bg-[rgba(7,10,17,0.6)]">
          <div className="text-center text-sm text-slate-500">
            <p className="mb-2 text-2xl">📊</p>
            <p>Chart.js / Lightweight Charts integration point</p>
            <p className="text-xs text-slate-600">Connect backend <code>/api/alerts/stats</code> for live equity curve data</p>
          </div>
        </div>
      </div>

      {/* Historical Event Log */}
      <div className="glass-panel">
        <div className="mb-4 border-b border-white/[0.07] pb-3">
          <h2 className="text-lg font-bold text-white">📊 Historical Setup Log</h2>
        </div>

        <div className="space-y-0">
          {PAST_EVENTS.map((e, i) => (
            <div
              key={i}
              className="flex items-center justify-between border-b border-white/[0.02] py-3 text-sm"
            >
              <div>
                <div className="font-bold text-white">
                  {e.symbol} — {e.date}
                </div>
                <div className="text-xs text-slate-500">{e.setup}</div>
              </div>
              <div
                className={`font-mono font-extrabold ${
                  e.win ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                {e.returnPct}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, sub, color }: { label: string; value: string; sub: string; color: string }) {
  const colorMap: Record<string, string> = {
    emerald: "border-emerald-500/30 bg-emerald-500/10 text-emerald-400",
    cyan: "border-cyan-500/40 bg-cyan-500/10 text-cyan-400",
    amber: "border-amber-500/30 bg-amber-500/10 text-amber-400",
  };

  return (
    <div className={`rounded-xl border p-5 text-center ${colorMap[color]}`}>
      <div className="text-[0.72rem] font-bold text-slate-500">{label}</div>
      <div className="text-3xl font-extrabold">{value}</div>
      <div className="text-xs text-slate-500">{sub}</div>
    </div>
  );
}
