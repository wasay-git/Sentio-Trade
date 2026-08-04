// ============================================================================
// SENTIO TRADE — QUANTUM SAAS LANDING PAGE (FLAT TERMINAL DESIGN)
// ============================================================================

"use client";

import { useState } from "react";
import Link from "next/link";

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
      const mockRsi = 28.5;
      const mockVol = 3.1;
      const mockEmaDiff = -0.5;

      const volMatched = volEnabled && mockVol >= parseFloat(volVal);
      const rsiMatched = rsiEnabled && (rsiOperator === "<=" ? mockRsi <= parseFloat(rsiVal) : mockRsi >= parseFloat(rsiVal));
      const emaMatched = emaEnabled && mockEmaDiff > 0;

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
      q: "Is there any software to install to run Sentio Trade?",
      a: "No, Sentio Trade runs entirely in your browser. All real-time streams are processed in the cloud, and rules are evaluated instantly against live market feeds. You simply sign in to start tracking."
    },
    {
      q: "Where is the streaming market data sourced from?",
      a: "The engine maintains a direct web-socket stream connection to Binance Spot market endpoints. Tick updates are parsed sub-millisecond to evaluate your rules without delay."
    },
    {
      q: "How does the confluence logic execution work?",
      a: "Traditional tools only trigger alerts on a single indicator. Sentio Trade evaluates logical operators (AND/OR) across multiple parameters simultaneously, notifying you only when your specific criteria match."
    },
    {
      q: "Can I route alerts to custom servers?",
      a: "Yes. Once rules are configured, Sentio Trade routes payloads to your Discord Webhooks, Telegram bot channels, Twilio-linked WhatsApp setups, or SMTP email accounts."
    }
  ];

  return (
    <div className="min-h-screen bg-[#080b11] text-[#94a3b8] font-mono antialiased overflow-x-hidden selection:bg-cyan-500/20 selection:text-cyan-400">
      
      {/* High-density grid lines (Terminal style) */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b0c_1px,transparent_1px),linear-gradient(to_bottom,#1e293b0c_1px,transparent_1px)] bg-[size:16px_16px] pointer-events-none" />

      {/* Terminal Header */}
      <header className="sticky top-0 z-50 w-full border-b border-[#1e293b] bg-[#080b11]/95 px-6 py-4">
        <div className="mx-auto max-w-7xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center border border-indigo-500 bg-indigo-500/10 font-bold text-white text-sm">
              ST
            </div>
            <div>
              <h1 className="text-sm font-extrabold text-white leading-none uppercase">Sentio Trade</h1>
              <span className="text-[8px] font-bold text-cyan-400 tracking-wider uppercase">Terminal Core</span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <a href="#features" className="hover:text-slate-300 transition">01. Features</a>
            <a href="#simulator" className="hover:text-slate-300 transition">02. Sandbox</a>
            <a href="#pricing" className="hover:text-slate-300 transition">03. Pricing</a>
            <a href="#faq" className="hover:text-slate-300 transition">04. FAQs</a>
          </nav>

          <div className="flex items-center gap-4">
            <Link 
              href="/dashboard?action=login"
              className="text-[11px] font-bold text-slate-500 hover:text-slate-300 uppercase tracking-wider transition"
            >
              Sign In
            </Link>
            <Link 
              href="/dashboard"
              className="border border-[#1e293b] bg-indigo-600 px-4 py-2 text-[11px] font-bold text-white uppercase tracking-wider hover:bg-indigo-700 transition"
            >
              Launch Terminal
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative mx-auto max-w-7xl px-6 pt-20 pb-16 text-center border-b border-[#1e293b]">
        <div className="inline-flex items-center gap-2 border border-[#1e293b] bg-white/[0.02] px-3.5 py-1 text-[9px] font-bold text-slate-400 tracking-wider uppercase mb-8">
          System Status: Active
        </div>

        <h2 className="mx-auto max-w-4xl text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white uppercase leading-[1.2] mb-6">
          Real-Time Technical Confluence <br />
          <span className="text-cyan-400">
            Automated Alert Processing
          </span>
        </h2>

        <p className="mx-auto max-w-2xl text-xs sm:text-sm text-slate-400 leading-relaxed mb-10">
          Configure logical execution rules across indicators (RSI, Moving Averages, Volume Surge) directly against streaming websocket data. Eliminate charting, and route matches instantly to Telegram, Discord, or WhatsApp.
        </p>

        <div className="flex justify-center mb-20">
          <Link 
            href="/dashboard"
            className="border border-indigo-500 bg-indigo-600/10 text-indigo-400 px-8 py-4 text-xs font-bold uppercase tracking-wider hover:bg-indigo-600 hover:text-white transition"
          >
            Launch Trading Terminal
          </Link>
        </div>

        {/* Live Simulator Widget Panel */}
        <div id="simulator" className="mx-auto max-w-4xl scroll-mt-24">
          <div className="border border-[#1e293b] bg-[#0b0f19] text-left relative">
            
            {/* Terminal Header */}
            <div className="flex items-center justify-between border-b border-[#1e293b] bg-white/[0.01] px-5 py-3">
              <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">System Rule Simulator</span>
              <div className="border border-cyan-500/30 bg-cyan-500/5 px-2 py-0.5 text-[8px] font-bold text-cyan-400 tracking-wider uppercase">
                Sim Active
              </div>
            </div>

            {/* Sandbox Split Panel */}
            <div className="grid grid-cols-1 md:grid-cols-5 divide-y md:divide-y-0 md:divide-x divide-[#1e293b]">
              
              {/* Controls Column */}
              <div className="md:col-span-2 p-5 space-y-4">
                <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">Rule Parameters</h4>
                
                {/* Volume Surge Check */}
                <div className="border border-[#1e293b] bg-white/[0.01] p-3 space-y-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={volEnabled} 
                      onChange={(e) => setVolEnabled(e.target.checked)} 
                      className="accent-cyan-400 cursor-pointer"
                    />
                    <span className="text-[11px] font-bold text-slate-300 uppercase">Volume Surge</span>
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
                        className="w-full accent-cyan-400 h-1 bg-slate-800 rounded-lg cursor-pointer"
                      />
                      <span className="font-mono text-[10px] font-bold text-cyan-400">{volVal}x</span>
                    </div>
                  )}
                </div>

                {/* RSI Check */}
                <div className="border border-[#1e293b] bg-white/[0.01] p-3 space-y-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={rsiEnabled} 
                      onChange={(e) => setRsiEnabled(e.target.checked)} 
                      className="accent-cyan-400 cursor-pointer"
                    />
                    <span className="text-[11px] font-bold text-slate-300 uppercase">RSI (14)</span>
                  </label>
                  {rsiEnabled && (
                    <div className="flex gap-2 pl-5">
                      <select 
                        value={rsiOperator} 
                        onChange={(e) => setRsiOperator(e.target.value)}
                        className="border border-[#1e293b] bg-[#080b11] px-1.5 py-0.5 text-[10px] text-white font-bold"
                      >
                        <option value="&lt;=">&lt;= Less/Equal</option>
                        <option value="&gt;=">&gt;= Greater/Equal</option>
                      </select>
                      <input 
                        type="number" 
                        value={rsiVal} 
                        onChange={(e) => setRsiVal(e.target.value)}
                        className="w-12 border border-[#1e293b] bg-[#080b11] px-1.5 py-0.5 text-[10px] text-white font-bold text-center"
                      />
                    </div>
                  )}
                </div>

                {/* EMA Trend Check */}
                <div className="border border-[#1e293b] bg-white/[0.01] p-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={emaEnabled} 
                      onChange={(e) => setEmaEnabled(e.target.checked)} 
                      className="accent-cyan-400 cursor-pointer"
                    />
                    <span className="text-[11px] font-bold text-slate-300 uppercase">EMA 20 &gt; 50 Trend</span>
                  </label>
                </div>

                {/* Confluence logic switch */}
                <div className="pt-2 flex items-center justify-between border-t border-[#1e293b]">
                  <span className="text-[9px] font-bold text-slate-500 uppercase">Operator</span>
                  <div className="flex bg-white/[0.02] border border-[#1e293b] p-0.5">
                    <button 
                      onClick={() => setOperator("AND")}
                      className={`px-2.5 py-1 text-[9px] font-bold uppercase transition ${operator === "AND" ? "bg-indigo-600 text-white" : "text-slate-500"}`}
                    >
                      AND
                    </button>
                    <button 
                      onClick={() => setOperator("OR")}
                      className={`px-2.5 py-1 text-[9px] font-bold uppercase transition ${operator === "OR" ? "bg-indigo-600 text-white" : "text-slate-500"}`}
                    >
                      OR
                    </button>
                  </div>
                </div>

                {/* Simulation Fire Button */}
                <button
                  onClick={triggerSimulation}
                  disabled={isSimulating}
                  className="w-full border border-indigo-500 bg-indigo-600/10 text-indigo-400 py-3 text-xs font-bold uppercase tracking-wider hover:bg-indigo-600 hover:text-white transition disabled:opacity-50"
                >
                  {isSimulating ? "Streaming..." : "Simulate Price Tick"}
                </button>
              </div>

              {/* Terminal Logs Output Column */}
              <div className="md:col-span-3 p-5 bg-black/10 flex flex-col justify-between">
                <div>
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-3">Log Console Output</h4>
                  <div className="space-y-2.5 text-[10px]">
                    {simLogs.map((log, i) => (
                      <div key={i} className={`border p-2.5 transition ${
                        log.result === "TRIGGERED" 
                          ? "border-emerald-500/30 bg-emerald-500/5 text-emerald-400" 
                          : "border-[#1e293b] bg-[#080b11]"
                      }`}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-slate-500">{log.timestamp}</span>
                          <span className={`font-bold px-1.5 text-[8px] tracking-wider border uppercase ${
                            log.result === "TRIGGERED" 
                              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400" 
                              : "border-slate-800 bg-slate-900 text-slate-500"
                          }`}>
                            {log.result}
                          </span>
                        </div>
                        <div className="text-slate-300">
                          <strong>{log.symbol}</strong> ({log.price}) &mdash; {log.ruleName}
                        </div>
                        <div className="text-[9px] text-slate-500 mt-1 truncate">
                          {log.conditions}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-[#1e293b] text-[9px] text-slate-600 flex justify-between uppercase">
                  <span>Stream Status: Online</span>
                  <span>Latency: 18ms</span>
                </div>
              </div>

            </div>
          </div>
        </div>
      </section>

      {/* Features Grid Section */}
      <section id="features" className="py-20 bg-white/[0.01] border-b border-[#1e293b] scroll-mt-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h3 className="text-xl sm:text-2xl font-black text-white uppercase tracking-wider mb-4">
              Core Technical Features
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Automate indicator evaluation without manual charting. Let the signal core process ticks in the background.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Feature 1 */}
            <div className="border border-[#1e293b] bg-[#0b0f19] p-6 hover:border-slate-600 transition duration-300">
              <div className="text-xs font-bold text-cyan-400 mb-2">01 //</div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-2">Confluence Logic</h4>
              <p className="text-[11px] leading-relaxed text-slate-500">
                Configure multiple evaluation filters (AND/OR logic) across price ranges, oscillators, and moving averages.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="border border-[#1e293b] bg-[#0b0f19] p-6 hover:border-slate-600 transition duration-300">
              <div className="text-xs font-bold text-indigo-400 mb-2">02 //</div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-2">Websocket Ingest</h4>
              <p className="text-[11px] leading-relaxed text-slate-500">
                Connected directly to Binance spot websockets for sub-millisecond price and volume evaluation.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="border border-[#1e293b] bg-[#0b0f19] p-6 hover:border-slate-600 transition duration-300">
              <div className="text-xs font-bold text-emerald-400 mb-2">03 //</div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-2">Route Gateways</h4>
              <p className="text-[11px] leading-relaxed text-slate-500">
                Dispatches matched alerts immediately to Telegram, WhatsApp, Email, or Discord webhook configurations.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="border border-[#1e293b] bg-[#0b0f19] p-6 hover:border-slate-600 transition duration-300">
              <div className="text-xs font-bold text-amber-400 mb-2">04 //</div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-2">Accuracy Logs</h4>
              <p className="text-[11px] leading-relaxed text-slate-500">
                View rule history and record user feedback logs to track trigger performance.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 border-b border-[#1e293b] scroll-mt-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h3 className="text-xl sm:text-2xl font-black text-white uppercase tracking-wider mb-4">
              Subscription Tiers
            </h3>
            <p className="text-xs text-slate-500 mb-6 uppercase tracking-wider">
              Establish rules and begin alerts processing. Select billing interval below:
            </p>

            {/* Toggle Billing */}
            <div className="inline-flex items-center gap-2 bg-[#0b0f19] border border-[#1e293b] p-1">
              <button 
                onClick={() => setBillingPeriod("monthly")}
                className={`px-4 py-1.5 text-xs font-bold uppercase transition ${billingPeriod === "monthly" ? "bg-indigo-600 text-white" : "text-slate-500"}`}
              >
                Monthly
              </button>
              <button 
                onClick={() => setBillingPeriod("annually")}
                className={`px-4 py-1.5 text-xs font-bold uppercase transition ${billingPeriod === "annually" ? "bg-indigo-600 text-white" : "text-slate-500"}`}
              >
                Annually (-20%)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {/* Starter Plan */}
            <div className="border border-[#1e293b] bg-[#0b0f19] p-6 flex flex-col justify-between">
              <div>
                <h4 className="text-[10px] font-bold tracking-wider text-slate-400 uppercase mb-1">Starter</h4>
                <div className="text-2xl font-bold text-white mb-4">$0</div>
                <p className="text-[11px] text-slate-500 mb-6 leading-relaxed uppercase">Basic tier for standard trading parameters.</p>
                <ul className="text-xs space-y-3 text-slate-400">
                  <li>- 1 Active Alert Rule</li>
                  <li>- 3 Watched Symbols</li>
                  <li>- 15m Timeframe Period</li>
                  <li>- Standard In-App Logs</li>
                </ul>
              </div>
              <Link 
                href="/dashboard?action=signup"
                className="mt-8 block text-center border border-[#1e293b] py-2.5 text-xs font-bold text-slate-300 hover:bg-white/[0.02] transition uppercase tracking-wider"
              >
                Get Started
              </Link>
            </div>

            {/* Pro Plan */}
            <div className="border-2 border-indigo-500 bg-[#0b0f19] p-6 flex flex-col justify-between relative">
              <div className="absolute -top-3.5 right-4 rounded bg-indigo-600 border border-indigo-500 px-3 py-1 text-[8px] font-bold uppercase text-white">
                RECOMMENDED
              </div>
              <div>
                <h4 className="text-[10px] font-bold tracking-wider text-indigo-400 uppercase mb-1">Pro Trader</h4>
                <div className="text-2xl font-bold text-white mb-4">
                  {billingPeriod === "monthly" ? "$29" : "$23"}{" "}
                  <span className="text-xs font-normal text-slate-500">/ mo</span>
                </div>
                <p className="text-[11px] text-slate-500 mb-6 leading-relaxed uppercase">Advanced settings and multi-channel routing.</p>
                <ul className="text-xs space-y-3 text-slate-400">
                  <li>- Unlimited Alert Rules</li>
                  <li>- 15 Watched Assets</li>
                  <li>- 5m/1m Timeframe Period</li>
                  <li>- Telegram, Discord & Email Gateways</li>
                  <li>- Custom Webhook Integrations</li>
                </ul>
              </div>
              <Link 
                href="/dashboard?action=signup"
                className="mt-8 block text-center bg-indigo-600 py-2.5 text-xs font-bold text-white hover:bg-indigo-700 transition uppercase tracking-wider"
              >
                Get Started
              </Link>
            </div>

            {/* Institutional Plan */}
            <div className="border border-[#1e293b] bg-[#0b0f19] p-6 flex flex-col justify-between">
              <div>
                <h4 className="text-[10px] font-bold tracking-wider text-slate-400 uppercase mb-1">Institutional</h4>
                <div className="text-2xl font-bold text-white mb-4">
                  {billingPeriod === "monthly" ? "$149" : "$119"}{" "}
                  <span className="text-xs font-normal text-slate-500">/ mo</span>
                </div>
                <p className="text-[11px] text-slate-500 mb-6 leading-relaxed uppercase">High frequency tick data integration.</p>
                <ul className="text-xs space-y-3 text-slate-400">
                  <li>- Unlimited Symbols</li>
                  <li>- Dedicated Websocket Pipeline</li>
                  <li>- Custom SMS & Twilio Routing</li>
                  <li>- Raw Tick Data Ingestion</li>
                  <li>- Priority 24/7 Support</li>
                </ul>
              </div>
              <Link 
                href="/dashboard?action=signup"
                className="mt-8 block text-center border border-[#1e293b] py-2.5 text-xs font-bold text-slate-300 hover:bg-white/[0.02] transition uppercase tracking-wider"
              >
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-20 scroll-mt-20">
        <div className="mx-auto max-w-4xl px-6">
          <h3 className="text-xl sm:text-2xl font-black text-white text-center uppercase tracking-wider mb-10">
            Frequently Asked Questions
          </h3>

          <div className="space-y-4">
            {faqs.map((faq, i) => {
              const isOpen = activeFaq === i;
              return (
                <div key={i} className="border border-[#1e293b] bg-[#0b0f19] p-4 transition-all duration-300">
                  <button 
                    onClick={() => setActiveFaq(isOpen ? null : i)}
                    className="w-full flex items-center justify-between text-left focus:outline-none"
                  >
                    <span className="text-xs font-bold uppercase text-slate-200 tracking-wider">{faq.q}</span>
                    <span className="text-indigo-400 font-extrabold text-sm ml-2">{isOpen ? "[-]" : "[+]"}</span>
                  </button>
                  {isOpen && (
                    <p className="mt-3 text-[11px] leading-relaxed text-slate-400 border-t border-[#1e293b] pt-3">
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
      <footer className="border-t border-[#1e293b] py-8 text-center text-[10px] text-slate-600 bg-[#080b11]">
        <div className="mx-auto max-w-7xl px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-500">ST</span>
            <span>&copy; {new Date().getFullYear()} Sentio Trade. All rights reserved.</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
