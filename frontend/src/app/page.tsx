// ============================================================================
// SENTIO TRADE — QUANTUM SAAS LANDING PAGE (MIDNIGHT BLUE & INDIGO THEME)
// Product-led, non-custodial confluence workstation presentation
// ============================================================================

"use client";

import { useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/layout/Logo";
import { RiskDisclaimer } from "@/components/layout/RiskDisclaimer";
import { SupportModal } from "@/components/layout/SupportModal";

export default function LandingPage() {
  // Pricing State
  const [billingPeriod, setBillingPeriod] = useState<"monthly" | "annually">("monthly");

  // Support Modal State
  const [isSupportOpen, setIsSupportOpen] = useState(false);

  // FAQ Accordion State
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  const faqs = [
    {
      q: "How does Sentio differ from setting alerts on TradingView?",
      a: "TradingView price alerts only trigger on a single isolated price level or line. Sentio Trade is a multi-timeframe Boolean confluence engine. It checks multiple conditions simultaneously (e.g. 4H Trend Bullish AND 15m RSI <= 30 AND Volume >= 2.0x average) before dispatching an alert, filtering out over 80% of false breakouts."
    },
    {
      q: "Do I need to connect my exchange API trading keys?",
      a: "No. Sentio Trade is 100% non-custodial. We never request API private keys, withdrawal permissions, or custody of your funds. Your capital remains safe on your own broker or exchange."
    },
    {
      q: "Where does the live streaming market data come from?",
      a: "The engine maintains dedicated sub-millisecond WebSocket stream connections directly to Binance Spot and Perpetual Futures endpoints. Indicators, volume metrics, and candle closes are computed server-side in real time."
    },
    {
      q: "How fast are WhatsApp and Email notifications delivered?",
      a: "Alerts dispatch within sub-seconds of candle confirmation via Meta Cloud API for WhatsApp and dedicated transactional relays for Email, complete with the exact causal trigger conditions that matched."
    },
    {
      q: "How does the trading journal measure execution quality?",
      a: "Unlike generic spreadsheets that only track profit and loss, Sentio audits execution math (R-multiples, defined stop loss, risk:reward) and flags psychological habits (FOMO, revenge trading, entering late, moving stops wider) to reveal your true mathematical expectancy."
    },
    {
      q: "Can I combine conditions from different timeframes in one rule?",
      a: "Yes. You can require higher-timeframe structural alignment (e.g. 4H 200 EMA support) while timing execution triggers on lower timeframes (e.g. 15m oversold bounce and volume surge) within a single unified rule."
    }
  ];

  return (
    <div className="min-h-screen bg-[#030712] text-[#cbd5e1] font-sans antialiased overflow-x-hidden selection:bg-indigo-500/30 selection:text-indigo-400">
      
      {/* Smooth premium ambient gradient background */}
      <div className="absolute inset-0 bg-gradient-to-b from-indigo-950/20 via-transparent to-transparent pointer-events-none" />

      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-slate-800/80 bg-[#030712]/95 px-6 py-4 backdrop-blur">
        <div className="mx-auto max-w-7xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Logo className="h-9 w-9" />
            <div>
              <h1 className="text-md font-black text-white leading-none">Sentio Trade</h1>
              <span className="text-[9px] font-bold text-indigo-400 tracking-widest uppercase font-mono">Confluence Engine</span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-[11px] font-bold uppercase tracking-wider text-slate-300">
            <a href="#problems" className="hover:text-white transition">Pain Points</a>
            <a href="#pricing" className="hover:text-white transition">Pricing</a>
            <Link href="/review" className="hover:text-white transition">Reviews</Link>
            <Link href="/breakthrough" className="hover:text-white transition">18 Indicators</Link>
            <button
              onClick={() => setIsSupportOpen(true)}
              className="text-slate-400 hover:text-white transition uppercase font-semibold"
            >
              Support
            </button>
          </nav>

          {/* Single Get Started Button */}
          <div className="flex items-center gap-4">
            <Link 
              href="/signup"
              className="rounded-full bg-indigo-600 px-5 py-2 text-[11px] font-extrabold text-white uppercase tracking-wider hover:bg-indigo-500 transition shadow-sm"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Non-Custodial Transparency Banner */}
      <RiskDisclaimer variant="banner" />

      {/* Hero Section */}
      <section className="relative mx-auto max-w-7xl px-6 pt-20 pb-20 text-center border-b border-slate-800/80">
        <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-[9px] font-bold uppercase text-indigo-400 tracking-widest font-mono">
          Free Yourself from Screen Slavery • Sub-Second WhatsApp &amp; Email Alerts
        </span>
        <h2 className="mx-auto max-w-4xl text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.15] mb-6 mt-6">
          Trade your setup, not your emotions.
        </h2>

        <p className="mx-auto max-w-2xl text-xs sm:text-sm text-slate-300 leading-relaxed mb-10 font-sans">
          Sentio monitors your multi-timeframe trading rules in real time and alerts you when your confluence aligns. Set custom <strong>Boolean rules</strong> combining Price Zones, RSI Oversold/Overbought, EMA Crossovers, and Volume Surges. Stop staring at charts and waiting in anxious vigilance.
          <span className="block mt-5 rounded-xl border border-indigo-500/20 bg-indigo-950/20 p-4 text-slate-300 text-[11px] leading-normal italic text-left max-w-xl mx-auto">
            <strong>Non-Custodial Guarantee:</strong> Sentio Trade does not execute trades, manage funds, or provide financial advice. You define the logical rules, and our cloud engine acts as your tireless market observer.
          </span>
        </p>

        {/* Single Primary Get Started Button */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-16">
          <Link 
            href="/signup"
            className="w-full sm:w-auto rounded-full bg-indigo-600 px-8 py-3.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-indigo-500 transition hover:scale-[1.01] shadow-lg shadow-indigo-600/25 font-mono"
          >
            Get Started
          </Link>
        </div>

        {/* Metric Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-4xl mx-auto text-left">
          <div className="border border-slate-800 bg-slate-900/90 p-4 rounded-xl">
            <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest block font-sans">Binance WebSocket</span>
            <span className="text-xl font-black text-white font-mono mt-1 block">Sub-Second</span>
            <span className="text-[10px] text-emerald-400 font-bold mt-1 block font-mono">Real-time Ticks</span>
          </div>

          <div className="border border-slate-800 bg-slate-900/90 p-4 rounded-xl">
            <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest block font-sans">Confluence Engine</span>
            <span className="text-xl font-black text-white font-mono mt-1 block">Multi-TF</span>
            <span className="text-[10px] text-indigo-400 font-bold mt-1 block font-mono">Boolean Logic</span>
          </div>

          <div className="border border-slate-800 bg-slate-900/90 p-4 rounded-xl">
            <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest block font-sans">Delivery Speed</span>
            <span className="text-xl font-black text-white font-mono mt-1 block">&lt; 1,000ms</span>
            <span className="text-[10px] text-purple-400 font-bold mt-1 block font-mono">WhatsApp + Email</span>
          </div>

          <div className="border border-slate-800 bg-slate-900/90 p-4 rounded-xl">
            <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest block font-sans">Trading Journal</span>
            <span className="text-xl font-black text-white font-mono mt-1 block">3-Pane Review</span>
            <span className="text-[10px] text-amber-400 font-bold mt-1 block font-mono">Process &amp; Math</span>
          </div>
        </div>
      </section>

      {/* Pain Points / Problem Section */}
      <section id="problems" className="py-20 border-b border-slate-800/80 bg-slate-950/40">
        <div className="mx-auto max-w-7xl px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-400 font-mono">
              The Reality of Discretionary Trading
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white mt-2">
              Why Watching Charts All Day Destroys Your Edge
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 mt-2">
              The most expensive trading mistakes aren&apos;t analytical—they&apos;re psychological.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="border border-slate-800 bg-slate-900/90 p-6 rounded-2xl">
              <span className="text-indigo-400 font-bold font-mono text-sm">01</span>
              <h4 className="text-base font-bold text-white mt-2">Screen Fatigue &amp; Boredom Trades</h4>
              <p className="mt-3 text-xs text-slate-300 leading-relaxed font-sans">
                Staring at candlesticks for hours induces dopamine exhaustion. When true setups don&apos;t form, traders invent low-probability entries just to feel active in the market.
              </p>
            </div>

            <div className="border border-slate-800 bg-slate-900/90 p-6 rounded-2xl">
              <span className="text-indigo-400 font-bold font-mono text-sm">02</span>
              <h4 className="text-base font-bold text-white mt-2">Single-Indicator False Breakouts</h4>
              <p className="mt-3 text-xs text-slate-300 leading-relaxed font-sans">
                Traditional price alerts trigger on a single wick without verifying volume, momentum, or higher-timeframe trend. You end up buying the top or shorting into support.
              </p>
            </div>

            <div className="border border-slate-800 bg-slate-900/90 p-6 rounded-2xl">
              <span className="text-indigo-400 font-bold font-mono text-sm">03</span>
              <h4 className="text-base font-bold text-white mt-2">Unmeasured Emotional Drift</h4>
              <p className="mt-3 text-xs text-slate-300 leading-relaxed font-sans">
                Without structured trade journaling that records psychological state and rule adherence, you repeat the same mistakes: moving stops wider, hesitating, or cutting winners early.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 border-b border-slate-800/80">
        <div className="mx-auto max-w-7xl px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-400 font-mono">
              Plans &amp; Allocation
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white mt-2">
              Simple, Transparent Pricing
            </h3>
            
            {/* The FOMO Line Above Pricing */}
            <p className="text-sm font-semibold text-amber-300 mt-3 font-mono">
              Keep everyday&apos;s FOMO away with only $0.75 a day
            </p>

            <p className="text-xs text-slate-400 mt-2">
              Test your setups with the free Observer tier, or unlock full background monitoring with Strategist.
            </p>

            {/* Toggle Billing */}
            <div className="mt-6 inline-flex items-center gap-2 bg-slate-900/90 border border-slate-800 p-1 rounded-full">
              <button 
                onClick={() => setBillingPeriod("monthly")}
                className={`rounded-full px-5 py-1.5 text-xs font-bold uppercase transition ${billingPeriod === "monthly" ? "bg-indigo-600 text-white" : "text-slate-300"}`}
              >
                Monthly
              </button>
              <button 
                onClick={() => setBillingPeriod("annually")}
                className={`rounded-full px-5 py-1.5 text-xs font-bold uppercase transition ${billingPeriod === "annually" ? "bg-indigo-600 text-white" : "text-slate-300"}`}
              >
                Annually (-20%)
              </button>
            </div>
          </div>

          {/* Pricing Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-3xl mx-auto mb-8">
            {/* Free Tier: Observer */}
            <div className="border border-slate-800 bg-slate-900/90 p-6 flex flex-col justify-between rounded-xl">
              <div>
                <h4 className="text-[10px] font-bold tracking-wider text-slate-300 uppercase mb-1 font-sans">Free Tier (Observer)</h4>
                <div className="text-3xl font-bold text-white mb-2">$0</div>
                <p className="text-[11px] text-slate-400 mb-6 leading-relaxed">Basic tier for standard trading parameters.</p>
                <ul className="text-xs space-y-3 text-slate-300 font-sans">
                  <li className="flex items-center gap-2"><span className="text-emerald-400 font-bold">✓</span> Max 1 Active Confluence Rule</li>
                  <li className="flex items-center gap-2"><span className="text-emerald-400 font-bold">✓</span> Multiple Conditions &amp; Timeframes</li>
                  <li className="flex items-center gap-2"><span className="text-emerald-400 font-bold">✓</span> Unlimited Assets in Watchlist</li>
                  <li className="flex items-center gap-2"><span className="text-emerald-400 font-bold">✓</span> Access to All 18 Technical Indicators</li>
                  <li className="flex items-center gap-2"><span className="text-emerald-400 font-bold">✓</span> In-App Workstation Notifications</li>
                </ul>
              </div>
              <Link 
                href="/signup"
                className="mt-8 block text-center rounded-lg border border-slate-800 py-2.5 text-xs font-bold text-white hover:bg-white/[0.04] transition uppercase tracking-wider font-sans"
              >
                Get Started
              </Link>
            </div>

            {/* Pro Plan: Strategist */}
            <div className="border-2 border-indigo-500 bg-slate-900/90 p-6 flex flex-col justify-between relative rounded-xl shadow-lg">
              <div className="absolute -top-3.5 right-4 rounded bg-indigo-600 border border-indigo-500 px-3 py-1 text-[8px] font-bold uppercase text-white font-mono">
                RECOMMENDED
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <h4 className="text-[10px] font-bold tracking-wider text-indigo-400 uppercase font-sans">Pro Trader (Strategist)</h4>
                  {billingPeriod === "annually" && (
                    <span className="text-[9px] font-bold text-emerald-400 font-mono bg-emerald-400/10 px-2 py-0.5 rounded">
                      SAVE 20%
                    </span>
                  )}
                </div>
                <div className="text-3xl font-bold text-white mb-1">
                  {billingPeriod === "monthly" ? "$23" : "$18.40"}{" "}
                  <span className="text-xs font-normal text-slate-400 font-mono">/ mo</span>
                </div>
                <p className="text-[11px] text-slate-400 mb-6 leading-relaxed">
                  {billingPeriod === "annually" ? "Billed annually at $220.80/year." : "Billed monthly. Cancel anytime."}
                </p>
                <ul className="text-xs space-y-3 text-slate-300 font-sans">
                  <li className="flex items-center gap-2"><span className="text-emerald-400 font-bold">✓</span> Everything in Free plan</li>
                  <li className="flex items-center gap-2 font-bold text-indigo-300"><span className="text-emerald-400 font-bold">✓</span> Unlimited Active Alert Rules</li>
                  <li className="flex items-center gap-2 font-bold text-indigo-300"><span className="text-emerald-400 font-bold">✓</span> Multiple Rules per Asset</li>
                  <li className="flex items-center gap-2"><span className="text-emerald-400 font-bold">✓</span> Sub-Second WhatsApp &amp; Email Delivery</li>
                  <li className="flex items-center gap-2"><span className="text-emerald-400 font-bold">✓</span> Full 3-Pane Trading Journal &amp; Mistake Audit</li>
                  <li className="flex items-center gap-2"><span className="text-emerald-400 font-bold">✓</span> Dedicated Priority Execution Queue</li>
                </ul>
              </div>
              <Link 
                href="/signup"
                className="mt-8 block text-center bg-indigo-600 py-2.5 text-xs font-bold text-white hover:bg-indigo-500 transition rounded-lg uppercase tracking-wider font-sans shadow-md"
              >
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-20 scroll-mt-20 border-b border-slate-800/80">
        <div className="mx-auto max-w-4xl px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-400 font-mono">
              Knowledge Base
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white mt-2">
              Frequently Asked Questions
            </h3>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, i) => {
              const isOpen = activeFaq === i;
              return (
                <div key={i} className="border border-slate-800 bg-slate-900/90 p-4 transition-all duration-300 rounded-xl">
                  <button 
                    onClick={() => setActiveFaq(isOpen ? null : i)}
                    className="w-full flex items-center justify-between text-left focus:outline-none"
                  >
                    <span className="text-xs font-bold uppercase text-slate-200 tracking-wider font-sans">{faq.q}</span>
                    <span className="text-indigo-400 font-extrabold text-sm ml-2 font-mono">{isOpen ? "[-]" : "[+]"}</span>
                  </button>
                  {isOpen && (
                    <p className="mt-3 text-xs leading-relaxed text-slate-300 border-t border-slate-800 pt-3 font-sans">
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Community Review Callout Banner */}
      <section className="py-14 bg-slate-950/60 border-b border-slate-800/80 text-center">
        <div className="mx-auto max-w-3xl px-6 space-y-3">
          <span className="text-[10px] font-mono text-indigo-400 uppercase tracking-widest font-bold">
            Verified Trader Feedback
          </span>
          <h4 className="text-xl font-bold text-white">
            Real Reviews from Active Traders
          </h4>
          <p className="text-xs text-slate-400 max-w-lg mx-auto">
            Read authentic experiences from registered traders utilizing Sentio Trade for multi-timeframe confluence and emotionless execution.
          </p>
          <div className="pt-2">
            <Link
              href="/review"
              className="inline-block rounded-xl border border-indigo-400/30 bg-indigo-500/10 px-5 py-2 text-xs font-bold text-indigo-300 hover:bg-indigo-500/20 transition font-mono"
            >
              Read Community Reviews
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-10 text-[11px] text-slate-500 bg-[#030712]">
        <div className="mx-auto max-w-7xl px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <Logo className="h-6 w-6" />
            <span>&copy; {new Date().getFullYear()} Sentio Trade. All rights reserved.</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6">
            <Link href="/review" className="hover:text-white transition">
              Trader Reviews
            </Link>
            <Link href="/breakthrough" className="hover:text-white transition">
              18 Indicators
            </Link>
            <Link href="/terms" className="hover:text-white transition">
              Terms of Service
            </Link>
            <Link href="/privacy" className="hover:text-white transition">
              Privacy Policy
            </Link>
            <button
              onClick={() => setIsSupportOpen(true)}
              className="text-indigo-400 hover:text-indigo-300 font-semibold transition"
            >
              Support Channel
            </button>
          </div>
        </div>

        <div className="mx-auto max-w-5xl px-6 mt-6 pt-6 border-t border-slate-800/60 text-center">
          <RiskDisclaimer variant="compact" />
        </div>
      </footer>

      {/* Support Channel Modal */}
      <SupportModal
        isOpen={isSupportOpen}
        onClose={() => setIsSupportOpen(false)}
      />
    </div>
  );
}
