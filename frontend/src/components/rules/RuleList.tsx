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

export function RuleList({ rules, onToggle, onDelete, onCreateNew }: RuleListProps) {
  return (
    <div className="glass-panel">
      <div className="mb-4 flex items-center justify-between border-b border-white/[0.07] pb-3">
        <h2 className="text-lg font-bold text-white">⚡ Active Confluence Rules</h2>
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
              <div className="font-extrabold text-cyan-400">${r.assetSymbol} Confluence Stack</div>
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

            <div className="mt-2 font-mono text-sm text-white">
              {r.conditions.map((c, i) => (
                <span key={i}>
                  {i > 0 && <span className="mx-1 text-indigo-400">{r.confluenceOperator}</span>}
                  <span className="text-slate-300">
                    {c.type}({JSON.stringify(c.params)})
                  </span>
                </span>
              ))}
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {r.urgencyFilter.map((u) => (
                <span
                  key={u}
                  className="rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[0.7rem] font-bold text-amber-400"
                >
                  {u}
                </span>
              ))}
              {r.channels.map((ch) => (
                <span
                  key={ch}
                  className="rounded border border-white/[0.07] bg-white/[0.03] px-2 py-0.5 text-[0.7rem] font-bold text-slate-400"
                >
                  📲 {ch}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
