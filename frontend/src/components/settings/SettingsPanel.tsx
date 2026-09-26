// ============================================================================
// SENTIO TRADE — SETTINGS PAGE COMPONENT (Channel Configuration)
// ============================================================================

"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import type { Urgency } from "@/lib/types";
import { api } from "@/lib/api";

interface SettingsProps {
  initialPreferences?: any;
  onSave: (prefs: any) => void;
  onOpenReview?: () => void;
}

export function SettingsPanel({ initialPreferences, onSave, onOpenReview }: SettingsProps) {
  const [telegramEnabled, setTelegramEnabled] = useState(false);
  const [telegramChatId, setTelegramChatId] = useState("");
  const [whatsappEnabled, setWhatsappEnabled] = useState(false);
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [emailAddress, setEmailAddress] = useState("");
  const [discordEnabled, setDiscordEnabled] = useState(false);
  const [discordWebhook, setDiscordWebhook] = useState("");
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
      setDiscordEnabled(initialPreferences.discordEnabled ?? false);
      setDiscordWebhook(initialPreferences.discordWebhook ?? "");
    }
  }, [initialPreferences]);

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
          Notification Channel Configuration
        </h2>
        <p className="text-sm text-slate-400">
          Configure where your confluence alerts get delivered. Enable one or more channels below
          and provide the required credentials. All credentials are stored securely on the server.
        </p>
      </div>

      {/* WhatsApp */}
      <div className="glass-panel">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div>
              <h3 className="font-bold text-white">WhatsApp</h3>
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

      {/* Email */}
      <div className="glass-panel">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div>
              <h3 className="font-bold text-white">Email</h3>
            </div>
          </div>
          <label className="relative inline-flex cursor-pointer items-center">
            <input
              type="checkbox"
              checked={emailEnabled}
              onChange={() => setEmailEnabled(!emailEnabled)}
              className="peer sr-only"
            />
            <div className="h-6 w-11 rounded-full bg-slate-700 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all peer-checked:bg-indigo-500 peer-checked:after:translate-x-full" />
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



      {/* Review Re-direction */}
      <div className="glass-panel space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white">Leave Us a Review</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Share your feedback on confluence triggers, alert speed, and journaling to help improve Sentio.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenReview}
            className="rounded-xl border border-indigo-400/30 bg-indigo-500/10 px-4 py-2 text-xs font-bold text-indigo-300 hover:bg-indigo-500/20 transition hover:scale-[1.02] text-center shrink-0 cursor-pointer"
          >
            Leave a Review
          </button>
        </div>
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
          {saved ? "Preferences Saved" : "Save Preferences"}
        </button>
      </div>
    </div>
  );
}
