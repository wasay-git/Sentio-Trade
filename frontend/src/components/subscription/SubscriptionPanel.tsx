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

  // Upgrade or initiate Checkout session for Observer (Free) users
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

  // Upgrade or Downgrade active premium tiers
  async function handleChangeTier(targetTier: 'STRATEGIST' | 'MARKET_MAKER') {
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
          await api.mockUpgrade('OBSERVER');
          // Sync localStorage instantly
          const storedUser = localStorage.getItem("sentio_user");
          if (storedUser) {
            const u = JSON.parse(storedUser);
            u.tier = 'OBSERVER';
            u.cancelAtPeriodEnd = false;
            u.subscriptionStatus = 'inactive';
            localStorage.setItem("sentio_user", JSON.stringify(u));
          }
          if (onRefreshUser) onRefreshUser();
          setBillingSuccess('Subscription reset back to Observer (Free) tier.');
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
            {loadingTier === 'PORTAL' ? 'Connecting...' : '💳 Open Billing Portal'}
          </button>
        )}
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
            ? 'border-indigo-500/30 bg-indigo-950/5 shadow-[0_0_25px_rgba(99,102,241,0.05)]' 
            : 'border-white/[0.06] bg-slate-900/25'
        }`}>
          {user?.tier === 'OBSERVER' && (
            <span className="absolute -top-3 left-4 rounded-full bg-slate-700 px-3 py-0.5 text-[9px] font-black uppercase text-white tracking-wider shadow">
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
              className="w-full rounded-xl bg-white/[0.02] border border-white/[0.04] py-2.5 text-xs font-black text-slate-600 cursor-not-allowed text-center"
            >
              {user?.tier === 'OBSERVER' ? 'Active Plan' : 'Free Tier'}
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
                    ⚠️ Cancels on next renewal date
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
            ) : user?.tier === 'MARKET_MAKER' ? (
              user?.cancelAtPeriodEnd ? (
                <button
                  disabled
                  className="w-full rounded-xl bg-white/[0.02] border border-white/[0.04] py-2.5 text-xs font-bold text-slate-600 cursor-not-allowed text-center"
                >
                  Downgrade Locked
                </button>
              ) : (
                <button
                  onClick={() => handleChangeTier('STRATEGIST')}
                  disabled={loadingTier !== null}
                  className="w-full rounded-xl bg-white/[0.04] border border-white/[0.08] py-2.5 text-xs font-black text-indigo-300 hover:bg-white/[0.08] hover:text-white transition"
                >
                  {loadingTier === 'STRATEGIST' ? 'Downgrading...' : 'Downgrade to Strategist'}
                </button>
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

        {/* MARKET MAKER ($45) */}
        <div className={`relative flex flex-col justify-between rounded-2xl border p-6 transition duration-300 ${
          user?.tier === 'MARKET_MAKER' 
            ? 'border-violet-500/40 bg-violet-950/5 shadow-[0_0_25px_rgba(139,92,246,0.08)]' 
            : 'border-white/[0.06] bg-slate-900/25 hover:border-white/10'
        }`}>
          {user?.tier === 'MARKET_MAKER' && (
            <span className="absolute -top-3 left-4 rounded-full bg-violet-500 px-3 py-0.5 text-[9px] font-black uppercase text-white tracking-wider shadow">
              {user?.cancelAtPeriodEnd ? 'Canceling next month' : 'Active Plan'}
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
          <div className="mt-8 space-y-2">
            {user?.tier === 'MARKET_MAKER' ? (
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
                    ⚠️ Cancels on next renewal date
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
                    Renews at $45/mo
                  </p>
                </>
              )
            ) : user?.tier === 'STRATEGIST' ? (
              user?.cancelAtPeriodEnd ? (
                <button
                  disabled
                  className="w-full rounded-xl bg-white/[0.02] border border-white/[0.04] py-2.5 text-xs font-bold text-slate-600 cursor-not-allowed text-center"
                >
                  Upgrade Locked
                </button>
              ) : (
                <button
                  onClick={() => handleChangeTier('MARKET_MAKER')}
                  disabled={loadingTier !== null}
                  className="w-full rounded-xl bg-gradient-to-r from-violet-500 to-indigo-500 py-2.5 text-xs font-black text-white shadow-[0_0_15px_rgba(139,92,246,0.3)] hover:-translate-y-0.5 transition"
                >
                  {loadingTier === 'MARKET_MAKER' ? 'Upgrading...' : 'Upgrade to Market Maker'}
                </button>
              )
            ) : (
              <button
                onClick={() => handleUpgrade('MARKET_MAKER')}
                disabled={loadingTier !== null}
                className="w-full rounded-xl bg-violet-600 py-2.5 text-xs font-black text-white shadow-[0_0_15px_rgba(139,92,246,0.3)] hover:bg-violet-500 hover:-translate-y-0.5 transition"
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
