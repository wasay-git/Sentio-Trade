// ============================================================================
// SENTIO TRADE — SETTINGS PAGE COMPONENT (Channel Configuration)
// ============================================================================

"use client";

import { useState, useEffect } from "react";
import type { Urgency } from "@/lib/types";

interface SettingsProps {
  initialPreferences?: any;
  onSave: (prefs: any) => void;
}

export function SettingsPanel({ initialPreferences, onSave }: SettingsProps) {
  const [telegramEnabled, setTelegramEnabled] = useState(false);
  const [telegramChatId, setTelegramChatId] = useState("");
  const [whatsappEnabled, setWhatsappEnabled] = useState(false);
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [emailAddress, setEmailAddress] = useState("");
  const [discordEnabled, setDiscordEnabled] = useState(false);
  const [discordWebhook, setDiscordWebhook] = useState("");
  const [pushEnabled, setPushEnabled] = useState(true);
  const [urgencyFilter, setUrgencyFilter] = useState<Urgency[]>(["BREAKING", "WATCH"]);
  const [alertStrictness, setAlertStrictness] = useState(70);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (initialPreferences) {
      setTelegramEnabled(initialPreferences.telegramEnabled ?? false);
      setTelegramChatId(initialPreferences.telegramChatId ?? "");
      setWhatsappEnabled(initialPreferences.whatsappEnabled ?? false);
      setWhatsappNumber(initialPreferences.whatsappNumber ?? "");
      setEmailEnabled(initialPreferences.emailEnabled ?? true);
      setEmailAddress(initialPreferences.emailAddress ?? "");
      setDiscordEnabled(initialPreferences.discordEnabled ?? false);
      setDiscordWebhook(initialPreferences.discordWebhook ?? "");
      setPushEnabled(initialPreferences.pushEnabled ?? true);
      setUrgencyFilter(initialPreferences.urgencyFilter ?? ["BREAKING", "WATCH"]);
      setAlertStrictness(initialPreferences.alertStrictness ?? 70);
    }
  }, [initialPreferences]);

  function toggleUrgency(u: Urgency) {
    setUrgencyFilter((prev) =>
      prev.includes(u) ? prev.filter((x) => x !== u) : [...prev, u]
    );
  }

  function handleSave() {
    const prefs = {
      telegramEnabled,
      telegramChatId: telegramChatId || null,
      whatsappEnabled,
      whatsappNumber: whatsappNumber || null,
      emailEnabled,
      emailAddress: emailAddress || null,
      discordEnabled,
      discordWebhookUrl: discordWebhook || null,
      pushEnabled,
      urgencyFilter,
      alertStrictness,
    };
    onSave(prefs);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Header */}
      <div className="glass-panel">
        <h2 className="mb-2 text-xl font-bold text-white">
          ⚙️ Notification Channel Configuration
        </h2>
        <p className="text-sm text-slate-400">
          Configure where your confluence alerts get delivered. Enable one or more channels below
          and provide the required credentials. All credentials are stored securely on the server.
        </p>
      </div>

      {/* Telegram */}
      <div className="glass-panel">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">📱</span>
            <div>
              <h3 className="font-bold text-white">Telegram Bot</h3>
              <p className="text-xs text-slate-500">Instant alerts via @SentioTradeBot</p>
            </div>
          </div>
          <label className="relative inline-flex cursor-pointer items-center">
            <input
              type="checkbox"
              checked={telegramEnabled}
              onChange={() => setTelegramEnabled(!telegramEnabled)}
              className="peer sr-only"
            />
            <div className="h-6 w-11 rounded-full bg-slate-700 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all peer-checked:bg-indigo-500 peer-checked:after:translate-x-full" />
          </label>
        </div>
        {telegramEnabled && (
          <div className="fade-in">
            <label className="mb-1.5 block text-sm font-bold text-slate-400">
              Telegram Chat ID
            </label>
            <input
              type="text"
              value={telegramChatId}
              onChange={(e) => setTelegramChatId(e.target.value)}
              placeholder="e.g., 123456789"
              className="w-full rounded-xl border border-white/[0.07] bg-[var(--bg-input)] px-4 py-2.5 text-white outline-none focus:border-indigo-500"
            />
            <p className="mt-1.5 text-xs text-slate-600">
              Start a chat with @SentioTradeBot and send /start to get your Chat ID.
            </p>
          </div>
        )}
      </div>

      {/* WhatsApp */}
      <div className="glass-panel">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">💬</span>
            <div>
              <h3 className="font-bold text-white">WhatsApp (Twilio)</h3>
              <p className="text-xs text-slate-500">Direct messages via Twilio Business API</p>
            </div>
          </div>
          <label className="relative inline-flex cursor-pointer items-center">
            <input
              type="checkbox"
              checked={whatsappEnabled}
              onChange={() => setWhatsappEnabled(!whatsappEnabled)}
              className="peer sr-only"
            />
            <div className="h-6 w-11 rounded-full bg-slate-700 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all peer-checked:bg-emerald-500 peer-checked:after:translate-x-full" />
          </label>
        </div>
        {whatsappEnabled && (
          <div className="fade-in">
            <label className="mb-1.5 block text-sm font-bold text-slate-400">
              WhatsApp Number (with country code)
            </label>
            <input
              type="tel"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              placeholder="e.g., +14155238886"
              className="w-full rounded-xl border border-white/[0.07] bg-[var(--bg-input)] px-4 py-2.5 text-white outline-none focus:border-indigo-500"
            />
          </div>
        )}
      </div>

      {/* Email / Gmail */}
      <div className="glass-panel">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">📩</span>
            <div>
              <h3 className="font-bold text-white">Email / Gmail</h3>
              <p className="text-xs text-slate-500">HTML-formatted alert emails</p>
            </div>
          </div>
          <label className="relative inline-flex cursor-pointer items-center">
            <input
              type="checkbox"
              checked={emailEnabled}
              onChange={() => setEmailEnabled(!emailEnabled)}
              className="peer sr-only"
            />
            <div className="h-6 w-11 rounded-full bg-slate-700 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all peer-checked:bg-red-500 peer-checked:after:translate-x-full" />
          </label>
        </div>
        {emailEnabled && (
          <div className="fade-in">
            <label className="mb-1.5 block text-sm font-bold text-slate-400">
              Email Address
            </label>
            <input
              type="email"
              value={emailAddress}
              onChange={(e) => setEmailAddress(e.target.value)}
              placeholder="you@gmail.com"
              className="w-full rounded-xl border border-white/[0.07] bg-[var(--bg-input)] px-4 py-2.5 text-white outline-none focus:border-indigo-500"
            />
          </div>
        )}
      </div>

      {/* Discord */}
      <div className="glass-panel">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🎮</span>
            <div>
              <h3 className="font-bold text-white">Discord Webhook</h3>
              <p className="text-xs text-slate-500">Rich embed alerts to your server</p>
            </div>
          </div>
          <label className="relative inline-flex cursor-pointer items-center">
            <input
              type="checkbox"
              checked={discordEnabled}
              onChange={() => setDiscordEnabled(!discordEnabled)}
              className="peer sr-only"
            />
            <div className="h-6 w-11 rounded-full bg-slate-700 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all peer-checked:bg-violet-500 peer-checked:after:translate-x-full" />
          </label>
        </div>
        {discordEnabled && (
          <div className="fade-in">
            <label className="mb-1.5 block text-sm font-bold text-slate-400">
              Webhook URL
            </label>
            <input
              type="url"
              value={discordWebhook}
              onChange={(e) => setDiscordWebhook(e.target.value)}
              placeholder="https://discord.com/api/webhooks/..."
              className="w-full rounded-xl border border-white/[0.07] bg-[var(--bg-input)] px-4 py-2.5 text-white outline-none focus:border-indigo-500"
            />
          </div>
        )}
      </div>

      {/* Alert Preferences */}
      <div className="glass-panel">
        <h3 className="mb-4 font-bold text-white">🎛️ Alert Preferences</h3>

        {/* Urgency Filter */}
        <div className="mb-5">
          <label className="mb-2 block text-sm font-bold text-slate-400">
            Receive alerts for urgency levels:
          </label>
          <div className="flex gap-2">
            {(["BREAKING", "WATCH", "LOW"] as Urgency[]).map((u) => (
              <button
                key={u}
                onClick={() => toggleUrgency(u)}
                className={`rounded-lg border px-4 py-2 text-sm font-bold transition ${
                  urgencyFilter.includes(u)
                    ? u === "BREAKING"
                      ? "border-red-500/40 bg-red-500/15 text-red-400"
                      : u === "WATCH"
                      ? "border-amber-500/40 bg-amber-500/15 text-amber-400"
                      : "border-slate-500/40 bg-slate-500/15 text-slate-400"
                    : "border-white/[0.07] text-slate-600"
                }`}
              >
                {u === "BREAKING" ? "🚨" : u === "WATCH" ? "⚡" : "ℹ️"} {u}
              </button>
            ))}
          </div>
        </div>

        {/* Strictness Slider */}
        <div className="mb-5">
          <div className="mb-2 flex items-center justify-between">
            <label className="text-sm font-bold text-slate-400">
              Alert Strictness (Confluence Threshold)
            </label>
            <span className="font-mono text-lg font-bold text-cyan-400">{alertStrictness}%</span>
          </div>
          <input
            type="range"
            min={30}
            max={100}
            step={5}
            value={alertStrictness}
            onChange={(e) => setAlertStrictness(Number(e.target.value))}
            className="w-full accent-cyan-500"
          />
          <div className="mt-1 flex justify-between text-xs text-slate-600">
            <span>More alerts (30%)</span>
            <span>Fewer, higher-quality (100%)</span>
          </div>
        </div>

        {/* In-App Push */}
        <label className="flex cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={pushEnabled}
            onChange={() => setPushEnabled(!pushEnabled)}
            className="accent-cyan-500"
          />
          <span className="text-sm text-slate-400">
            🔔 Enable in-app push notifications (browser / WebSocket)
          </span>
        </label>
      </div>

      {/* Save Button */}
      <div className="flex justify-end">
        <button
          onClick={handleSave}
          className={`rounded-xl px-6 py-2.5 text-sm font-bold text-white transition hover:-translate-y-0.5 ${
            saved
              ? "bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.4)]"
              : "bg-gradient-to-r from-indigo-500 to-violet-500 shadow-[var(--glow-indigo)]"
          }`}
        >
          {saved ? "✓ Preferences Saved" : "Save Preferences"}
        </button>
      </div>
    </div>
  );
}
