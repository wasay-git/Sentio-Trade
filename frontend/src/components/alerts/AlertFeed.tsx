// ============================================================================
// SENTIO TRADE — IN-APP ALERT FEED & FEEDBACK MANAGER
// ============================================================================

"use client";

import { useState, useEffect } from "react";
import type { AlertPayload } from "@/lib/types";
import { api } from "@/lib/api";

interface AlertFeedProps {
  alerts: AlertPayload[];
}

export function AlertFeed({ alerts: initialAlerts }: AlertFeedProps) {
  const [alerts, setAlerts] = useState<AlertPayload[]>(initialAlerts);
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  useEffect(() => {
    setAlerts(initialAlerts);
  }, [initialAlerts]);

  const handleFeedback = async (
    alertId: string,
    feedback: "MADE_MONEY" | "SAVED_LOSS" | "NOT_HELPFUL"
  ) => {
    setSubmittingId(alertId);
    try {
      await api.updateAlertFeedback(alertId, feedback);
      setAlerts((prev) =>
        prev.map((a) => (a.id === alertId ? { ...a, userFeedback: feedback } : a))
      );
    } catch (err) {
      console.error("[Alert Feedback] Failed to submit feedback:", err);
    } finally {
      setSubmittingId(null);
    }
  };

  if (!alerts || alerts.length === 0) {
    return (
      <div className="glass-panel text-center py-12">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-500/10 text-slate-400">
          🔔
        </div>
        <h3 className="mb-1 text-sm font-bold text-slate-200">No triggered alerts</h3>
        <p className="text-xs text-slate-500 max-w-xs mx-auto">
          Create some indicator rules in the Rule Manager. As soon as market conditions match, logs will record here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between border-b border-white/[0.07] pb-3">
        <div>
          <h2 className="text-lg font-bold text-white">In-App Alert Activity Logs</h2>
          <p className="text-xs text-slate-400">Monitor triggered setups and submit accuracy feedback</p>
        </div>
        <span className="rounded-full bg-white/[0.04] border border-white/[0.08] px-2.5 py-1 text-[10px] font-bold text-slate-300">
          {alerts.length} Records
        </span>
      </div>

      <div className="grid gap-4">
        {alerts.map((alert, index) => {
          const isSubmitting = submittingId === alert.id;
          
          return (
            <div
              key={alert.id || `alert-${index}`}
              className="glass-panel relative flex flex-col justify-between border border-white/[0.05] p-5 hover:border-white/[0.09] transition-all duration-300 group overflow-hidden"
            >
              {/* Decorative top strip */}
              <div
                className={`absolute top-0 left-0 right-0 h-[2px] transition ${
                  alert.urgency === "BREAKING"
                    ? "bg-gradient-to-r from-red-500 to-amber-500"
                    : alert.urgency === "WATCH"
                    ? "bg-gradient-to-r from-indigo-500 to-cyan-500"
                    : "bg-slate-700"
                }`}
              />

              {/* Header row */}
              <div className="flex items-start justify-between gap-4 mb-2.5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold tracking-tight text-white">
                      ${alert.symbol}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[9px] font-extrabold tracking-wider ${
                        alert.urgency === "BREAKING"
                          ? "bg-red-500/10 border border-red-500/20 text-red-400"
                          : alert.urgency === "WATCH"
                          ? "bg-indigo-500/10 border border-indigo-500/20 text-indigo-400"
                          : "bg-slate-800 text-slate-400"
                      }`}
                    >
                      {alert.urgency}
                    </span>
                  </div>
                  <h3 className="mt-1 text-sm font-semibold text-slate-300">{alert.title}</h3>
                </div>
                <span className="text-[10px] font-medium text-slate-500">
                  {alert.id ? "Synced" : "Live Stream"}
                </span>
              </div>

              {/* Technical state badges */}
              <div className="flex flex-wrap gap-2 mb-4">
                <div className="rounded-lg bg-white/[0.02] border border-white/[0.04] px-3 py-1.5 text-xs font-semibold">
                  <span className="text-slate-500">Price:</span>{" "}
                  <span className="font-mono text-slate-300">{alert.priceState}</span>
                </div>
                <div className="rounded-lg bg-white/[0.02] border border-white/[0.04] px-3 py-1.5 text-xs font-semibold">
                  <span className="text-slate-500">Volume:</span>{" "}
                  <span className="font-mono text-slate-300">{alert.volumeState}</span>
                </div>
                <div className="rounded-lg bg-white/[0.02] border border-white/[0.04] px-3 py-1.5 text-xs font-semibold">
                  <span className="text-slate-500">RSI:</span>{" "}
                  <span className="font-mono text-slate-300">{alert.technicalState}</span>
                </div>
              </div>

              {/* Explainer card block */}
              <div className="space-y-2 rounded-xl bg-black/25 border border-white/[0.03] p-3 text-xs leading-relaxed text-slate-400 mb-4">
                <div>
                  <strong className="text-[10px] uppercase tracking-wider text-indigo-400 block mb-0.5">
                    Why It Matters
                  </strong>
                  <p>{alert.whyItMatters}</p>
                </div>
                {alert.newsContext && (
                  <div className="border-t border-white/[0.04] pt-2 mt-2">
                    <strong className="text-[10px] uppercase tracking-wider text-cyan-400 block mb-0.5">
                      News Context
                    </strong>
                    <p>{alert.newsContext}</p>
                  </div>
                )}
                <div className="border-t border-white/[0.04] pt-2 mt-2">
                  <strong className="text-[10px] uppercase tracking-wider text-slate-500 block mb-0.5">
                    Next Resistance Target / Cooldown Action
                  </strong>
                  <p>{alert.watchNext}</p>
                </div>
              </div>

              {/* User feedback row */}
              <div className="border-t border-white/[0.05] pt-3.5 mt-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <span className="text-xs font-bold text-slate-400">Did this alert help you?</span>

                {alert.id ? (
                  !alert.userFeedback ? (
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => handleFeedback(alert.id!, "MADE_MONEY")}
                        disabled={isSubmitting}
                        className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 text-xs font-bold text-emerald-400 transition hover:bg-emerald-500 hover:text-white disabled:opacity-50"
                      >
                        💰 Made Money
                      </button>
                      <button
                        onClick={() => handleFeedback(alert.id!, "SAVED_LOSS")}
                        disabled={isSubmitting}
                        className="rounded-lg bg-blue-500/10 border border-blue-500/20 px-3 py-1.5 text-xs font-bold text-blue-400 transition hover:bg-blue-500 hover:text-white disabled:opacity-50"
                      >
                        🛡️ Saved Loss
                      </button>
                      <button
                        onClick={() => handleFeedback(alert.id!, "NOT_HELPFUL")}
                        disabled={isSubmitting}
                        className="rounded-lg bg-red-500/10 border border-red-500/20 px-3 py-1.5 text-xs font-bold text-red-400 transition hover:bg-red-500 hover:text-white disabled:opacity-50"
                      >
                        ❌ Not Helpful
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500">Thank you for your feedback!</span>
                      <span
                        className={`rounded-lg px-2.5 py-1 text-xs font-bold border ${
                          alert.userFeedback === "MADE_MONEY"
                            ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                            : alert.userFeedback === "SAVED_LOSS"
                            ? "bg-blue-500/10 border-blue-500/30 text-blue-400"
                            : "bg-red-500/10 border-red-500/30 text-red-400"
                        }`}
                      >
                        {alert.userFeedback === "MADE_MONEY" && "💰 Reported: Made Money"}
                        {alert.userFeedback === "SAVED_LOSS" && "🛡️ Reported: Saved Loss"}
                        {alert.userFeedback === "NOT_HELPFUL" && "❌ Reported: Not Helpful"}
                      </span>
                    </div>
                  )
                ) : (
                  <span className="text-[10px] text-slate-600 font-semibold italic">
                    Save rule to enable feedback recording
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
