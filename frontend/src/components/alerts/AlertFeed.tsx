// ============================================================================
// SENTIO TRADE — IN-APP ALERT FEED & FEEDBACK MANAGER
// ============================================================================

"use client";

import { useState, useEffect } from "react";
import type { AlertPayload, AlertRule } from "@/lib/types";
import { api } from "@/lib/api";
import { formatSymbol } from "@/lib/formatters";

interface AlertFeedProps {
  alerts: AlertPayload[];
  rules?: AlertRule[];
}

function getMatchedConditionsList(alert: AlertPayload, rules?: AlertRule[]): string[] {
  // 1. If payload contains verified matchedConditions from the engine evaluation, return them
  if (alert.matchedConditions && Array.isArray(alert.matchedConditions) && alert.matchedConditions.length > 0) {
    return alert.matchedConditions;
  }

  // 2. Parse from whyItMatters text if it contains parentheses like "Rule Hit: My Rule (Cond 1, Cond 2)"
  if (alert.whyItMatters) {
    const parenMatch = alert.whyItMatters.match(/\(([^)]+)\)$/) || alert.whyItMatters.match(/\(([^)]+)\)/);
    if (parenMatch && parenMatch[1]) {
      const parsed = parenMatch[1]
        .split(/,\s*(?=[A-Z0-9$])/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (parsed.length > 0) {
        return parsed;
      }
    }
  }

  // 3. Fallback: match accurately against configured rule conditions
  const matchingRule = rules?.find((r) => r.assetSymbol === alert.symbol);
  if (matchingRule && matchingRule.conditions.length > 0) {
    const price = parseFloat(alert.priceState.replace(/[^0-9.]/g, "")) || 0;
    let rsi: number | null = null;
    const rsiMatch = alert.technicalState?.match(/RSI\(\d+\)\s*([0-9.]+)/i);
    if (rsiMatch) {
      rsi = parseFloat(rsiMatch[1]);
    }

    const hits: string[] = [];
    matchingRule.conditions.forEach((c) => {
      if (c.type === "PRICE_ZONE" && price >= c.params.min && price <= c.params.max) {
        hits.push(`Price in zone $${c.params.min} - $${c.params.max}`);
      } else if (c.type === "PRICE_ABOVE" && price >= c.params.value) {
        hits.push(`Price above $${c.params.value}`);
      } else if (c.type === "PRICE_BELOW" && price <= c.params.value) {
        hits.push(`Price below $${c.params.value}`);
      } else if (c.type === "RSI_THRESHOLD" && rsi !== null) {
        const op = c.params.operator || "<=";
        const val = c.params.value;
        if (op === "<=" && rsi <= val) {
          hits.push(`RSI(14) ${rsi.toFixed(1)} <= ${val}`);
        } else if (op === ">=" && rsi >= val) {
          hits.push(`RSI(14) ${rsi.toFixed(1)} >= ${val}`);
        }
      } else if (matchingRule.confluenceOperator === "AND") {
        if (c.type === "EMA_CROSSOVER") {
          hits.push(c.params.period ? `Price ${c.params.operator || ">="} EMA ${c.params.period}` : "EMA Trend crossover matched");
        } else if (c.type === "MACD_CROSSOVER") {
          hits.push("MACD Momentum crossover matched");
        } else if (c.type === "BOLLINGER_BAND_BREAKOUT") {
          hits.push(`Price broke ${c.params.checkType === "UPPER" ? "above Upper" : "below Lower"} Bollinger Band`);
        } else if (c.type) {
          hits.push(`${c.type.replace(/_/g, " ")} matched`);
        }
      }
    });

    if (hits.length > 0) {
      return hits;
    }
  }

  // 4. Default fallback: clean whyItMatters text
  if (alert.whyItMatters) {
    if (alert.whyItMatters.includes("confluence conditions matched")) {
      return ["Confluence parameters matched"];
    }
    return [alert.whyItMatters];
  }

  return ["Confluence condition matched"];
}

