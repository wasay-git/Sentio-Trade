// ============================================================================
// SENTIO TRADE — RULE LIST COMPONENT
// ============================================================================

"use client";

import type { AlertRule } from "@/lib/types";

interface RuleListProps {
  rules: AlertRule[];
  onToggle: (ruleId: string, enabled: boolean) => void;
  onDelete: (ruleId: string) => void;
  onCreateNew: () => void;
}

function formatConditionInEnglish(condition: any): string {
  const { type, params } = condition;
  const tfSuffix = params.timeframe ? ` (${params.timeframe})` : '';
  switch (type) {
    case 'PRICE_ZONE':
      return `Price is between $${params.min} and $${params.max}`;
    case 'VOLUME_SPIKE':
      return `Volume surge is greater than ${params.multiplier}x${tfSuffix}`;
    case 'RSI_THRESHOLD':
      return `RSI (14) is ${params.operator || '<='} ${params.value}${tfSuffix}`;
    case 'PRICE_ABOVE':
      return `Price is above $${params.value}`;
    case 'PRICE_BELOW':
      return `Price is below $${params.value}`;
    case 'EMA_CROSSOVER':
      return `EMA crossover: EMA20 ${params.operator === '>' ? 'crossed above' : 'crossed below'} EMA50${tfSuffix}`;
    case 'MACD_CROSSOVER':
      return `MACD crossover: MACD Line ${params.operator === '>' ? 'crossed above' : 'crossed below'} Signal Line${tfSuffix}`;
    case 'BOLLINGER_BAND_BREAKOUT':
      return `Bollinger Bands: Price broke ${params.checkType === 'UPPER' ? 'above Upper' : 'below Lower'} Band${tfSuffix}`;
    case 'NEWS_SENTIMENT':
      return `News sentiment is >= ${(params.minScore * 100).toFixed(0)}%`;
    default:
      return type;
  }
}

export function RuleList({ rules, onToggle, onDelete, onCreateNew }: RuleListProps) {
  return (
    <div className="glass-panel">
      <div className="mb-4 flex items-center justify-between border-b border-white/[0.07] pb-3">
        <h2 className="text-lg font-bold text-white">Active Rules</h2>
        <button
          onClick={onCreateNew}
          className="rounded-lg bg-gradient-to-r from-indigo-500 to-violet-500 px-3 py-1.5 text-xs font-bold text-white transition hover:-translate-y-0.5"
        >
          + New Rule
        </button>
      </div>

      {rules.length === 0 && (
        <p className="text-sm text-slate-500">No rules configured. Click &quot;+ New Rule&quot; to get started.</p>
      )}

      <div className="space-y-3">
        {rules.map((r) => (
          <div
            key={r.id}
            className="rounded-xl border border-white/[0.07] bg-[var(--bg-panel)] p-4 transition hover:border-indigo-500/30"
          >
            <div className="flex items-center justify-between">
              <div className="font-extrabold text-cyan-400">{r.assetSymbol} Confluence Block</div>
              <div className="flex items-center gap-3">
                <label className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-500">
                  <input
                    type="checkbox"
                    checked={r.isEnabled}
                    onChange={() => onToggle(r.id, !r.isEnabled)}
                    className="accent-cyan-500"
                  />
                  Active
                </label>
                <button
                  onClick={() => onDelete(r.id)}
                  className="text-xs text-slate-600 transition hover:text-rose-400"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Condition Boxes */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {r.conditions.map((c, i) => (
                <span key={i} className="flex items-center gap-2">
                  {i > 0 && (
                    <span className="rounded bg-indigo-500/10 border border-indigo-500/25 px-1.5 py-0.5 text-[0.68rem] font-extrabold uppercase text-indigo-400">
                      {r.confluenceOperator === 'OR' ? 'OR' : 'AND'}
                    </span>
                  )}
                  <span className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-1.5 text-xs text-slate-300 font-semibold shadow-sm">
                    {formatConditionInEnglish(c)}
                  </span>
                </span>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {r.urgencyFilter.map((u) => (
                <span
                  key={u}
                  className="rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[0.7rem] font-bold text-amber-400"
                >
                  {u}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
