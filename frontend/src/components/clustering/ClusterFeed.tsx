// ============================================================================
// SENTIO TRADE — CLUSTER FEED COMPONENT
// ============================================================================

"use client";

import type { NewsCluster } from "@/lib/types";

interface ClusterFeedProps {
  clusters: NewsCluster[];
}

export function ClusterFeed({ clusters }: ClusterFeedProps) {
  return (
    <div className="glass-panel">
      <div className="mb-4 flex items-center justify-between border-b border-white/[0.07] pb-3">
        <h2 className="flex items-center gap-2 text-lg font-bold text-white">
          News Clusters
        </h2>
        <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-[0.7rem] font-bold text-emerald-400">
          Strict Similarity Filter
        </span>
      </div>

      <p className="mb-5 text-sm text-slate-400">
        Headlines from dozens of outlets are analyzed in real-time. Articles discussing the{" "}
        <strong className="text-white">same market event</strong> are consolidated into a single alert
        to eliminate notification spam.
      </p>

      <div className="space-y-4">
        {clusters.length === 0 && (
          <p className="text-sm text-slate-500 py-4">No recent news clusters found.</p>
        )}
        {clusters.map((c) => (
          <div
            key={c.id}
            className="rounded-xl border border-white/[0.07] bg-[rgba(7,10,17,0.6)] p-5 transition hover:border-indigo-500/35 hover:bg-[rgba(13,17,26,0.9)]"
          >
            {/* Header */}
            <div className="mb-2 flex items-start justify-between gap-4">
              <h3 className="text-[1.05rem] font-bold leading-snug text-white">
                {c.masterHeadline}
              </h3>
              <span
                className={`shrink-0 rounded px-2 py-1 text-[0.7rem] font-bold uppercase ${
                  c.urgency === "BREAKING"
                    ? "bg-gradient-to-r from-red-500 to-red-700 text-white shadow-[0_0_12px_rgba(239,68,68,0.4)]"
                    : c.urgency === "WATCH"
                    ? "border border-amber-500/30 bg-amber-500/10 text-amber-400"
                    : "bg-white/[0.05] text-slate-400"
                }`}
              >
                {c.urgency}
              </span>
            </div>

            {/* Summary */}
            {c.aiSummary && (
              <div className="mb-3 rounded-lg border-l-[3px] border-cyan-500 bg-white/[0.02] p-3 text-sm text-slate-400">
                <strong className="text-slate-300">Summary:</strong> {c.aiSummary}
              </div>
            )}

            {/* Meta */}
            <div className="mb-3 flex flex-wrap gap-4 text-sm text-slate-500">
              <span>
                Affected:{" "}
                <strong className="text-white">{c.affectedAssets.join(", ")}</strong>
              </span>
              <span>
                Sentiment:{" "}
                <strong className="text-emerald-400">
                  {(c.sentimentScore * 100).toFixed(0)}%
                </strong>
              </span>
              <span>
                <strong>{c.articleCount} Sources Grouped</strong>
              </span>
            </div>

            {/* Sources */}
            <div className="border-t border-dashed border-white/[0.07] pt-3">
              <div className="mb-2 text-[0.72rem] font-bold uppercase text-slate-600">
                Consolidated Headlines:
              </div>
              {c.sourceHeadlines.map((s, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between py-1 text-sm text-slate-500"
                >
                  <span>
                    <strong>[{s.outlet}]</strong> {s.headline}
                  </span>
                  <span className="text-slate-600">{s.publishedAt}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
