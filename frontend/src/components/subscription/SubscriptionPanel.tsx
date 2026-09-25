// ============================================================================
// SENTIO TRADE — SUBSCRIPTION BILLING PANEL
// Dedicated screen for plan upgrades, billing portals, tier changes, and cancellations.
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

  async function handleUpgrade(targetTier: 'STRATEGIST') {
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
            u.cancelAtPeriodEnd = false;
            u.subscriptionStatus = 'active';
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

  // Cancel subscription next month (at period end)
  async function handleCancelSubscription() {
    setLoadingTier('CANCEL');
    setBillingError(null);
    setBillingSuccess(null);
    try {
      await api.cancelSubscription();
      // Sync localStorage instantly
      const storedUser = localStorage.getItem("sentio_user");
      if (storedUser) {
        const u = JSON.parse(storedUser);
        u.cancelAtPeriodEnd = true;
        u.subscriptionStatus = 'canceling';
        localStorage.setItem("sentio_user", JSON.stringify(u));
      }
      if (onRefreshUser) onRefreshUser();
      setBillingSuccess("Subscription successfully set to cancel at the end of this billing cycle. You will retain premium access until next month.");
    } catch (err: any) {
      console.error('[Billing] Cancellation failed:', err.message);
      setBillingError(err.message || 'Failed to cancel subscription');
    } finally {
      setLoadingTier(null);
    }
  }

  // Reactivate auto-renew for a pending cancel subscription
  async function handleReactivateSubscription() {
    setLoadingTier('REACTIVATE');
    setBillingError(null);
    setBillingSuccess(null);
    try {
      await api.reactivateSubscription();
      // Sync localStorage instantly
      const storedUser = localStorage.getItem("sentio_user");
      if (storedUser) {
        const u = JSON.parse(storedUser);
        u.cancelAtPeriodEnd = false;
        u.subscriptionStatus = 'active';
        localStorage.setItem("sentio_user", JSON.stringify(u));
      }
      if (onRefreshUser) onRefreshUser();
      setBillingSuccess("Successfully reactivated your subscription! Auto-renew is turned back on.");
    } catch (err: any) {
      console.error('[Billing] Reactivation failed:', err.message);
      setBillingError(err.message || 'Failed to reactivate subscription');
    } finally {
      setLoadingTier(null);
    }
  }

  async function handleChangeTier(targetTier: 'STRATEGIST') {
    setLoadingTier(targetTier);
    setBillingError(null);
    setBillingSuccess(null);
    try {
      await api.changeTier(targetTier);
      // Sync localStorage instantly
      const storedUser = localStorage.getItem("sentio_user");
      if (storedUser) {
        const u = JSON.parse(storedUser);
        u.tier = targetTier;
        u.cancelAtPeriodEnd = false; // Reset cancel flag on plan changes
        u.subscriptionStatus = 'active';
        localStorage.setItem("sentio_user", JSON.stringify(u));
      }
      if (onRefreshUser) onRefreshUser();
      setBillingSuccess(`Successfully switched your subscription tier to ${targetTier}!`);
    } catch (err: any) {
      console.error('[Billing] Plan change failed:', err.message);
      setBillingError(err.message || 'Failed to update subscription tier');
    } finally {
      setLoadingTier(null);
    }
  }

  // Open billing portal details directly in live Stripe
  async function handleManageBillingPortal() {
    setLoadingTier('PORTAL');
    setBillingError(null);
    setBillingSuccess(null);
    try {
      const res = await api.createPortalSession();
      if (res && res.url) {
        if (res.url.includes('mock-portal=success')) {
          setBillingSuccess('Mock Billing Portal: In a production environment, this button redirects you to Stripe\'s secure Customer Billing Portal to manage invoices, update payment methods, or modify subscriptions.');
        } else {
          window.location.href = res.url;
        }
      }
    } catch (err: any) {
      console.error('[Billing] Billing portal failed:', err.message);
      setBillingError(err.message || 'Failed to open customer billing portal');
    } finally {
      setLoadingTier(null);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 fade-in">
      {/* Header Info */}
      <div className="glass-panel flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Subscription & Billing Management</h2>
          <p className="text-sm text-slate-400 mt-1">
            Manage your account pricing tier. Upgrade to unlock multi-timeframe confluence rule engines, expanded conditions count, and priority notification updates.
          </p>
        </div>
        {/* Customer Portal Button (For invoice history and card updates in live mode) */}
        {user?.tier !== 'OBSERVER' && (
          <button
            onClick={handleManageBillingPortal}
            disabled={loadingTier !== null}
            className="whitespace-nowrap rounded-xl bg-white/[0.05] border border-white/[0.07] px-4 py-2 text-xs font-bold text-slate-300 hover:text-white hover:bg-white/[0.1] transition"
          >
            {loadingTier === 'PORTAL' ? 'Connecting...' : 'Open Billing Portal'}
          </button>
        )}
      </div>

      {billingSuccess && (
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4 text-xs font-semibold text-emerald-400 flex items-center justify-between fade-in">
          <span>{billingSuccess}</span>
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
          {billingError}
        </div>
      )}

      {/* Grid of pricing cards */}
      <div className="grid gap-6 md:grid-cols-2 max-w-3xl mx-auto">
        {/* OBSERVER (Free) */}
        <div className={`relative flex flex-col justify-between rounded-2xl border p-6 transition duration-300 ${
          user?.tier === 'OBSERVER' 
            ? 'border-indigo-500/30 bg-indigo-950/5 shadow-[0_0_25px_rgba(99,102,241,0.05)]' 
            : 'border-white/[0.06] bg-slate-900/25'
        }`}>
          {user?.tier === 'OBSERVER' && (
            <span className="absolute -top-3 left-4 rounded-full bg-slate-700 px-3 py-0.5 text-[9px] font-black uppercase text-white tracking-wider shadow">
              Active Plan
            </span>
          )}
          <div>
            <h3 className="text-xs font-black uppercase tracking-widest text-slate-500">Observer (Free)</h3>
            <div className="my-3 flex items-baseline gap-1">
              <span className="text-3xl font-black text-white">$0</span>
              <span className="text-[10px] text-slate-500 font-bold">/ forever</span>
            </div>
            <ul className="mt-6 space-y-3.5 text-xs text-slate-400">
              <li className="flex items-center gap-2">
                <span className="text-emerald-400 font-extrabold text-[13px]">✓</span> Max 1 active rule
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-400 font-extrabold text-[13px]">✓</span> Multiple conditions &amp; timeframes
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-400 font-extrabold text-[13px]">✓</span> Unlimited assets in watchlist
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-400 font-extrabold text-[13px]">✓</span> Access to all 18 indicators
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-400 font-extrabold text-[13px]">✓</span> WhatsApp &amp; Email Alerts
              </li>
            </ul>
          </div>
          <div className="mt-8">
            <button
              disabled
              className="w-full rounded-xl bg-white/[0.02] border border-white/[0.04] py-2.5 text-xs font-black text-slate-600 cursor-not-allowed text-center animate-pulse"
            >
              Active Plan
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
              {user?.cancelAtPeriodEnd ? 'Canceling next month' : 'Active Plan'}
            </span>
          )}
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-black uppercase tracking-widest text-indigo-400">Pro Trader (Strategist)</h3>
              <span className="text-[10px] text-amber-400 font-bold bg-amber-400/10 px-2 py-0.5 rounded border border-amber-400/20">
                20% off annual
              </span>
            </div>
            <p className="mt-1 text-[11px] font-medium text-indigo-300">
              Keep everyday&apos;s FOMO away with only $0.75 a day.
            </p>
            <div className="my-3 flex items-baseline gap-1">
              <span className="text-3xl font-black text-white">$23</span>
              <span className="text-[10px] text-slate-500 font-bold">/ month</span>
              <span className="text-[10px] text-slate-400 ml-2">(or $18.40/mo billed annually)</span>
            </div>
            <ul className="mt-6 space-y-3.5 text-xs text-slate-400">
              <li className="flex items-center gap-2">
                <span className="text-emerald-400 font-extrabold text-[13px]">✓</span> Everything in Free plan
              </li>
              <li className="flex items-center gap-2 font-bold text-indigo-300">
                <span className="text-emerald-400 font-extrabold text-[13px]">✓</span> Unlimited alert rules
              </li>
              <li className="flex items-center gap-2 font-bold text-indigo-300">
                <span className="text-emerald-400 font-extrabold text-[13px]">✓</span> Multiple rules per asset
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-400 font-extrabold text-[13px]">✓</span> No condition size caps
              </li>
              <li className="flex items-center gap-2">
                <span className="text-emerald-400 font-extrabold text-[13px]">✓</span> Dedicated priority execution queue
              </li>
            </ul>
          </div>
          <div className="mt-8 space-y-2">
            {user?.tier === 'STRATEGIST' ? (
              user?.cancelAtPeriodEnd ? (
                <>
                  <button
                    onClick={handleReactivateSubscription}
                    disabled={loadingTier !== null}
                    className="w-full rounded-xl bg-emerald-600 py-2.5 text-xs font-black text-white hover:bg-emerald-500 transition shadow-[0_0_15px_rgba(16,185,129,0.3)]"
                  >
                    {loadingTier === 'REACTIVATE' ? 'Reactivating...' : 'Reactivate Auto-Renew'}
                  </button>
                  <p className="text-[10px] text-amber-500 font-semibold text-center mt-1">
                    Cancels on next renewal date
                  </p>
                </>
              ) : (
                <>
                  <button
                    onClick={handleCancelSubscription}
                    disabled={loadingTier !== null}
                    className="w-full rounded-xl bg-rose-600/10 border border-rose-500/25 py-2.5 text-xs font-black text-rose-400 hover:bg-rose-600 hover:text-white transition"
                  >
                    {loadingTier === 'CANCEL' ? 'Canceling...' : 'Cancel Subscription'}
                  </button>
                  <p className="text-[10px] text-slate-500 font-semibold text-center mt-1">
                    Renews at $29/mo
                  </p>
                </>
              )
            ) : (
              <button
                onClick={() => handleUpgrade('STRATEGIST')}
                disabled={loadingTier !== null}
                className="w-full rounded-xl bg-indigo-600 py-2.5 text-xs font-black text-white shadow-[var(--glow-indigo)] hover:bg-indigo-500 hover:-translate-y-0.5 transition"
              >
                {loadingTier === 'STRATEGIST' ? 'Redirecting...' : 'Upgrade Now'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
