// ============================================================================
// SENTIO TRADE — QUANTUM SAAS LANDING PAGE (MIDNIGHT BLUE & INDIGO THEME)
// ============================================================================

"use client";

import { useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/layout/Logo";

export default function LandingPage() {
  // Pricing State
  const [billingPeriod, setBillingPeriod] = useState<"monthly" | "annually">("monthly");

  // FAQ Accordion State
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  const faqs = [
    {
      q: "How does this differ from setting a price alarm on TradingView?",
      a: "TradingView price alerts only track a single price point or indicator line. Sentio Trade is a multi-indicator confluence engine. It checks multiple conditions simultaneously (e.g. Price inside zone AND RSI oversold AND EMA trend bullish) across different timeframes before sending an alert, filtering out 90% of false alarms."
    },
    {
      q: "Can I connect my exchange keys to execute trades?",
      a: "No. Sentio Trade is specifically designed as a non-custodial, high-flexibility alert system. We never ask for your API private keys or fund access, keeping your trading capital 100% secure from external hacks."
    },
    {
      q: "Where is the streaming market data sourced from?",
      a: "The engine maintains a direct web-socket stream connection to Binance Spot market endpoints. Tick updates are parsed sub-millisecond to evaluate your rules without delay."
    },
    {
      q: "How does the confluence logic execution work?",
      a: "Traditional tools only trigger alerts on a single indicator. Sentio Trade evaluates logical operators (AND/OR) across multiple parameters simultaneously, notifying you only when your specific criteria match."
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
              <h1 className="text-md font-serif font-black text-white leading-none">Sentio Trade</h1>
              <span className="text-[9px] font-bold text-indigo-400 tracking-widest uppercase font-mono">QUANTUM CORE</span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-[11px] font-bold uppercase tracking-wider text-slate-300">
            <a href="#problems" className="hover:text-white transition">The Pain Points</a>
            <a href="#limitations" className="hover:text-white transition">Beyond Limits</a>
            <a href="#pricing" className="hover:text-white transition">Pricing</a>
          </nav>

          <div className="flex items-center gap-4">
            <Link 
              href="/dashboard?action=login"
              className="text-[11px] font-bold text-slate-300 hover:text-white uppercase tracking-wider transition"
            >
              Sign In
            </Link>
            <Link 
              href="/dashboard"
              className="rounded-full bg-indigo-600 px-5 py-2 text-[11px] font-extrabold text-white uppercase tracking-wider hover:bg-indigo-500 transition shadow-sm"
            >
              Launch Terminal
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative mx-auto max-w-7xl px-6 pt-24 pb-20 text-center border-b border-slate-800/80">
        <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-[9px] font-bold uppercase text-indigo-400 tracking-widest font-mono">
          Free Yourself from Screen Slavery
        </span>
        <h2 className="mx-auto max-w-4xl text-4xl sm:text-5xl lg:text-6xl font-serif font-normal tracking-tight text-white leading-[1.2] mb-6 mt-6">
          Stop Chasing the Green. <br />
          <span className="text-indigo-400 italic">
            Stop Fearing the Dump.
          </span>
        </h2>

        <p className="mx-auto max-w-2xl text-xs sm:text-sm text-slate-300 leading-relaxed mb-10 font-sans">
          Sentio Trade is an automated <strong>confluence alert engine</strong> designed to monitor cryptocurrency spot feeds 24/7. 
          It tracks price zones, volume spikes, and technical indicators, alerting you instantly when your target configurations are met.
          <span className="block mt-5 rounded-xl border border-indigo-500/20 bg-indigo-950/10 p-4 text-slate-400 text-[11px] leading-normal italic text-left max-w-xl mx-auto">
            Note: Sentio Trade does NOT provide buy/sell signals, market calls, or financial advice. To get the most from this platform, users must have technical analysis skills. You perform your own analysis, establish the confluence rules, and the engine acts as your tireless cloud observer, alerting you when your specific setup is met.
          </span>
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-20">
          <Link 
            href="/dashboard"
            className="w-full sm:w-auto rounded-full bg-indigo-600 px-8 py-3.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-indigo-500 transition hover:scale-[1.01]"
          >
            Launch Trading Terminal
          </Link>
          <Link 
            href="/breakthrough"
            className="w-full sm:w-auto rounded-full border border-slate-800 bg-slate-900/40 px-8 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-300 hover:bg-slate-900/60 hover:text-white transition"
          >
            Technical Indicators Breakthrough
          </Link>
        </div>
      </section>

      {/* Why Your Trading Setups Need Sentio Trade */}
      <section className="py-20 border-b border-slate-800/80 bg-indigo-950/5">
        <div className="mx-auto max-w-4xl px-6 text-center space-y-6">
          <span className="text-[9px] font-bold text-indigo-400 tracking-widest uppercase font-mono">
            Automated Strategy Execution
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-normal text-white uppercase tracking-wider">
            Why Your Trading Setups Need Sentio Trade
          </h2>
          <p className="text-xs sm:text-sm leading-relaxed text-slate-300 max-w-2xl mx-auto">
            The precise setups and confluence criteria you feel suitable for your strategy can take hours, days, or even weeks to actually occur in live market sessions. Sticking to a screen waiting for these triggers to form is exhausting and breeds psychological errors.
            <br /><br />
            Sentio Trade acts as your automated proxy. Instead of constant screen monitoring, you perform your analysis and set the rule. Our highly flexible engine then observes the market for you. Because of our rules structure, you can work with a combination of multiple indicators across multiple timeframes simultaneously—letting you walk away until the setup strikes.
          </p>
        </div>
      </section>

      {/* Section 1: The Pain Points */}
      <section id="problems" className="py-20 border-b border-slate-800/80 bg-slate-950/40 scroll-mt-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            
            {/* Left Column: Bold Statement */}
            <div className="lg:col-span-5 space-y-5">
              <span className="text-[9px] font-bold text-indigo-400 tracking-widest uppercase font-mono">Real-world Trading Cost</span>
              <h3 className="text-3xl sm:text-4xl font-serif font-normal text-white uppercase tracking-wider leading-tight">
                Trading Shouldn&apos;t Cost Your Life
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed max-w-md">
                Most traders bleed capital not due to a lack of indicators, but because of human psychology, constant screen slavery, and physical exhaustion. Sentio Trade is designed as a direct solution.
              </p>
              <div className="rounded-xl border border-slate-800 bg-indigo-950/15 p-4 text-[11px] leading-relaxed text-slate-300 italic">
                &ldquo;Sticking to screens waiting for structural trend setups breeds emotional mistakes. The cloud does not feel FOMO.&rdquo;
              </div>
            </div>

            {/* Right Column: Stacked Rows (Alternative to 3-column boxes) */}
            <div className="lg:col-span-7 space-y-6">
              
              {/* Problem 1 */}
              <div className="flex gap-4 border-b border-slate-800 pb-6">
                <div className="text-indigo-400 font-mono text-sm font-bold tracking-widest pt-0.5">01/</div>
                <div className="space-y-1.5">
                  <h4 className="text-sm font-bold uppercase text-white font-sans tracking-wide">Eliminate FOMO & Impulsive Entries</h4>
                  <p className="text-[11px] leading-relaxed text-slate-300 font-sans">
                    FOMO drives retail traders to buy near the top of structural pumps. Sentio Trade forces you to pre-define rules. Instead of impulsive clicking, the confluence engine checks live parameters in the background before triggering, keeping your execution cold, logical, and rational.
                  </p>
                </div>
              </div>

              {/* Problem 2 */}
              <div className="flex gap-4 border-b border-slate-800 pb-6">
                <div className="text-indigo-400 font-mono text-sm font-bold tracking-widest pt-0.5">02/</div>
                <div className="space-y-1.5">
                  <h4 className="text-sm font-bold uppercase text-white font-sans tracking-wide">Break Free from Screen Slavery</h4>
                  <p className="text-[11px] leading-relaxed text-slate-300 font-sans">
                    Sticking to monitor displays waiting for trend shifts creates massive mental fatigue. Sentio Trade is not designed to consume your attention. It runs completely in the cloud, monitoring ticks, and dispatching instant alerts to Telegram or WhatsApp only when active criteria hit.
                  </p>
                </div>
              </div>

              {/* Problem 3 */}
              <div className="flex gap-4">
                <div className="text-indigo-400 font-mono text-sm font-bold tracking-widest pt-0.5">03/</div>
                <div className="space-y-1.5">
                  <h4 className="text-sm font-bold uppercase text-white font-sans tracking-wide">Prevent Lagging Entries & Dumps</h4>
                  <p className="text-[11px] leading-relaxed text-slate-300 font-sans">
                    Missing a crucial structural bounce or getting trapped in a sudden bearish dump eats years of savings. Sentio Trade monitors multiple timeframes simultaneously, warning you the second a macro crossover occurs or a Bollinger breakout develops.
                  </p>
                </div>
              </div>

            </div>

          </div>
        </div>
      </section>

      {/* Section 2: Beyond Limit Orders and Stop Losses */}
      <section id="limitations" className="py-20 border-b border-slate-800/80 bg-[#030712]/90 scroll-mt-20">
        <div className="mx-auto max-w-5xl px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            <div className="lg:col-span-5 space-y-6">
              <span className="text-[9px] font-bold text-indigo-400 tracking-widest uppercase font-mono">The Execution Trap</span>
              <h3 className="font-serif text-2xl sm:text-3xl font-normal text-white uppercase tracking-wider leading-tight">
                Why Limit Orders and Stop Losses Fail You
              </h3>
              <p className="text-xs leading-relaxed text-slate-300">
                Traditional order books assume price is the only variable that matters. In modern volatile spot markets, rigid limits expose your capital to unnecessary risk.
              </p>
            </div>

            <div className="lg:col-span-7 space-y-4">
              {/* Point 1 */}
              <div className="border border-slate-800 bg-slate-900/50 p-5 rounded-xl">
                <h4 className="text-xs font-bold uppercase text-indigo-400 mb-2 font-mono">Price alone is a trap</h4>
                <p className="text-[11px] leading-relaxed text-slate-300">
                  If your asset reaches your take-profit target at $210, a limit order automatically sells. But what if volume is surging, 
                  RSI is building strong momentum, and the asset is rallying to $230? You miss a massive wave. Sentio Trade alerts you of the condition at $208, 
                  allowing you to assess local indicators and lock in maximum profits.
                </p>
              </div>

              {/* Point 2 */}
              <div className="border border-slate-800 bg-slate-900/50 p-5 rounded-xl">
                <h4 className="text-xs font-bold uppercase text-indigo-400 mb-2 font-mono">Stop losses should be structural, not arbitrary</h4>
                <p className="text-[11px] leading-relaxed text-slate-300">
                  Placing an arbitrary line trigger stop loss leaves you vulnerable to brief local wick liquidations. Stop-outs should only occur 
                  when structure breaks. Sentio Trade evaluates rules like <em>Price outside lower Bollinger Band AND RSI bearish crossover</em>, 
                  saving you from getting fake-out stopped on simple variance.
                </p>
              </div>

              {/* Point 3 */}
              <div className="border border-slate-800 bg-slate-900/50 p-5 rounded-xl">
                <h4 className="text-xs font-bold uppercase text-indigo-400 mb-2 font-mono">Dynamic sentiment shifts</h4>
                <p className="text-[11px] leading-relaxed text-slate-300">
                  Markets are alive; what was a logical exit target 2 days ago might be a trap today. Sentio Trade allows you to build highly flexible rules, 
                  adapting to dynamic crossovers and volume anomalies as they happen.
                </p>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 border-b border-slate-800/80 scroll-mt-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h3 className="text-2xl sm:text-3xl font-serif font-normal text-white uppercase tracking-wider mb-4">
              Subscription Tiers
            </h3>
            <p className="text-xs text-slate-300 mb-6 uppercase tracking-wider font-mono">
              Establish rules and begin alerts processing. Select billing interval:
            </p>

            {/* Toggle Billing */}
            <div className="inline-flex items-center gap-2 bg-slate-900/90 border border-slate-800 p-1 rounded-full">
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

          {/* Restructured Pricing Layout: 2 Main Plans side-by-side */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-3xl mx-auto mb-8">
            {/* Starter Plan */}
            <div className="border border-slate-800 bg-slate-900/90 p-6 flex flex-col justify-between rounded-xl">
              <div>
                <h4 className="text-[10px] font-bold tracking-wider text-slate-300 uppercase mb-1 font-sans">Starter Plan</h4>
                <div className="text-2xl font-bold text-white mb-4">$0</div>
                <p className="text-[11px] text-slate-300 mb-6 leading-relaxed uppercase">Basic tier for standard trading parameters.</p>
                <ul className="text-xs space-y-3 text-slate-300 font-sans">
                  <li>- 1 Active Alert Rule</li>
                  <li>- 3 Watched Symbols</li>
                  <li>- 15m Timeframe Period</li>
                  <li>- Standard In-App Logs</li>
                </ul>
              </div>
              <Link 
                href="/dashboard?action=signup"
                className="mt-8 block text-center rounded-lg border border-slate-800 py-2.5 text-xs font-bold text-white hover:bg-white/[0.04] transition uppercase tracking-wider font-sans"
              >
                Get Started
              </Link>
            </div>

            {/* Pro Plan */}
            <div className="border-2 border-indigo-500 bg-slate-900/90 p-6 flex flex-col justify-between relative rounded-xl shadow-lg">
              <div className="absolute -top-3.5 right-4 rounded bg-indigo-600 border border-indigo-500 px-3 py-1 text-[8px] font-bold uppercase text-white font-mono">
                RECOMMENDED
              </div>
              <div>
                <h4 className="text-[10px] font-bold tracking-wider text-indigo-400 uppercase mb-1 font-sans">Pro Trader</h4>
                <div className="text-2xl font-bold text-white mb-4">
                  {billingPeriod === "monthly" ? "$29" : "$23"}{" "}
                  <span className="text-xs font-normal text-slate-500">/ mo</span>
                </div>
                <p className="text-[11px] text-slate-300 mb-6 leading-relaxed uppercase">Advanced settings and multi-channel routing.</p>
                <ul className="text-xs space-y-3 text-slate-300 font-sans">
                  <li>- Unlimited Alert Rules</li>
                  <li>- 15 Watched Assets</li>
                  <li>- 5m/1m Timeframe Period</li>
                  <li>- Telegram, Discord & Email Gateways</li>
                  <li>- Custom Webhook Integrations</li>
                </ul>
              </div>
              <Link 
                href="/dashboard?action=signup"
                className="mt-8 block text-center bg-indigo-600 py-2.5 text-xs font-bold text-white hover:bg-indigo-500 transition rounded-lg uppercase tracking-wider font-sans"
              >
                Get Started
              </Link>
            </div>
          </div>

          {/* Institutional Plan: Full-width Banner below (Breaks the 3-column template) */}
          <div className="max-w-3xl mx-auto border border-slate-800 bg-slate-900/60 p-6 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center sm:text-left">
              <span className="text-[8px] font-bold uppercase text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded tracking-widest font-mono">Market Maker Tier</span>
              <h4 className="text-md font-bold text-white uppercase tracking-wider">Institutional Custom Platform</h4>
              <p className="text-[11px] leading-relaxed text-slate-300 max-w-md">
                Unlimited symbols, high frequency dedicated websocket pipeline, custom SMS alerts, and raw tick data ingestion interfaces.
              </p>
            </div>
            <div className="flex flex-col items-center sm:items-end justify-center min-w-[150px]">
              <div className="text-xl font-bold text-white mb-2">
                {billingPeriod === "monthly" ? "$149" : "$119"}
                <span className="text-xs font-normal text-slate-500"> / mo</span>
              </div>
              <Link 
                href="/dashboard?action=signup"
                className="rounded bg-white/[0.04] border border-slate-800 hover:bg-white/[0.08] hover:border-white/20 px-6 py-2.5 text-xs font-bold uppercase text-white tracking-wider transition whitespace-nowrap"
              >
                Inquire Access
              </Link>
            </div>
          </div>

        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-20 scroll-mt-20">
        <div className="mx-auto max-w-4xl px-6">
          <h3 className="text-2xl sm:text-3xl font-serif font-normal text-white text-center uppercase tracking-wider mb-10">
            Frequently Asked Questions
          </h3>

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
                    <p className="mt-3 text-[11px] leading-relaxed text-slate-300 border-t border-slate-800 pt-3 font-sans">
                      {faq.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-8 text-[10px] text-slate-500 bg-[#030712]">
        <div className="mx-auto max-w-7xl px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Logo className="h-6 w-6" />
            <span>&copy; {new Date().getFullYear()} Sentio Trade. All rights reserved.</span>
          </div>
          <div className="flex items-center gap-6">
            <button 
              onClick={() => {
                alert("Terms of Service\n\nWelcome to Sentio Trade. By using our cloud-based alert triggers, you agree to our terms. Sentio Trade does not execute financial transactions and is not an investment advisor. You are solely responsible for configuring rules and evaluating your risks.");
              }}
              className="hover:text-white transition cursor-pointer bg-transparent border-none outline-none"
            >
              Terms of Service
            </button>
            <button 
              onClick={() => {
                alert("Privacy Policy\n\nWe care about your privacy. Sentio Trade processes user credentials, watchlists, rules configurations, and notification preferences (chat IDs, webhook URLs, and email addresses). We never sell your data or request custodial access to exchange APIs.");
              }}
              className="hover:text-white transition cursor-pointer bg-transparent border-none outline-none"
            >
              Privacy Policy
            </button>
          </div>
        </div>
      </footer>

    </div>
  );
}
