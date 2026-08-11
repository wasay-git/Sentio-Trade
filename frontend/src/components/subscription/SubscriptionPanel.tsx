// ============================================================================
// SENTIO TRADE — SUBSCRIPTION BILLING PANEL
// Dedicated screen for plan upgrades, billing portals, and Mock Billing support.
// ============================================================================

"use client";

import { useState } from "react";
import { api } from "@/lib/api";

interface SubscriptionPanelProps {
  user: any;
  onRefreshUser?: () => void;
}

export function SubscriptionPanel({ user, onRefreshUser }: SubscriptionPanelProps) {
  const [loadingTier, setLoadingTier] = useState<string | null>(null);
  const [billingError, setBillingError] = useState<string | null>(null);
  const [billingSuccess, setBillingSuccess] = useState<string | null>(null);

  async function handleUpgrade(targetTier: 'STRATEGIST' | 'MARKET_MAKER') {
    setLoadingTier(targetTier);
    setBillingError(null);
    setBillingSuccess(null);
    try {
      const res = await api.createCheckoutSession(targetTier);
      if (res && res.url) {
        if (res.url.includes('mock-checkout=success')) {
          await api.mockUpgrade(targetTier);
          // Sync localStorage instantly
          const storedUser = localStorage.getItem("sentio_user");
          if (storedUser) {
            const u = JSON.parse(storedUser);
            u.tier = targetTier;
            localStorage.setItem("sentio_user", JSON.stringify(u));
          }
          if (onRefreshUser) onRefreshUser();
          setBillingSuccess(`Successfully upgraded to ${targetTier}! Welcome to premium features.`);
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
    setBillingSuccess(null);
    try {
      const res = await api.createPortalSession();
      if (res && res.url) {
        if (res.url.includes('mock-portal=success')) {
          await api.mockUpgrade('OBSERVER');
          // Sync localStorage instantly
          const storedUser = localStorage.getItem("sentio_user");
          if (storedUser) {
            const u = JSON.parse(storedUser);
            u.tier = 'OBSERVER';
            localStorage.setItem("sentio_user", JSON.stringify(u));
          }
          if (onRefreshUser) onRefreshUser();
          setBillingSuccess('Subscription successfully downgraded back to Observer (Free) tier.');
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

  return (
    <div className="mx-auto max-w-4xl space-y-6 fade-in">
      {/* Header Info */}
      <div className="glass-panel">
        <h2 className="mb-2 text-xl font-bold text-white">Subscription & Billing Management</h2>
        <p className="text-sm text-slate-400">
          Manage your account pricing tier. Upgrade to unlock multi-timeframe confluence rule engines, expanded conditions count, and priority notification updates.
        </p>
      </div>

      {billingSuccess && (
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-xs font-semibold text-emerald-400 flex items-center justify-between fade-in">
          <span>🎉 {billingSuccess}</span>
          <button 
            type="button" 
            onClick={() => setBillingSuccess(null)} 
            className="text-emerald-400 font-extrabold hover:text-white transition px-2"
          >
            ✕
          </button>
        </div>
      )}

      {billingError && (
        <div className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-xs font-semibold text-rose-400">
          ⚠️ {billingError}
        </div>
      )}

      {/* Grid of pricing cards */}
      <div className="grid gap-6 md:grid-cols-3">
        {/* OBSERVER (Free) */}
        <div className={`relative flex flex-col justify-between rounded-2xl border p-6 transition duration-300 ${
          user?.tier === 'OBSERVER' 
            ? 'border-cyan-500/40 bg-cyan-950/5 shadow-[0_0_25px_rgba(6,182,212,0.08)]' 
            : 'border-white/[0.06] bg-slate-900/25 hover:border-white/10'
        }`}>
          {user?.tier === 'OBSERVER' && (
            <span className="absolute -top-3 left-4 rounded-full bg-cyan-500 px-3 py-0.5 text-[9px] font-black uppercase text-slate-950 tracking-wider shadow">
              Active Plan
            </span>
          )}
          <div>
            <h3 className="text-xs font-black uppercase tracking-widest text-slate-500">Observer</h3>
            <div className="my-3 flex items-baseline gap-1">
              <span className="text-3xl font-black text-white">$0</span>
              <span className="text-[10px] text-slate-500 font-bold">/ forever</span>
            </div>
            <ul className="mt-6 space-y-3.5 text-xs text-slate-400">
              <li className="flex items-center gap-2">
                <span className="text-emerald-400 font-extrabold text-[13px]">✓</span> Read-only watchlists
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-400 font-extrabold text-[13px]">✓</span> Real-time indicators
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-400 font-extrabold text-[13px]">✓</span> All delivery channels
              </li>
              <li className="flex items-center gap-2 text-slate-600">
                <span className="text-rose-500/50 font-extrabold text-[13px]">✕</span> No confluence rules
              </li>
            </ul>
          </div>
          <div className="mt-8">
            <button
              disabled
              className="w-full rounded-xl bg-white/[0.02] border border-white/[0.04] py-2.5 text-xs font-black text-slate-600 cursor-not-allowed"
            >
              {user?.tier === 'OBSERVER' ? 'Active Plan' : 'Free tier'}
            </button>
          </div>
        </div>

        {/* STRATEGIST ($29) */}
        <div className={`relative flex flex-col justify-between rounded-2xl border p-6 transition duration-300 ${
          user?.tier === 'STRATEGIST' 
            ? 'border-indigo-500/40 bg-indigo-950/5 shadow-[0_0_25px_rgba(99,102,241,0.08)]' 
            : 'border-white/[0.06] bg-slate-900/25 hover:border-white/10'
        }`}>
          {user?.tier === 'STRATEGIST' && (
            <span className="absolute -top-3 left-4 rounded-full bg-indigo-500 px-3 py-0.5 text-[9px] font-black uppercase text-white tracking-wider shadow">
              Active Plan
            </span>
          )}
          <div>
            <h3 className="text-xs font-black uppercase tracking-widest text-indigo-400">Strategist</h3>
            <div className="my-3 flex items-baseline gap-1">
              <span className="text-3xl font-black text-white">$29</span>
              <span className="text-[10px] text-slate-500 font-bold">/ month</span>
            </div>
            <ul className="mt-6 space-y-3.5 text-xs text-slate-400">
              <li className="flex items-center gap-2">
                <span className="text-emerald-400 font-extrabold text-[13px]">✓</span> Unlimited alert rules
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-400 font-extrabold text-[13px]">✓</span> Max 1 rule per asset
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-400 font-extrabold text-[13px]">✓</span> Max 5 conditions / rule
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-400 font-extrabold text-[13px]">✓</span> All active timeframes
              </li>
            </ul>
          </div>
          <div className="mt-8">
            {user?.tier === 'STRATEGIST' ? (
              <button
                onClick={handleManageBilling}
                disabled={loadingTier !== null}
                className="w-full rounded-xl bg-indigo-500/10 border border-indigo-500/25 py-2.5 text-xs font-black text-indigo-300 hover:bg-indigo-500/25 transition"
              >
                {loadingTier === 'MANAGE' ? 'Connecting...' : 'Manage Plan / Downgrade'}
              </button>
            ) : (
              <button
                onClick={() => handleUpgrade('STRATEGIST')}
                disabled={loadingTier !== null}
                className="w-full rounded-xl bg-indigo-600 py-2.5 text-xs font-black text-white shadow-[var(--glow-indigo)] hover:bg-indigo-500 hover:-translate-y-0.5 transition active:translate-y-0"
              >
                {loadingTier === 'STRATEGIST' ? 'Redirecting...' : 'Upgrade Now'}
              </button>
            )}
          </div>
        </div>

        {/* MARKET MAKER ($45) */}
        <div className={`relative flex flex-col justify-between rounded-2xl border p-6 transition duration-300 ${
          user?.tier === 'MARKET_MAKER' 
            ? 'border-violet-500/40 bg-violet-950/5 shadow-[0_0_25px_rgba(139,92,246,0.08)]' 
            : 'border-white/[0.06] bg-slate-900/25 hover:border-white/10'
        }`}>
          {user?.tier === 'MARKET_MAKER' && (
            <span className="absolute -top-3 left-4 rounded-full bg-violet-500 px-3 py-0.5 text-[9px] font-black uppercase text-white tracking-wider shadow">
              Active Plan
            </span>
          )}
          <div>
            <h3 className="text-xs font-black uppercase tracking-widest text-violet-400">Market Maker</h3>
            <div className="my-3 flex items-baseline gap-1">
              <span className="text-3xl font-black text-white">$45</span>
              <span className="text-[10px] text-slate-500 font-bold">/ month</span>
            </div>
            <ul className="mt-6 space-y-3.5 text-xs text-slate-400">
              <li className="flex items-center gap-2 font-bold text-violet-300">
                <span className="text-emerald-400 font-extrabold text-[13px]">✓</span> Unlimited rules per asset
              </li>
              <li className="flex items-center gap-2 font-bold text-violet-300">
                <span className="text-emerald-400 font-extrabold text-[13px]">✓</span> No condition size caps
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-400 font-extrabold text-[13px]">✓</span> All indicators confluenced
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-400 font-extrabold text-[13px]">✓</span> Priority delivery queues
              </li>
            </ul>
          </div>
          <div className="mt-8">
            {user?.tier === 'MARKET_MAKER' ? (
              <button
                onClick={handleManageBilling}
                disabled={loadingTier !== null}
                className="w-full rounded-xl bg-violet-500/10 border border-violet-500/25 py-2.5 text-xs font-black text-violet-300 hover:bg-violet-500/25 transition"
              >
                {loadingTier === 'MANAGE' ? 'Connecting...' : 'Manage Plan / Downgrade'}
              </button>
            ) : (
              <button
                onClick={() => handleUpgrade('MARKET_MAKER')}
                disabled={loadingTier !== null}
                className="w-full rounded-xl bg-violet-600 py-2.5 text-xs font-black text-white shadow-[0_0_15px_rgba(139,92,246,0.3)] hover:bg-violet-500 hover:-translate-y-0.5 transition active:translate-y-0"
              >
                {loadingTier === 'MARKET_MAKER' ? 'Redirecting...' : 'Upgrade Now'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
