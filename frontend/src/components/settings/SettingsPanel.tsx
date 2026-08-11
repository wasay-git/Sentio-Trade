// ============================================================================
// SENTIO TRADE — SETTINGS PAGE COMPONENT (Channel Configuration)
// ============================================================================

"use client";

import { useState, useEffect } from "react";
import type { Urgency } from "@/lib/types";
import { api } from "@/lib/api";

interface SettingsProps {
  initialPreferences?: any;
  onSave: (prefs: any) => void;
  user?: any;
  onRefreshUser?: () => void;
}

export function SettingsPanel({ initialPreferences, onSave, user, onRefreshUser }: SettingsProps) {
  const [telegramEnabled, setTelegramEnabled] = useState(false);
  const [telegramChatId, setTelegramChatId] = useState("");
  const [whatsappEnabled, setWhatsappEnabled] = useState(false);
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [emailAddress, setEmailAddress] = useState("");
  const [discordEnabled, setDiscordEnabled] = useState(false);
  const [discordWebhook, setDiscordWebhook] = useState("");
  const [saved, setSaved] = useState(false);

  const [loadingTier, setLoadingTier] = useState<string | null>(null);
  const [billingError, setBillingError] = useState<string | null>(null);

  async function handleUpgrade(targetTier: 'STRATEGIST' | 'MARKET_MAKER') {
    setLoadingTier(targetTier);
    setBillingError(null);
    try {
      const res = await api.createCheckoutSession(targetTier);
      if (res && res.url) {
        if (res.url.includes('mock-checkout=success')) {
          await api.mockUpgrade(targetTier);
          if (onRefreshUser) onRefreshUser();
          alert(`[MOCK BILLING] Successfully upgraded to ${targetTier}!`);
        } else {
          window.location.href = res.url;
        }
      }
    } catch (err: any) {
      console.error('[Billing] Upgrade failed:', err.message);
      setBillingError(err.message || 'Failed to initialize checkout session');
    } finally {
      setLoadingTier(null);
    }
  }

  async function handleManageBilling() {
    setLoadingTier('MANAGE');
    setBillingError(null);
    try {
      const res = await api.createPortalSession();
      if (res && res.url) {
        if (res.url.includes('mock-portal=success')) {
          await api.mockUpgrade('OBSERVER');
          if (onRefreshUser) onRefreshUser();
          alert('[MOCK BILLING] Subscription reset back to Observer plan.');
        } else {
          window.location.href = res.url;
        }
      }
    } catch (err: any) {
      console.error('[Billing] Portal failed:', err.message);
      setBillingError(err.message || 'Failed to open customer portal');
    } finally {
      setLoadingTier(null);
    }
  }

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

      {/* Telegram */}
      <div className="glass-panel">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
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



      {/* Save Button */}
      <div className="flex justify-end border-b border-white/[0.07] pb-6">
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

      {/* Subscription Billing Panel */}
      <div className="glass-panel space-y-6">
        <div>
          <h2 className="mb-2 text-xl font-bold text-white">Subscription & Billing Management</h2>
          <p className="text-sm text-slate-400">
            Select a plan to unlock advanced multi-timeframe confluence alerts, customized conditions counts, and priority notification delivery.
          </p>
        </div>

        {billingError && (
          <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-xs font-semibold text-rose-400">
            ⚠️ {billingError}
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-3">
          {/* OBSERVER (Free) */}
          <div className={`relative flex flex-col justify-between rounded-2xl border p-5 transition duration-300 ${
            user?.tier === 'OBSERVER' 
              ? 'border-cyan-500/40 bg-cyan-950/10 shadow-[0_0_20px_rgba(6,182,212,0.08)]' 
              : 'border-white/[0.06] bg-slate-900/40 hover:border-white/10'
          }`}>
            {user?.tier === 'OBSERVER' && (
              <span className="absolute -top-2.5 left-4 rounded bg-cyan-500 px-2 py-0.5 text-[9px] font-black uppercase text-slate-950 tracking-wider">
                Current Plan
              </span>
            )}
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider text-slate-400">Observer</h3>
              <div className="my-2 flex items-baseline gap-1">
                <span className="text-2xl font-black text-white">$0</span>
                <span className="text-[10px] text-slate-500 font-bold">/ forever</span>
              </div>
              <ul className="mt-4 space-y-2 text-[11px] text-slate-400">
                <li className="flex items-center gap-1.5">
                  <span className="text-emerald-400 font-bold">✓</span> Read-only watchlists
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="text-emerald-400 font-bold">✓</span> Real-time indicators
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="text-emerald-400 font-bold">✓</span> All delivery channels
                </li>
                <li className="flex items-center gap-1.5 text-slate-600">
                  <span className="text-rose-500/50 font-bold">✕</span> No confluence rules
                </li>
              </ul>
            </div>
            <div className="mt-6">
              <button
                disabled
                className="w-full rounded-xl bg-white/[0.03] border border-white/[0.05] py-2 text-xs font-extrabold text-slate-500 cursor-not-allowed"
              >
                {user?.tier === 'OBSERVER' ? 'Active Plan' : 'Free tier'}
              </button>
            </div>
          </div>

          {/* STRATEGIST ($29) */}
          <div className={`relative flex flex-col justify-between rounded-2xl border p-5 transition duration-300 ${
            user?.tier === 'STRATEGIST' 
              ? 'border-indigo-500/40 bg-indigo-950/10 shadow-[0_0_20px_rgba(99,102,241,0.08)]' 
              : 'border-white/[0.06] bg-slate-900/40 hover:border-white/10'
          }`}>
            {user?.tier === 'STRATEGIST' && (
              <span className="absolute -top-2.5 left-4 rounded bg-indigo-500 px-2 py-0.5 text-[9px] font-black uppercase text-white tracking-wider">
                Current Plan
              </span>
            )}
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider text-indigo-400">Strategist</h3>
              <div className="my-2 flex items-baseline gap-1">
                <span className="text-2xl font-black text-white">$29</span>
                <span className="text-[10px] text-slate-500 font-bold">/ month</span>
              </div>
              <ul className="mt-4 space-y-2 text-[11px] text-slate-400">
                <li className="flex items-center gap-1.5">
                  <span className="text-emerald-400 font-bold">✓</span> Unlimited alert rules
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="text-emerald-400 font-bold">✓</span> Max 1 rule per asset
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="text-emerald-400 font-bold">✓</span> Max 5 conditions / rule
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="text-emerald-400 font-bold">✓</span> All active timeframes
                </li>
              </ul>
            </div>
            <div className="mt-6">
              {user?.tier === 'STRATEGIST' ? (
                <button
                  onClick={handleManageBilling}
                  disabled={loadingTier !== null}
                  className="w-full rounded-xl bg-indigo-500/10 border border-indigo-500/30 py-2 text-xs font-extrabold text-indigo-300 hover:bg-indigo-500/20 transition"
                >
                  {loadingTier === 'MANAGE' ? 'Connecting...' : 'Manage Plan'}
                </button>
              ) : (
                <button
                  onClick={() => handleUpgrade('STRATEGIST')}
                  disabled={loadingTier !== null}
                  className="w-full rounded-xl bg-indigo-600 py-2 text-xs font-black text-white shadow-[var(--glow-indigo)] hover:bg-indigo-500 hover:-translate-y-0.5 transition active:translate-y-0"
                >
                  {loadingTier === 'STRATEGIST' ? 'Redirecting...' : 'Upgrade Now'}
                </button>
              )}
            </div>
          </div>

          {/* MARKET MAKER ($45) */}
          <div className={`relative flex flex-col justify-between rounded-2xl border p-5 transition duration-300 ${
            user?.tier === 'MARKET_MAKER' 
              ? 'border-violet-500/40 bg-violet-950/10 shadow-[0_0_20px_rgba(139,92,246,0.08)]' 
              : 'border-white/[0.06] bg-slate-900/40 hover:border-white/10'
          }`}>
            {user?.tier === 'MARKET_MAKER' && (
              <span className="absolute -top-2.5 left-4 rounded bg-violet-500 px-2 py-0.5 text-[9px] font-black uppercase text-white tracking-wider">
                Current Plan
              </span>
            )}
            <div>
              <h3 className="text-sm font-black uppercase tracking-wider text-violet-400">Market Maker</h3>
              <div className="my-2 flex items-baseline gap-1">
                <span className="text-2xl font-black text-white">$45</span>
                <span className="text-[10px] text-slate-500 font-bold">/ month</span>
              </div>
              <ul className="mt-4 space-y-2 text-[11px] text-slate-400">
                <li className="flex items-center gap-1.5 font-bold text-violet-300">
                  <span className="text-emerald-400">✓</span> Unlimited rules per asset
                </li>
                <li className="flex items-center gap-1.5 font-bold text-violet-300">
                  <span className="text-emerald-400">✓</span> No condition size caps
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="text-emerald-400">✓</span> All indicators confluenced
                </li>
                <li className="flex items-center gap-1.5">
                  <span className="text-emerald-400">✓</span> Priority notification delivery
                </li>
              </ul>
            </div>
            <div className="mt-6">
              {user?.tier === 'MARKET_MAKER' ? (
                <button
                  onClick={handleManageBilling}
                  disabled={loadingTier !== null}
                  className="w-full rounded-xl bg-violet-500/10 border border-violet-500/30 py-2 text-xs font-extrabold text-violet-300 hover:bg-violet-500/20 transition"
                >
                  {loadingTier === 'MANAGE' ? 'Connecting...' : 'Manage Plan'}
                </button>
              ) : (
                <button
                  onClick={() => handleUpgrade('MARKET_MAKER')}
                  disabled={loadingTier !== null}
                  className="w-full rounded-xl bg-violet-600 py-2 text-xs font-black text-white shadow-[0_0_15px_rgba(139,92,246,0.3)] hover:bg-violet-500 hover:-translate-y-0.5 transition active:translate-y-0"
                >
                  {loadingTier === 'MARKET_MAKER' ? 'Redirecting...' : 'Upgrade Now'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
