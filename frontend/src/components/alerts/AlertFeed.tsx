// ============================================================================
// SENTIO TRADE — ALERT FEED COMPONENT (Multi-Channel Preview)
// ============================================================================

"use client";

import { useState } from "react";
import type { AlertPayload } from "@/lib/types";

interface AlertFeedProps {
  alerts: AlertPayload[];
}

type Channel = "telegram" | "whatsapp" | "gmail";

const CHANNELS: { id: Channel; label: string; icon: string; color: string }[] = [
  { id: "telegram", label: "Telegram Bot", icon: "📱", color: "bg-[#229ed9]" },
  { id: "whatsapp", label: "WhatsApp Direct", icon: "💬", color: "bg-[#25d366]" },
  { id: "gmail", label: "Gmail / Email", icon: "📩", color: "bg-[#ea4335]" },
];

export function AlertFeed({ alerts }: AlertFeedProps) {
  const [activeChannel, setActiveChannel] = useState<Channel>("telegram");
  const alert = alerts[0];

  if (!alert) {
    return (
      <div className="glass-panel">
        <p className="text-sm text-slate-500">No alerts triggered yet. Create a confluence rule and simulate an event.</p>
      </div>
    );
  }

  return (
    <div className="glass-panel">
      <div className="mb-4 border-b border-white/[0.07] pb-3">
        <h2 className="mb-3 text-lg font-bold text-white">
          📲 Personalized Multi-Channel Notification Router
        </h2>

        {/* Channel Selector */}
        <div className="flex gap-1.5 rounded-xl bg-black/40 p-1">
          {CHANNELS.map((ch) => (
            <button
              key={ch.id}
              onClick={() => setActiveChannel(ch.id)}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-bold transition ${
                activeChannel === ch.id ? `${ch.color} text-white` : "text-slate-500 hover:text-white"
              }`}
            >
              {ch.icon} {ch.label}
            </button>
          ))}
        </div>
      </div>

      {/* Channel Previews */}
      <div className="fade-in">
        {activeChannel === "telegram" && <TelegramPreview alert={alert} />}
        {activeChannel === "whatsapp" && <WhatsAppPreview alert={alert} />}
        {activeChannel === "gmail" && <GmailPreview alert={alert} />}
      </div>
    </div>
  );
}

function TelegramPreview({ alert }: { alert: AlertPayload }) {
  return (
    <div className="rounded-xl border border-[#229ed9] bg-[var(--bg-panel)] p-5 shadow-[0_8px_24px_rgba(34,158,217,0.2)]">
      <div className="mb-2 font-mono text-xs font-bold text-[#229ed9]">
        📱 TELEGRAM BOT — @SentioTradeBot
      </div>

      <div className="mb-3 text-lg font-extrabold text-white">🚨 {alert.title}</div>

      <Section title="📍 Event Summary" content={alert.newsContext || "No news"} />
      <Section title="📊 Confluence Metrics">
        <div className="font-mono text-sm">
          <div>• Price: <strong>{alert.priceState}</strong></div>
          <div>• Volume: <strong>{alert.volumeState}</strong></div>
          <div>• Technical: <strong>{alert.technicalState}</strong></div>
        </div>
      </Section>
      <Section title="💡 Why It Matters" content={alert.whyItMatters} />
      {alert.historicalPrecedent && (
        <Section title="📜 Historical Precedent">
          <p className="font-bold text-emerald-400">{alert.historicalPrecedent}</p>
        </Section>
      )}
      <Section title="🎯 Watch Next" content={alert.watchNext} />
    </div>
  );
}

function WhatsAppPreview({ alert }: { alert: AlertPayload }) {
  return (
    <div className="mx-auto max-w-md rounded-[28px] border-8 border-[#1f2c34] bg-[#0b141a] p-4 shadow-[0_20px_40px_rgba(0,0,0,0.6)]">
      <div className="rounded-lg border-l-4 border-[#25d366] bg-[#111b21] p-3 text-sm text-[#e9edef]">
        <div className="mb-2 font-bold text-[#25d366]">⚡ SENTIO TRADE CONFLUENCE ALERT</div>
        <div>*Asset:* ${alert.symbol}</div>
        <div>*Urgency:* {alert.urgency}</div>
        <br />
        <div>*What Happened:*</div>
        <div>{alert.newsContext}</div>
        <br />
        <div>*Market State:*</div>
        <div>• Price: {alert.priceState}</div>
        <div>• Volume: {alert.volumeState}</div>
        <div>• RSI: {alert.technicalState}</div>
        <br />
        {alert.historicalPrecedent && (
          <>
            <div>*Historical:*</div>
            <div>{alert.historicalPrecedent}</div>
            <br />
          </>
        )}
        <div>*Watch Next:* {alert.watchNext}</div>
      </div>
    </div>
  );
}

function GmailPreview({ alert }: { alert: AlertPayload }) {
  return (
    <div className="rounded-xl border border-[#ea4335] bg-[#0e131f] p-5 shadow-[0_8px_24px_rgba(234,67,53,0.15)]">
      <div className="mb-2 text-xs font-bold text-[#ea4335]">📩 GMAIL HTML EMAIL PREVIEW</div>

      <div className="mb-4 border-b border-white/[0.07] pb-3 text-sm">
        <div><strong>From:</strong> Sentio Trade Intelligence &lt;alerts@sentiotrade.io&gt;</div>
        <div><strong>Subject:</strong> [{alert.urgency}] {alert.title}</div>
      </div>

      <div className="mb-4 rounded-lg border-l-4 border-emerald-500 bg-emerald-500/10 p-3">
        <h4 className="mb-1 font-bold text-emerald-400">Bullish Convergence Verified</h4>
        <p className="text-sm text-slate-400">{alert.newsContext}</p>
      </div>

      <div className="text-sm leading-relaxed text-slate-400">
        <p><strong>Metrics:</strong> {alert.priceState} | {alert.volumeState}</p>
        {alert.historicalPrecedent && (
          <p><strong>Historical:</strong> {alert.historicalPrecedent}</p>
        )}
      </div>
    </div>
  );
}

function Section({ title, content, children }: { title: string; content?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-3 text-sm">
      <div className="mb-1 text-[0.72rem] font-bold uppercase text-slate-500">{title}</div>
      {content ? <div className="text-slate-300">{content}</div> : children}
    </div>
  );
}
