// ============================================================================
// SENTIO TRADE — QUANTUM SAAS LANDING PAGE
// ============================================================================

"use client";

import { useState } from "react";
import Link from "next/link";

// Mock types for simulator state
interface MockAlert {
  timestamp: string;
  symbol: string;
  ruleName: string;
  conditions: string;
  result: "TRIGGERED" | "NO_TRIGGER";
  price: string;
}

export default function LandingPage() {
  // Simulator Sandbox State
  const [volEnabled, setVolEnabled] = useState(true);
  const [volVal, setVolVal] = useState("2.5");
  const [rsiEnabled, setRsiEnabled] = useState(true);
  const [rsiOperator, setRsiOperator] = useState("<=");
  const [rsiVal, setRsiVal] = useState("30");
  const [emaEnabled, setEmaEnabled] = useState(false);
  
  const [operator, setOperator] = useState<"AND" | "OR">("AND");
  const [simLogs, setSimLogs] = useState<MockAlert[]>([
    {
      timestamp: "10:14:05",
      symbol: "BTCUSDT",
      ruleName: "Support Bounce Rule",
      conditions: "RSI(14) <= 30.0 AND Volume Surge >= 2.5x",
      result: "TRIGGERED",
      price: "$63,815.00"
    }
  ]);
  const [isSimulating, setIsSimulating] = useState(false);

  // Pricing State
  const [billingPeriod, setBillingPeriod] = useState<"monthly" | "annually">("monthly");

  // FAQ Accordion State
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  // Run mock simulator event
  const triggerSimulation = () => {
    setIsSimulating(true);
    setTimeout(() => {
      // Logic checks
      const mockRsi = 28.5;
      const mockVol = 3.1;
      const mockEmaDiff = -0.5; // EMA 20 < EMA 50

      const volMatched = volEnabled && mockVol >= parseFloat(volVal);
      const rsiMatched = rsiEnabled && (rsiOperator === "<=" ? mockRsi <= parseFloat(rsiVal) : mockRsi >= parseFloat(rsiVal));
      const emaMatched = emaEnabled && mockEmaDiff > 0; // false

      let triggered = false;
      const activeConditions: string[] = [];
      if (volEnabled) activeConditions.push(`Volume Surge (${mockVol.toFixed(1)}x >= ${volVal}x)`);
      if (rsiEnabled) activeConditions.push(`RSI (${mockRsi.toFixed(1)} ${rsiOperator} ${rsiVal})`);
      if (emaEnabled) activeConditions.push(`EMA Trend (Bullish Cross)`);

      if (operator === "AND") {
        const enabledCount = (volEnabled ? 1 : 0) + (rsiEnabled ? 1 : 0) + (emaEnabled ? 1 : 0);
        const matchCount = (volMatched ? 1 : 0) + (rsiMatched ? 1 : 0) + (emaMatched ? 1 : 0);
        triggered = enabledCount > 0 && matchCount === enabledCount;
      } else {
        triggered = volMatched || rsiMatched || emaMatched;
      }

      const now = new Date();
      const timeStr = now.toTimeString().split(" ")[0];

      setSimLogs((prev) => [
        {
          timestamp: timeStr,
          symbol: "BTCUSDT",
          ruleName: triggered ? "Confluence Setup Detected" : "Incomplete Confluence",
          conditions: activeConditions.join(` ${operator} `) || "No conditions enabled",
          result: triggered ? "TRIGGERED" : "NO_TRIGGER",
          price: "$63,820.00"
        },
        ...prev.slice(0, 4)
      ]);
      setIsSimulating(false);
    }, 800);
  };

  const faqs = [
    {
      q: "Do I need to host a local Postgres database to use Sentio Trade?",
      a: "No. You can start monitoring markets instantly as a guest. All configurations are saved directly to your browser's local storage. Creating a profile allows you to sync rules persistently with remote cloud services like Neon DB or Supabase."
    },
    {
      q: "Where is the streaming market data sourced from?",
      a: "The engine opens a direct web-socket stream connection to Binance Spot market streams. Candles and tick changes are parsed sub-millisecond to evaluate your triggers with zero broker delay."
    },
    {
      q: "How does the confluence logic execution work?",
      a: "Traditional alerts only notify you on single-criteria hits (like 'Price hits $60k'). Sentio Trade evaluates logical operators (AND/OR) across multiple layers simultaneously, ensuring you are only notified when price zone, volume surge, and oscillators align."
    },
    {
      q: "Can I configure custom notification webhooks?",
      a: "Yes. Once rules are configured, Sentio Trade routes payloads to your Discord Webhooks, Telegram bot chat IDs, Twilio-linked WhatsApp channels, or SMTP email accounts instantly."
    }
  ];

  return (
    <div className="min-h-screen bg-[#030712] text-slate-100 font-sans antialiased overflow-x-hidden selection:bg-cyan-500/30 selection:text-cyan-200">
      
      {/* Carbon grid overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f29370a_1px,transparent_1px),linear-gradient(to_bottom,#1f29370a_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />
      
      {/* Background gradients */}
      <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-gradient-to-br from-indigo-500/10 to-transparent rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-[40%] right-1/4 w-[500px] h-[500px] bg-gradient-to-bl from-cyan-500/10 to-transparent rounded-full blur-3xl pointer-events-none" />

      {/* SaaS Navigation Header */}
      <header className="sticky top-0 z-[100] w-full border-b border-white/[0.04] bg-[#030712]/75 backdrop-blur-md px-6 py-4">
        <div className="mx-auto max-w-7xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 font-extrabold text-white text-base shadow-[0_0_15px_rgba(99,102,241,0.4)]">
              ST
            </div>
            <div>
              <h1 className="text-md font-bold tracking-tight text-white leading-none">Sentio Trade</h1>
              <span className="text-[9px] font-bold text-cyan-400 tracking-widest uppercase">QUANTUM CORE</span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-xs font-bold text-slate-400">
            <a href="#features" className="hover:text-white transition">Features</a>
            <a href="#simulator" className="hover:text-white transition">Live Sandbox</a>
            <a href="#pricing" className="hover:text-white transition">Pricing</a>
            <a href="#faq" className="hover:text-white transition">FAQs</a>
          </nav>

          <div className="flex items-center gap-4">
            <Link 
              href="/dashboard?action=login"
              className="text-xs font-bold text-slate-400 hover:text-white transition"
            >
              Sign In
            </Link>
            <Link 
              href="/dashboard"
              className="rounded-lg bg-gradient-to-r from-indigo-500 to-cyan-500 px-4 py-2 text-xs font-extrabold text-white transition hover:-translate-y-0.5 hover:shadow-[0_0_20px_rgba(6,182,212,0.4)]"
            >
              Launch Terminal
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative mx-auto max-w-7xl px-6 pt-16 pb-20 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/20 bg-indigo-500/10 px-3.5 py-1 text-[10px] font-extrabold text-indigo-300 tracking-wider uppercase mb-6 shadow-[0_0_15px_rgba(99,102,241,0.15)]">
          <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-pulse" />
          Quant Signal Processor v2.1 Released
        </div>

        <h2 className="mx-auto max-w-4xl text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[1.1] mb-6">
          Sub-Second Market Confluence <br />
          <span className="bg-gradient-to-r from-indigo-400 via-cyan-400 to-emerald-400 bg-clip-text text-transparent">
            Routed Directly to Your Channels
          </span>
        </h2>

        <p className="mx-auto max-w-2xl text-sm sm:text-base text-slate-400 leading-relaxed mb-8">
          Configure cross-indicator logic triggers (RSI, EMAs, Volume, Bollinger Bands) running directly against real-time websockets. Skip visual charting and receive immediate signals on Telegram, Discord, and WhatsApp.
        </p>

        <div className="flex flex-wrap justify-center gap-4 mb-16">
          <Link 
            href="/dashboard"
            className="rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-6 py-3 text-sm font-extrabold text-white transition hover:-translate-y-0.5 hover:shadow-[0_0_25px_rgba(99,102,241,0.5)]"
          >
            Open Trading Terminal (Free Guest)
          </Link>
          <Link 
            href="/dashboard?action=signup"
            className="rounded-xl border border-white/[0.08] bg-white/[0.02] px-6 py-3 text-sm font-extrabold text-slate-300 transition hover:bg-white/[0.05] hover:text-white"
          >
            Connect Neon / Postgres DB
          </Link>
        </div>

        {/* Live Simulator Widget Panel */}
        <div id="simulator" className="mx-auto max-w-4xl scroll-mt-24">
          <div className="glass-panel border-indigo-500/20 text-left overflow-hidden shadow-2xl relative">
            
            {/* Terminal Header */}
            <div className="flex items-center justify-between border-b border-white/[0.07] bg-white/[0.02] px-5 py-3">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                <span className="text-[10px] font-bold font-mono text-slate-500 ml-2">CONFLUENCE_SIMULATOR_V2</span>
              </div>
              <div className="rounded bg-cyan-500/10 border border-cyan-400/20 px-2 py-0.5 text-[9px] font-bold text-cyan-400 animate-pulse">
                SIMULATOR LIVE
              </div>
            </div>

            {/* Sandbox Split Panel */}
            <div className="grid grid-cols-1 md:grid-cols-5 divide-y md:divide-y-0 md:divide-x divide-white/[0.07]">
              
              {/* Controls Column */}
              <div className="md:col-span-2 p-5 space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Configure Rules</h4>
                
                {/* Volume Surge Check */}
                <div className="rounded-lg border border-white/[0.04] bg-white/[0.01] p-3 space-y-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={volEnabled} 
                      onChange={(e) => setVolEnabled(e.target.checked)} 
                      className="accent-cyan-400"
                    />
                    <span className="text-xs font-bold text-slate-200">Volume Surge</span>
                  </label>
                  {volEnabled && (
                    <div className="flex items-center justify-between gap-3 pl-5">
                      <input 
                        type="range" 
                        min="1.0" 
                        max="5.0" 
                        step="0.5" 
                        value={volVal} 
                        onChange={(e) => setVolVal(e.target.value)} 
                        className="w-full accent-cyan-400 h-1 bg-white/10 rounded-lg cursor-pointer"
                      />
                      <span className="font-mono text-xs font-bold text-cyan-400">{volVal}x</span>
                    </div>
                  )}
                </div>

                {/* RSI Check */}
                <div className="rounded-lg border border-white/[0.04] bg-white/[0.01] p-3 space-y-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={rsiEnabled} 
                      onChange={(e) => setRsiEnabled(e.target.checked)} 
                      className="accent-cyan-400"
                    />
                    <span className="text-xs font-bold text-slate-200">RSI (14)</span>
                  </label>
                  {rsiEnabled && (
                    <div className="flex gap-2 pl-5">
                      <select 
                        value={rsiOperator} 
                        onChange={(e) => setRsiOperator(e.target.value)}
                        className="rounded border border-white/[0.07] bg-[#030712] px-1.5 py-0.5 text-[10px] text-white font-bold"
                      >
                        <option value="<=">&lt;= Less/Equal</option>
                        <option value=">=">&gt;= Greater/Equal</option>
                      </select>
                      <input 
                        type="number" 
                        value={rsiVal} 
                        onChange={(e) => setRsiVal(e.target.value)}
                        className="w-12 rounded border border-white/[0.07] bg-[#030712] px-1.5 py-0.5 text-xs text-white font-mono font-bold text-center"
                      />
                    </div>
                  )}
                </div>

                {/* EMA Trend Check */}
                <div className="rounded-lg border border-white/[0.04] bg-white/[0.01] p-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={emaEnabled} 
                      onChange={(e) => setEmaEnabled(e.target.checked)} 
                      className="accent-cyan-400"
                    />
                    <span className="text-xs font-bold text-slate-200">EMA 20 &gt; 50 Trend</span>
                  </label>
                </div>

                {/* Confluence logic switch */}
                <div className="pt-2 flex items-center justify-between border-t border-white/[0.05]">
                  <span className="text-[10px] font-bold text-slate-500 uppercase">Operator Logic</span>
                  <div className="flex bg-white/[0.04] rounded-lg p-0.5 border border-white/[0.08]">
                    <button 
                      onClick={() => setOperator("AND")}
                      className={`rounded px-2.5 py-1 text-[10px] font-bold transition ${operator === "AND" ? "bg-indigo-500 text-white" : "text-slate-400"}`}
                    >
                      AND
                    </button>
                    <button 
                      onClick={() => setOperator("OR")}
                      className={`rounded px-2.5 py-1 text-[10px] font-bold transition ${operator === "OR" ? "bg-indigo-500 text-white" : "text-slate-400"}`}
                    >
                      OR
                    </button>
                  </div>
                </div>

                {/* Simulation Fire Button */}
                <button
                  onClick={triggerSimulation}
                  disabled={isSimulating}
                  className="w-full rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 py-3 text-xs font-extrabold text-white transition hover:-translate-y-0.5 shadow-[var(--glow-indigo)] hover:brightness-110 disabled:opacity-50"
                >
                  {isSimulating ? "Streaming Socket..." : "Simulate Socket Price Tick"}
                </button>
              </div>

              {/* Terminal Logs Output Column */}
              <div className="md:col-span-3 p-5 bg-black/20 flex flex-col justify-between">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">Live Log Stream Output</h4>
                  <div className="space-y-2.5 font-mono text-[10px]">
                    {simLogs.map((log, i) => (
                      <div key={i} className={`rounded border p-2.5 fade-in transition ${
                        log.result === "TRIGGERED" 
                          ? "border-emerald-500/20 bg-emerald-500/[0.02]" 
                          : "border-slate-800 bg-slate-900/30"
                      }`}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-slate-500">{log.timestamp}</span>
                          <span className={`font-extrabold px-1.5 rounded text-[8px] tracking-wider ${
                            log.result === "TRIGGERED" 
                              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" 
                              : "bg-slate-800 text-slate-400 border border-slate-700"
                          }`}>
                            {log.result}
                          </span>
                        </div>
                        <div className="text-slate-300">
                          <strong className="text-slate-400">{log.symbol}</strong> ({log.price}) &mdash; {log.ruleName}
                        </div>
                        <div className="text-[9px] text-slate-500 mt-1 truncate">
                          {log.conditions}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-white/[0.05] text-[10px] text-slate-500 flex justify-between">
                  <span>Binance Feed: active</span>
                  <span>Avg response: 18ms</span>
                </div>
              </div>

            </div>
          </div>
        </div>
      </section>

      {/* Features Grid Section */}
      <section id="features" className="py-20 bg-white/[0.01] border-y border-white/[0.03] scroll-mt-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white mb-4">
              Advanced Tools Built for Traders
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              Ditch slow trading charts. Let our confluence evaluation engine parse raw market ticks and alert you the second parameters are hit.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Feature 1 */}
            <div className="glass-panel p-6 border-white/[0.04] bg-white/[0.01] hover:border-cyan-500/35 transition duration-300">
              <div className="text-2xl mb-4 text-cyan-400">⚡</div>
              <h4 className="text-sm font-bold text-white mb-2">Confluence Logic</h4>
              <p className="text-[11px] leading-relaxed text-slate-400">
                Evaluate multiple parameters simultaneously using AND/OR rules. Only trigger when all technical stars align.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="glass-panel p-6 border-white/[0.04] bg-white/[0.01] hover:border-cyan-500/35 transition duration-300">
              <div className="text-2xl mb-4 text-indigo-400">📡</div>
              <h4 className="text-sm font-bold text-white mb-2">Direct Websockets</h4>
              <p className="text-[11px] leading-relaxed text-slate-400">
                Connected directly to Binance spot websockets for sub-millisecond price and volume evaluation.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="glass-panel p-6 border-white/[0.04] bg-white/[0.01] hover:border-cyan-500/35 transition duration-300">
              <div className="text-2xl mb-4 text-emerald-400">💬</div>
              <h4 className="text-sm font-bold text-white mb-2">Multi-Channel Alerts</h4>
              <p className="text-[11px] leading-relaxed text-slate-400">
                Instantly routes matching alerts to Telegram, WhatsApp, Email, or Discord webhook servers.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="glass-panel p-6 border-white/[0.04] bg-white/[0.01] hover:border-cyan-500/35 transition duration-300">
              <div className="text-2xl mb-4 text-amber-400">📂</div>
              <h4 className="text-sm font-bold text-white mb-2">Persisted Accuracy Logs</h4>
              <p className="text-[11px] leading-relaxed text-slate-400">
                View previous triggers and vote on accuracy. Track exactly which rules saved loss or made money.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 scroll-mt-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h3 className="text-2xl sm:text-3xl font-extrabold text-white mb-4">
              Transparent, Value-Focused Pricing
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 mb-6">
              Start monitoring guest markets for free, or upgrade to unlock custom webhook channels and low timeframes.
            </p>

            {/* Toggle Billing */}
            <div className="inline-flex items-center gap-3 bg-white/[0.03] border border-white/[0.08] rounded-xl p-1">
              <button 
                onClick={() => setBillingPeriod("monthly")}
                className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${billingPeriod === "monthly" ? "bg-indigo-500 text-white" : "text-slate-400"}`}
              >
                Monthly
              </button>
              <button 
                onClick={() => setBillingPeriod("annually")}
                className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${billingPeriod === "annually" ? "bg-indigo-500 text-white" : "text-slate-400"}`}
              >
                Annually (Save 20%)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {/* Starter Plan */}
            <div className="glass-panel p-6 border-white/[0.04] bg-white/[0.01] flex flex-col justify-between">
              <div>
                <h4 className="text-xs font-bold tracking-wider text-slate-400 uppercase mb-1">Starter</h4>
                <div className="text-2xl font-black text-white mb-4">$0</div>
                <p className="text-[11px] text-slate-500 mb-6 leading-relaxed">Perfect for getting started and testing basic setups.</p>
                <ul className="text-xs space-y-3 text-slate-300">
                  <li className="flex items-center gap-2">✓ 1 Active Alert Rule</li>
                  <li className="flex items-center gap-2">✓ 3 Watched Symbols</li>
                  <li className="flex items-center gap-2">✓ Standard 15m Timeframe</li>
                  <li className="flex items-center gap-2">✓ In-App Alert Logs</li>
                </ul>
              </div>
              <Link 
                href="/dashboard"
                className="mt-8 block text-center rounded-lg border border-white/[0.08] py-2.5 text-xs font-bold text-slate-300 hover:bg-white/[0.04] transition"
              >
                Start Guest Terminal
              </Link>
            </div>

            {/* Pro Plan */}
            <div className="glass-panel p-6 border-indigo-500/40 bg-indigo-500/[0.02] flex flex-col justify-between relative shadow-xl">
              <div className="absolute -top-3.5 right-4 rounded-full bg-gradient-to-r from-indigo-500 to-cyan-500 px-3 py-1 text-[9px] font-extrabold uppercase text-white shadow-md">
                POPULAR
              </div>
              <div>
                <h4 className="text-xs font-bold tracking-wider text-indigo-300 uppercase mb-1">Pro Trader</h4>
                <div className="text-2xl font-black text-white mb-4">
                  {billingPeriod === "monthly" ? "$29" : "$23"}{" "}
                  <span className="text-xs font-normal text-slate-500">/ mo</span>
                </div>
                <p className="text-[11px] text-slate-500 mb-6 leading-relaxed">For professional traders seeking instant cross-channel execution.</p>
                <ul className="text-xs space-y-3 text-slate-300">
                  <li className="flex items-center gap-2">✓ Unlimited Alert Rules</li>
                  <li className="flex items-center gap-2">✓ Up to 15 Watched Assets</li>
                  <li className="flex items-center gap-2">✓ Granular 5m/1m Timeframes</li>
                  <li className="flex items-center gap-2">✓ Telegram, Discord & Slack Routing</li>
                  <li className="flex items-center gap-2">✓ Remote Neon DB syncing</li>
                </ul>
              </div>
              <Link 
                href="/dashboard?action=signup"
                className="mt-8 block text-center rounded-lg bg-indigo-500 py-2.5 text-xs font-bold text-white hover:bg-indigo-600 hover:shadow-[0_0_15px_rgba(99,102,241,0.4)] transition"
              >
                Get Started
              </Link>
            </div>

            {/* Institutional Plan */}
            <div className="glass-panel p-6 border-white/[0.04] bg-white/[0.01] flex flex-col justify-between">
              <div>
                <h4 className="text-xs font-bold tracking-wider text-slate-400 uppercase mb-1">Institutional</h4>
                <div className="text-2xl font-black text-white mb-4">
                  {billingPeriod === "monthly" ? "$149" : "$119"}{" "}
                  <span className="text-xs font-normal text-slate-500">/ mo</span>
                </div>
                <p className="text-[11px] text-slate-500 mb-6 leading-relaxed">For quant teams requiring raw WebSocket connections.</p>
                <ul className="text-xs space-y-3 text-slate-300">
                  <li className="flex items-center gap-2">✓ Unlimited Watched Symbols</li>
                  <li className="flex items-center gap-2">✓ Dedicated WebSocket Pipeline</li>
                  <li className="flex items-center gap-2">✓ Raw Tick Ingestion</li>
                  <li className="flex items-center gap-2">✓ Custom SMS & Twilio Gateway</li>
                  <li className="flex items-center gap-2">✓ Priority SLA Support</li>
                </ul>
              </div>
              <Link 
                href="/dashboard?action=signup"
                className="mt-8 block text-center rounded-lg border border-white/[0.08] py-2.5 text-xs font-bold text-slate-300 hover:bg-white/[0.04] transition"
              >
                Contact Enterprise
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Accordion Section */}
      <section id="faq" className="py-20 bg-white/[0.01] border-y border-white/[0.03] scroll-mt-24">
        <div className="mx-auto max-w-4xl px-6">
          <h3 className="text-2xl sm:text-3xl font-extrabold text-white text-center mb-10">
            Frequently Asked Questions
          </h3>

          <div className="space-y-4">
            {faqs.map((faq, i) => {
              const isOpen = activeFaq === i;
              return (
                <div key={i} className="glass-panel border-white/[0.05] bg-white/[0.01] p-4 overflow-hidden transition-all duration-300">
                  <button 
                    onClick={() => setActiveFaq(isOpen ? null : i)}
                    className="w-full flex items-center justify-between text-left focus:outline-none"
                  >
                    <span className="text-sm font-bold text-slate-200">{faq.q}</span>
                    <span className="text-indigo-400 font-extrabold text-lg ml-2">{isOpen ? "−" : "+"}</span>
                  </button>
                  {isOpen && (
                    <p className="mt-3 text-xs leading-relaxed text-slate-400 border-t border-white/[0.04] pt-3 fade-in">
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
      <footer className="border-t border-white/[0.04] py-8 text-center text-xs text-slate-600 bg-[#030712]">
        <div className="mx-auto max-w-7xl px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-slate-400">ST</span>
            <span>&copy; {new Date().getFullYear()} Sentio Trade. All rights reserved.</span>
          </div>
          <div className="flex gap-4">
            <a href="#" className="hover:text-slate-400 transition">Terms</a>
            <a href="#" className="hover:text-slate-400 transition">Privacy</a>
            <a href="#" className="hover:text-slate-400 transition">Status</a>
          </div>
        </div>
      </footer>

    </div>
  );
}
