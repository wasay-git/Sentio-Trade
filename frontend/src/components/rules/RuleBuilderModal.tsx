// ============================================================================
// SENTIO TRADE — RULE BUILDER MODAL COMPONENT
// ============================================================================

"use client";

import { useState } from "react";
import type { RuleCondition, ChannelType, Urgency } from "@/lib/types";

interface RuleBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (rule: {
    assetSymbol: string;
    name: string;
    conditions: RuleCondition[];
    channels: ChannelType[];
    urgencyFilter: Urgency[];
    cooldownMinutes: number;
  }) => void;
  defaultSymbol?: string;
}

const SYMBOLS = ["TSLA", "NVDA", "AAPL", "MSFT", "AMZN", "BTC-USD", "ETH-USD", "EUR/USD", "GOLD"];

export function RuleBuilderModal({ isOpen, onClose, onSave, defaultSymbol }: RuleBuilderModalProps) {
  const [symbol, setSymbol] = useState(defaultSymbol || "TSLA");
  const [priceMin, setPriceMin] = useState("218");
  const [priceMax, setPriceMax] = useState("222");
  const [volumeMultiplier, setVolumeMultiplier] = useState("2.5");
  const [rsiThreshold, setRsiThreshold] = useState("35");
  const [rsiOperator, setRsiOperator] = useState("<=");
  const [sentimentMin, setSentimentMin] = useState("0.70");
  const [channels, setChannels] = useState<ChannelType[]>(["TELEGRAM", "EMAIL", "IN_APP"]);
  const [cooldown, setCooldown] = useState("60");

  if (!isOpen) return null;

  function toggleChannel(ch: ChannelType) {
    setChannels((prev) =>
      prev.includes(ch) ? prev.filter((c) => c !== ch) : [...prev, ch]
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const conditions: RuleCondition[] = [
      { type: "PRICE_ZONE", params: { min: parseFloat(priceMin), max: parseFloat(priceMax) } },
      { type: "VOLUME_SPIKE", params: { multiplier: parseFloat(volumeMultiplier) } },
      { type: "RSI_THRESHOLD", params: { value: parseFloat(rsiThreshold), operator: rsiOperator } },
      { type: "NEWS_SENTIMENT", params: { minScore: parseFloat(sentimentMin), urgencyLevels: ["BREAKING", "WATCH"] } },
    ];

    onSave({
      assetSymbol: symbol,
      name: `${symbol} Confluence Rule`,
      conditions,
      channels,
      urgencyFilter: ["BREAKING", "WATCH"],
      cooldownMinutes: parseInt(cooldown, 10),
    });
  }

  return (
    <div className="fixed inset-0 z-[999] flex items-center justify-center bg-[rgba(3,5,9,0.85)] backdrop-blur-sm">
      <div className="glass-panel w-[90%] max-w-[650px] max-h-[90vh] overflow-y-auto border-indigo-500/35">
        <div className="mb-4 flex items-center justify-between border-b border-white/[0.07] pb-3">
          <h2 className="text-lg font-bold text-white">⚙️ Create Multi-Condition Confluence Rule</h2>
          <button onClick={onClose} className="text-xl text-white hover:text-rose-400">✕</button>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Symbol */}
          <div className="mb-5">
            <label className="mb-1.5 block text-sm font-bold text-slate-400">Target Symbol</label>
            <select
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              className="w-full rounded-xl border border-white/[0.07] bg-[var(--bg-input)] px-4 py-2.5 text-white outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
            >
              {SYMBOLS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          {/* Price Zone */}
          <div className="mb-5">
            <label className="mb-1.5 block text-sm font-bold text-slate-400">1. Price Zone (Support / Resistance)</label>
            <div className="flex gap-3">
              <input type="number" step="0.01" value={priceMin} onChange={(e) => setPriceMin(e.target.value)}
                className="flex-1 rounded-xl border border-white/[0.07] bg-[var(--bg-input)] px-4 py-2.5 text-white outline-none focus:border-indigo-500"
                placeholder="Min price" />
              <span className="self-center text-slate-500">—</span>
              <input type="number" step="0.01" value={priceMax} onChange={(e) => setPriceMax(e.target.value)}
                className="flex-1 rounded-xl border border-white/[0.07] bg-[var(--bg-input)] px-4 py-2.5 text-white outline-none focus:border-indigo-500"
                placeholder="Max price" />
            </div>
          </div>

          {/* Volume */}
          <div className="mb-5">
            <label className="mb-1.5 block text-sm font-bold text-slate-400">2. Volume Surge Multiplier</label>
            <select value={volumeMultiplier} onChange={(e) => setVolumeMultiplier(e.target.value)}
              className="w-full rounded-xl border border-white/[0.07] bg-[var(--bg-input)] px-4 py-2.5 text-white outline-none focus:border-indigo-500">
              <option value="1.5">&gt; 1.5x 20-period volume</option>
              <option value="2.5">&gt; 2.5x 20-period volume</option>
              <option value="4.0">&gt; 4.0x Institutional spike</option>
            </select>
          </div>

          {/* RSI */}
          <div className="mb-5">
            <label className="mb-1.5 block text-sm font-bold text-slate-400">3. RSI(14) Threshold</label>
            <div className="flex gap-3">
              <select value={rsiOperator} onChange={(e) => setRsiOperator(e.target.value)}
                className="w-24 rounded-xl border border-white/[0.07] bg-[var(--bg-input)] px-3 py-2.5 text-white outline-none focus:border-indigo-500">
                <option value="<=">&lt;=</option>
                <option value=">=">&gt;=</option>
              </select>
              <input type="number" value={rsiThreshold} onChange={(e) => setRsiThreshold(e.target.value)}
                className="flex-1 rounded-xl border border-white/[0.07] bg-[var(--bg-input)] px-4 py-2.5 text-white outline-none focus:border-indigo-500" />
            </div>
          </div>

          {/* Sentiment */}
          <div className="mb-5">
            <label className="mb-1.5 block text-sm font-bold text-slate-400">4. Min News Sentiment Score</label>
            <select value={sentimentMin} onChange={(e) => setSentimentMin(e.target.value)}
              className="w-full rounded-xl border border-white/[0.07] bg-[var(--bg-input)] px-4 py-2.5 text-white outline-none focus:border-indigo-500">
              <option value="0.60">&gt; 60% Bullish</option>
              <option value="0.70">&gt; 70% Strong Bullish</option>
              <option value="0.85">&gt; 85% High Impact</option>
            </select>
          </div>

          {/* Channels */}
          <div className="mb-5">
            <label className="mb-1.5 block text-sm font-bold text-slate-400">5. Notification Channels</label>
            <div className="grid grid-cols-3 gap-2">
              {(["TELEGRAM", "WHATSAPP", "EMAIL", "DISCORD", "IN_APP"] as ChannelType[]).map((ch) => (
                <label
                  key={ch}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                    channels.includes(ch)
                      ? "border-indigo-500/40 bg-indigo-500/10 font-bold text-white"
                      : "border-white/[0.07] text-slate-500"
                  }`}
                >
                  <input type="checkbox" checked={channels.includes(ch)} onChange={() => toggleChannel(ch)} className="hidden" />
                  {ch === "TELEGRAM" ? "📱" : ch === "WHATSAPP" ? "💬" : ch === "EMAIL" ? "📩" : ch === "DISCORD" ? "🎮" : "🔔"} {ch}
                </label>
              ))}
            </div>
          </div>

          {/* Cooldown */}
          <div className="mb-6">
            <label className="mb-1.5 block text-sm font-bold text-slate-400">6. Alert Cooldown (minutes)</label>
            <input type="number" value={cooldown} onChange={(e) => setCooldown(e.target.value)}
              className="w-full rounded-xl border border-white/[0.07] bg-[var(--bg-input)] px-4 py-2.5 text-white outline-none focus:border-indigo-500" />
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={onClose}
              className="rounded-xl border border-white/[0.07] px-5 py-2 text-sm font-bold text-slate-400 transition hover:text-white">
              Cancel
            </button>
            <button type="submit"
              className="rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 px-5 py-2 text-sm font-bold text-white shadow-[0_0_15px_rgba(16,185,129,0.3)] transition hover:-translate-y-0.5">
              Save &amp; Activate Rule
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
