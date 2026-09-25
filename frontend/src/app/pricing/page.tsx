// ============================================================================
// SENTIO TRADE — TRANSPARENT PRICING & SUBSCRIPTION PAGE
// Free Observer ($0) vs Pro Strategist ($29/mo) breakdown & feature matrix
// ============================================================================

"use client";

import { useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/layout/Logo";
import { RiskDisclaimer } from "@/components/layout/RiskDisclaimer";

export default function PricingPage() {
  const [billingPeriod, setBillingPeriod] = useState<"monthly" | "annually">("monthly");

  const faqs = [
    {
      q: "Can I use Sentio Trade completely free?",
      a: "Yes! Our Observer tier is 100% free forever with no credit card required. You can track unlimited watchlist assets, test all 18 indicators across all timeframes, configure a live multi-condition confluence rule, and receive real-time WhatsApp & Email alerts.",
    },
    {
      q: "What extra benefits does the Strategist tier provide?",
      a: "Strategist gives you unlimited concurrent active rules, multiple alert rules per asset, unrestricted condition stacking with no caps, dedicated high-priority dispatch queues, and unlimited trade journal entries.",
    },
    {
      q: "Do you need my exchange API keys or wallet keys?",
      a: "Never. Sentio Trade is 100% non-custodial. We read public market tick feeds and send alerts directly to your personal messaging channels. We never execute trades or hold user capital.",
    },
    {
      q: "Can I cancel my subscription anytime?",
      a: "Yes, you can cancel in one click directly from your Dashboard settings. Your plan remains active until the end of your billing cycle with no penalty.",
    },
  ];

  return (
    <div className="min-h-screen bg-[#030712] text-[#cbd5e1] font-sans antialiased selection:bg-indigo-500/30 selection:text-indigo-400">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-slate-800/80 bg-[#030712]/95 px-6 py-4 backdrop-blur">
        <div className="mx-auto max-w-6xl flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <Logo className="h-8 w-8" />
            <div>
              <span className="text-sm font-black text-white">Sentio Trade</span>
              <span className="block text-[9px] font-bold text-indigo-400 tracking-widest uppercase font-mono">Pricing Plans</span>
            </div>
          </Link>
          <div className="flex items-center gap-5 text-xs font-semibold">
            <Link href="/" className="text-slate-400 hover:text-white transition">Home</Link>
            <Link href="/status" className="text-slate-400 hover:text-white transition">Status</Link>
            <Link href="/dashboard" className="rounded-full bg-indigo-600 px-4 py-1.5 text-white hover:bg-indigo-500 transition">Launch Terminal</Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl px-6 py-16 space-y-16">
        {/* Title */}
        <div className="text-center space-y-4 max-w-3xl mx-auto">
          <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-[9px] font-bold uppercase text-indigo-400 tracking-widest font-mono">
            Zero Hidden Fees • Non-Custodial SaaS
          </span>
          <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight leading-tight">
            Institutional-Grade Confluences. <br />
            <span className="bg-gradient-to-r from-indigo-400 via-purple-300 to-pink-400 bg-clip-text text-transparent">
              Transparent, Honest Pricing.
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed max-w-2xl mx-auto">
            Build your multi-indicator crypto setups once and let our cloud engine monitor 24/7. Choose the tier that matches your trading frequency.
          </p>

          {/* Billing Switch */}
          <div className="pt-4 flex items-center justify-center gap-3">
            <div className="inline-flex items-center gap-1 rounded-full border border-slate-800 bg-slate-900/90 p-1">
              <button
                onClick={() => setBillingPeriod("monthly")}
                className={`rounded-full px-5 py-1.5 text-xs font-bold uppercase transition ${
                  billingPeriod === "monthly" ? "bg-indigo-600 text-white shadow" : "text-slate-400 hover:text-white"
                }`}
              >
                Monthly
              </button>
              <button
                onClick={() => setBillingPeriod("annually")}
                className={`rounded-full px-5 py-1.5 text-xs font-bold uppercase transition flex items-center gap-1.5 ${
                  billingPeriod === "annually" ? "bg-indigo-600 text-white shadow" : "text-slate-400 hover:text-white"
                }`}
              >
                <span>Annually</span>
                <span className="rounded-full bg-emerald-500/20 text-emerald-300 text-[9px] px-1.5 py-0.2 font-mono font-extrabold">
                  SAVE 20%
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {/* Card 1: Observer (Free) */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-8 flex flex-col justify-between backdrop-blur">
            <div className="space-y-6">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono">
                  Starter Tier
                </span>
                <h3 className="text-xl font-bold text-white mt-1">Observer</h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Ideal for casual swing traders testing their first multi-condition alert.
                </p>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-black text-white">$0</span>
                <span className="text-xs text-slate-500 font-medium">Free forever (No credit card needed)</span>
              </div>

              <div className="space-y-3 pt-4 border-t border-slate-800/80 text-xs">
                <span className="font-semibold text-white uppercase text-[10px] tracking-wider block text-slate-400">
                  Included Capabilities:
                </span>
                <ul className="space-y-2.5 text-slate-300">
                  <li className="flex items-center gap-2">
                    <span className="text-indigo-400">✓</span> 1 Active Confluence Rule
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-indigo-400">✓</span> All 18 Technical Indicators & Timeframes
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-indigo-400">✓</span> Boolean AND / OR Logical Stacking
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-indigo-400">✓</span> Instant WhatsApp & Email Dispatches
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-indigo-400">✓</span> Trading Journal & Trader&apos;s Diary
                  </li>
                </ul>
              </div>
            </div>

            <Link
              href="/dashboard?action=signup"
              className="mt-8 block w-full rounded-xl border border-slate-700 bg-slate-800/60 py-3 text-center text-xs font-bold uppercase tracking-wider text-white hover:bg-slate-700 transition"
            >
              Get Started Free
            </Link>
          </div>

          {/* Card 2: Strategist (Pro) */}
          <div className="relative rounded-2xl border-2 border-indigo-500 bg-slate-900/90 p-8 flex flex-col justify-between shadow-2xl backdrop-blur">
            <div className="absolute -top-3.5 right-6 rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 px-3 py-1 text-[9px] font-extrabold uppercase tracking-widest text-white shadow-md font-mono">
              MOST POPULAR
            </div>

            <div className="space-y-6">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400 font-mono">
                  Prop & Active Trader
                </span>
                <h3 className="text-xl font-bold text-white mt-1">Strategist</h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  For active crypto scalpers and prop traders who monitor multiple assets simultaneously.
                </p>
              </div>

              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-black text-white">
                  {billingPeriod === "monthly" ? "$29" : "$23"}
                </span>
                <span className="text-xs text-slate-400 font-medium">
                  / month {billingPeriod === "annually" && "(Billed annually)"}
                </span>
              </div>

              <div className="space-y-3 pt-4 border-t border-slate-800/80 text-xs">
                <span className="font-semibold text-white uppercase text-[10px] tracking-wider block text-slate-400">
                  Everything in Free, plus:
                </span>
                <ul className="space-y-2.5 text-slate-200">
                  <li className="flex items-center gap-2">
                    <span className="text-indigo-400 font-bold">✓</span> <strong>Unlimited Active Alert Rules</strong>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-indigo-400 font-bold">✓</span> Multiple Rules per Single Coin
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-indigo-400 font-bold">✓</span> Uncapped Multi-Indicator Stacks
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-indigo-400 font-bold">✓</span> Dedicated Priority Execution Queue
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-indigo-400 font-bold">✓</span> 3x Delivery Retry Resilience
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="text-indigo-400 font-bold">✓</span> Full Journal Analytics & Emotional Tagging
                  </li>
                </ul>
              </div>
            </div>

            <Link
              href="/dashboard?action=signup"
              className="mt-8 block w-full rounded-xl bg-gradient-to-r from-indigo-500 to-indigo-600 py-3 text-center text-xs font-bold uppercase tracking-wider text-white shadow-lg shadow-indigo-500/25 hover:from-indigo-600 hover:to-indigo-700 transition hover:scale-[1.01]"
            >
              Start 14-Day Pro Trial
            </Link>
          </div>
        </div>

        {/* Feature Comparison Table */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6 sm:p-8 space-y-6">
          <h3 className="text-lg font-bold text-white uppercase tracking-wider font-mono">
            Detailed Plan Comparison
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 uppercase font-mono text-[10px]">
                  <th className="pb-3">Feature</th>
                  <th className="pb-3">Observer (Free)</th>
                  <th className="pb-3 text-indigo-400">Strategist ($29/mo)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-300">
                <tr>
                  <td className="py-3 font-semibold text-white">Active Confluence Rules</td>
                  <td className="py-3">1 Rule</td>
                  <td className="py-3 text-indigo-300 font-bold">Unlimited</td>
                </tr>
                <tr>
                  <td className="py-3 font-semibold text-white">Indicator Modules</td>
                  <td className="py-3">All 18 Indicators</td>
                  <td className="py-3 text-indigo-300 font-bold">All 18 Indicators</td>
                </tr>
                <tr>
                  <td className="py-3 font-semibold text-white">Timeframe Matrix</td>
                  <td className="py-3">1m to 1M (10 timeframes)</td>
                  <td className="py-3 text-indigo-300 font-bold">1m to 1M (10 timeframes)</td>
                </tr>
                <tr>
                  <td className="py-3 font-semibold text-white">Delivery Channels</td>
                  <td className="py-3">WhatsApp & Email</td>
                  <td className="py-3 text-indigo-300 font-bold">WhatsApp & Email + Priority</td>
                </tr>
                <tr>
                  <td className="py-3 font-semibold text-white">Alert Delivery Retries</td>
                  <td className="py-3">Standard</td>
                  <td className="py-3 text-indigo-300 font-bold">3x Exponential Backoff</td>
                </tr>
                <tr>
                  <td className="py-3 font-semibold text-white">Trading Journal & Diary</td>
                  <td className="py-3">Up to 10 entries</td>
                  <td className="py-3 text-indigo-300 font-bold">Unlimited + Full Analytics</td>
                </tr>
                <tr>
                  <td className="py-3 font-semibold text-white">Trade Bro AI Preview</td>
                  <td className="py-3">Interactive Teaser</td>
                  <td className="py-3 text-indigo-300 font-bold">VIP Early Access List</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* FAQs */}
        <div className="space-y-6">
          <h3 className="text-xl font-bold text-white text-center uppercase tracking-wider font-mono">
            Frequently Asked Questions
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {faqs.map((faq, idx) => (
              <div key={idx} className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 space-y-2">
                <h4 className="text-xs font-bold text-white">{faq.q}</h4>
                <p className="text-xs text-slate-400 leading-relaxed">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Mandatory Risk Disclaimer */}
        <RiskDisclaimer variant="card" />
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-8 text-[11px] text-slate-500 bg-[#030712] text-center">
        &copy; {new Date().getFullYear()} Sentio Trade. All rights reserved.
      </footer>
    </div>
  );
}