export function AlertFeed({ alerts: initialAlerts, rules }: AlertFeedProps) {
  const [alerts, setAlerts] = useState<AlertPayload[]>(initialAlerts);
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  useEffect(() => {
    setAlerts(initialAlerts);
  }, [initialAlerts]);

  const handleFeedback = async (
    alertIdentifier: string,
    feedback: "MADE_MONEY" | "SAVED_LOSS" | "NOT_HELPFUL"
  ) => {
    setSubmittingId(alertIdentifier);
    try {
      // Optimistically record feedback in local component state
      setAlerts((prev) =>
        prev.map((a, i) =>
          (a.id === alertIdentifier || `live-${i}` === alertIdentifier)
            ? { ...a, userFeedback: feedback }
            : a
        )
      );

      // Persist feedback to database if it's a persisted alert ID
      if (alertIdentifier && !alertIdentifier.startsWith("live-")) {
        await api.updateAlertFeedback(alertIdentifier, feedback);
      }
    } catch (err) {
      console.error("[Alert Feedback] Failed to submit feedback:", err);
    } finally {
      setSubmittingId(null);
    }
  };

  if (!alerts || alerts.length === 0) {
    return (
      <div className="glass-panel text-center py-12">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-slate-800 bg-white/[0.01] text-xs font-bold text-slate-500">
          00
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
          const alertKey = alert.id || `live-${index}`;
          const isSubmitting = submittingId === alertKey;
          const matchedConditions = getMatchedConditionsList(alert, rules);
          
          return (
            <div
              key={alertKey}
              className="glass-panel relative flex flex-col justify-between border border-white/[0.05] p-5 hover:border-white/[0.09] transition-all duration-300 group overflow-hidden"
            >
              {/* Decorative top strip */}
              <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-indigo-500 to-cyan-500" />

              {/* Header row */}
              <div className="flex items-start justify-between gap-4 mb-2.5">
                <div>
                  {(() => {
                    const fmt = formatSymbol(alert.symbol);
                    return (
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-extrabold tracking-tight text-white font-mono">
                          {fmt.pair}
                        </span>
                        {fmt.isFutures && (
                          <span className="rounded bg-cyan-500/10 border border-cyan-500/30 px-1.5 py-0.5 text-[8px] font-bold text-cyan-400 font-mono tracking-wide">
                            FUTURES
                          </span>
                        )}
                      </div>
                    );
                  })()}
                  <h3 className="mt-1 text-sm font-semibold text-slate-300">{alert.title}</h3>
                </div>
                <span className="text-[10px] font-medium text-slate-500">
                  {alert.id && !alert.id.startsWith("live-") ? "Synced" : "Live Stream"}
                </span>
              </div>

              {/* Technical state badges (Volume preview removed per specification) */}
              <div className="flex flex-wrap gap-2 mb-4">
                <div className="rounded-lg bg-white/[0.02] border border-white/[0.04] px-3 py-1.5 text-xs font-semibold">
                  <span className="text-slate-500">Price:</span>{" "}
                  <span className="font-mono text-slate-300">{alert.priceState}</span>
                </div>
                <div className="rounded-lg bg-white/[0.02] border border-white/[0.04] px-3 py-1.5 text-xs font-semibold">
                  <span className="text-slate-500">RSI:</span>{" "}
                  <span className="font-mono text-slate-300">{alert.technicalState}</span>
                </div>
              </div>

              {/* Explainer card block */}
              <div className="space-y-2 rounded-xl bg-black/25 border border-white/[0.03] p-3 text-xs leading-relaxed text-slate-400 mb-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <strong className="text-[10px] uppercase tracking-wider text-indigo-400 font-bold">
                      Rules Hit
                    </strong>
                    {matchedConditions.length > 1 && (
                      <span className="text-[10px] font-mono text-slate-500">
                        {matchedConditions.length} conditions matched
                      </span>
                    )}
                  </div>

                  {matchedConditions.length <= 1 ? (
                    <div className="flex items-center gap-2 text-xs font-mono text-slate-300">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0" />
                      <span>{matchedConditions[0] || "Confluence condition matched"}</span>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {matchedConditions.map((cond, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs font-mono text-slate-300">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0" />
                          <span>{cond}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {alert.newsContext && (
                  <div className="border-t border-white/[0.04] pt-2 mt-2">
                    <strong className="text-[10px] uppercase tracking-wider text-cyan-400 block mb-0.5">
                      News Context
                    </strong>
                    <p>{alert.newsContext}</p>
                  </div>
                )}
              </div>

              {/* User feedback row */}
              <div className="border-t border-white/[0.05] pt-3.5 mt-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <span className="text-xs font-bold text-slate-400">Did this alert help you?</span>

                {!alert.userFeedback ? (
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => handleFeedback(alertKey, "MADE_MONEY")}
                      disabled={isSubmitting}
                      className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 text-xs font-bold text-emerald-400 transition hover:bg-emerald-500 hover:text-white disabled:opacity-50"
                    >
                      Made Money
                    </button>
                    <button
                      onClick={() => handleFeedback(alertKey, "SAVED_LOSS")}
                      disabled={isSubmitting}
                      className="rounded-lg bg-blue-500/10 border border-blue-500/20 px-3 py-1.5 text-xs font-bold text-blue-400 transition hover:bg-blue-500 hover:text-white disabled:opacity-50"
                    >
                      Saved Loss
                    </button>
                    <button
                      onClick={() => handleFeedback(alertKey, "NOT_HELPFUL")}
                      disabled={isSubmitting}
                      className="rounded-lg bg-red-500/10 border border-red-500/20 px-3 py-1.5 text-xs font-bold text-red-400 transition hover:bg-red-500 hover:text-white disabled:opacity-50"
                    >
                      Not Helpful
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
                      {alert.userFeedback === "MADE_MONEY" && "Reported: Made Money"}
                      {alert.userFeedback === "SAVED_LOSS" && "Reported: Saved Loss"}
                      {alert.userFeedback === "NOT_HELPFUL" && "Reported: Not Helpful"}
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
