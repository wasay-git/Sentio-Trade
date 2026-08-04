// ============================================================================
// SENTIO TRADE — QUANTUM SAAS LANDING PAGE (OLIVE, FOREST & BLACK THEME)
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
    <div className="min-h-screen bg-[#080a08] text-[#cbd5e1] font-sans antialiased overflow-x-hidden selection:bg-[#a3b18a]/30 selection:text-[#a3b18a]">
      
      {/* High-density grid lines */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.01)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.01)_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none" />

      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-[#243e30]/80 bg-[#080a08]/95 px-6 py-4 backdrop-blur">
        <div className="mx-auto max-w-7xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#a3b18a] font-serif text-sm font-black text-[#0f1711] shadow-md">
              ST
            </div>
            <div>
              <h1 className="text-md font-serif font-black text-white leading-none">Sentio Trade</h1>
              <span className="text-[9px] font-bold text-[#a3b18a] tracking-widest uppercase font-mono">QUANTUM CORE</span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-[11px] font-bold uppercase tracking-wider text-[#adc1b1]">
            <a href="#features" className="hover:text-white transition">Features</a>
            <a href="#simulator" className="hover:text-white transition">Live Sandbox</a>
            <a href="#pricing" className="hover:text-white transition">Pricing</a>
            <a href="#faq" className="hover:text-white transition">FAQs</a>
          </nav>

          <div className="flex items-center gap-4">
            <Link 
              href="/dashboard?action=login"
              className="text-[11px] font-bold text-[#adc1b1] hover:text-white uppercase tracking-wider transition"
            >
              Sign In
            </Link>
            <Link 
              href="/dashboard"
              className="rounded-full bg-[#a3b18a] px-5 py-2 text-[11px] font-extrabold text-[#0f1711] uppercase tracking-wider hover:bg-[#b5c99a] transition shadow-sm"
            >
              Launch Terminal
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative mx-auto max-w-7xl px-6 pt-24 pb-20 text-center border-b border-[#243e30]/80">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#a3b18a]/30 bg-white/[0.02] px-4 py-1 text-[10px] font-bold text-[#a3b18a] tracking-wider uppercase mb-8 shadow-sm font-mono">
          System Live
        </div>

        <h2 className="mx-auto max-w-4xl text-4xl sm:text-5xl lg:text-6xl font-serif font-normal tracking-tight text-white leading-[1.2] mb-6">
          Travel and expense, at the speed <br />
          <span className="text-[#a3b18a] italic">
            of real-time market data
          </span>
        </h2>

        <p className="mx-auto max-w-2xl text-xs sm:text-sm text-[#adc1b1] leading-relaxed mb-10 font-sans">
          Configure logical execution rules across indicators (RSI, Moving Averages, Volume Surge) directly against streaming websocket data. Eliminate charting, and route matches instantly to Telegram, Discord, or WhatsApp.
        </p>

        <div className="flex justify-center mb-20">
          <Link 
            href="/dashboard"
            className="rounded-full bg-[#a3b18a] px-8 py-3.5 text-xs font-bold uppercase tracking-wider text-[#0f1711] hover:bg-[#b5c99a] transition hover:scale-[1.01]"
          >
            Launch Trading Terminal
          </Link>
        </div>

        {/* Live Simulator Widget Panel */}
        <div id="simulator" className="mx-auto max-w-4xl scroll-mt-24">
          <div className="border border-[#243e30] bg-[#112017]/85 rounded-2xl text-left relative overflow-hidden shadow-xl">
            
            {/* Terminal Header */}
            <div className="flex items-center justify-between border-b border-[#243e30] bg-white/[0.02] px-5 py-3">
              <span className="text-[10px] font-bold text-[#adc1b1] uppercase tracking-widest font-mono">Confluence Simulator</span>
              <div className="border border-[#a3b18a]/40 bg-[#a3b18a]/10 px-2 py-0.5 text-[9px] font-bold text-[#a3b18a] tracking-wider uppercase rounded font-mono">
                Socket Online
              </div>
            </div>

            {/* Sandbox Split Panel */}
            <div className="grid grid-cols-1 md:grid-cols-5 divide-y md:divide-y-0 md:divide-x divide-[#243e30]">
              
              {/* Controls Column */}
              <div className="md:col-span-2 p-5 space-y-4">
                <h4 className="text-[10px] font-bold uppercase tracking-wider text-[#adc1b1] mb-2 font-mono">Rule Settings</h4>
                
                {/* Volume Surge Check */}
                <div className="border border-[#243e30] bg-white/[0.01] p-3 space-y-2 rounded-lg">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={volEnabled} 
                      onChange={(e) => setVolEnabled(e.target.checked)} 
                      className="accent-[#a3b18a] cursor-pointer"
                    />
                    <span className="text-[11px] font-bold text-slate-200 uppercase font-mono">Volume Surge</span>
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
                        className="w-full accent-[#a3b18a] h-1 bg-[#080a08] rounded-lg cursor-pointer"
                      />
                      <span className="font-mono text-[10px] font-bold text-[#a3b18a]">{volVal}x</span>
                    </div>
                  )}
                </div>

                {/* RSI Check */}
                <div className="border border-[#243e30] bg-white/[0.01] p-3 space-y-2 rounded-lg">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={rsiEnabled} 
                      onChange={(e) => setRsiEnabled(e.target.checked)} 
                      className="accent-[#a3b18a] cursor-pointer"
                    />
                    <span className="text-[11px] font-bold text-slate-200 uppercase font-mono">RSI (14)</span>
                  </label>
                  {rsiEnabled && (
                    <div className="flex gap-2 pl-5">
                      <select 
                        value={rsiOperator} 
                        onChange={(e) => setRsiOperator(e.target.value)}
                        className="border border-[#243e30] bg-[#080a08] px-1.5 py-0.5 text-[10px] text-white font-bold font-mono"
                      >
                        <option value="&lt;=">&lt;= Less/Equal</option>
                        <option value="&gt;=">&gt;= Greater/Equal</option>
                      </select>
                      <input 
                        type="number" 
                        value={rsiVal} 
                        onChange={(e) => setRsiVal(e.target.value)}
                        className="w-12 border border-[#243e30] bg-[#080a08] px-1.5 py-0.5 text-[10px] text-white font-bold text-center font-mono"
                      />
                    </div>
                  )}
                </div>

                {/* EMA Trend Check */}
                <div className="border border-[#243e30] bg-white/[0.01] p-3 rounded-lg">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={emaEnabled} 
                      onChange={(e) => setEmaEnabled(e.target.checked)} 
                      className="accent-[#a3b18a] cursor-pointer"
                    />
                    <span className="text-[11px] font-bold text-slate-200 uppercase font-mono">EMA 20 &gt; 50 Trend</span>
                  </label>
                </div>

                {/* Confluence logic switch */}
                <div className="pt-2 flex items-center justify-between border-t border-[#243e30]">
                  <span className="text-[9px] font-bold text-[#adc1b1] uppercase tracking-wider font-mono">Operator</span>
                  <div className="flex bg-white/[0.02] border border-[#243e30] p-0.5 rounded">
                    <button 
                      onClick={() => setOperator("AND")}
                      className={`px-2.5 py-1 text-[9px] font-bold uppercase transition rounded font-mono ${operator === "AND" ? "bg-[#a3b18a] text-[#0f1711]" : "text-slate-400"}`}
                    >
                      AND
                    </button>
                    <button 
                      onClick={() => setOperator("OR")}
                      className={`px-2.5 py-1 text-[9px] font-bold uppercase transition rounded font-mono ${operator === "OR" ? "bg-[#a3b18a] text-[#0f1711]" : "text-slate-400"}`}
                    >
                      OR
                    </button>
                  </div>
                </div>

                {/* Simulation Fire Button */}
                <button
                  onClick={triggerSimulation}
                  disabled={isSimulating}
                  className="w-full rounded-lg bg-[#a3b18a] py-3 text-xs font-bold uppercase tracking-wider text-[#0f1711] hover:bg-[#b5c99a] transition disabled:opacity-50 font-mono"
                >
                  {isSimulating ? "Streaming..." : "Simulate Price Tick"}
                </button>
              </div>

              {/* Terminal Logs Output Column */}
              <div className="md:col-span-3 p-5 bg-black/15 flex flex-col justify-between">
                <div>
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-[#adc1b1] mb-3 font-mono">Log Console Output</h4>
                  <div className="space-y-2.5 text-[10px] font-mono">
                    {simLogs.map((log, i) => (
                      <div key={i} className={`border p-2.5 transition rounded-lg ${
                        log.result === "TRIGGERED" 
                          ? "border-[#a3b18a]/40 bg-[#a3b18a]/5 text-[#a3b18a]" 
                          : "border-[#243e30] bg-[#080a08]"
                      }`}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[#adc1b1]/60">{log.timestamp}</span>
                          <span className={`font-bold px-1.5 text-[8px] tracking-wider border uppercase rounded ${
                            log.result === "TRIGGERED" 
                              ? "border-[#a3b18a]/40 bg-[#a3b18a]/20 text-[#a3b18a]" 
                              : "border-slate-800 bg-[#112017] text-[#adc1b1]/80"
                          }`}>
                            {log.result}
                          </span>
                        </div>
                        <div className="text-white">
                          <strong>{log.symbol}</strong> ({log.price}) &mdash; {log.ruleName}
                        </div>
                        <div className="text-[9px] text-[#adc1b1]/80 mt-1 truncate">
                          {log.conditions}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-[#243e30] text-[9px] text-[#adc1b1]/50 flex justify-between uppercase font-mono">
                  <span>Stream Status: Online</span>
                  <span>Latency: 18ms</span>
                </div>
              </div>

            </div>
          </div>
        </div>
      </section>

      {/* Features Grid Section */}
      <section id="features" className="py-20 border-b border-[#243e30]/80 scroll-mt-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h3 className="text-2xl sm:text-3xl font-serif font-normal text-white uppercase tracking-wider mb-4">
              Core Technical Features
            </h3>
            <p className="text-xs text-[#adc1b1] leading-relaxed">
              Automate indicator evaluation without manual charting. Let the signal core process ticks in the background.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Feature 1 */}
            <div className="border border-[#243e30] bg-[#112017]/85 p-6 hover:border-[#a3b18a]/40 transition duration-300 rounded-xl">
              <div className="text-xs font-bold text-[#a3b18a] mb-2 font-mono">01 //</div>
              <h4 className="text-sm font-serif font-bold text-white uppercase tracking-wider mb-2">Confluence Logic</h4>
              <p className="text-[11px] leading-relaxed text-[#adc1b1] font-sans">
                Configure multiple evaluation filters (AND/OR logic) across price ranges, oscillators, and moving averages.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="border border-[#243e30] bg-[#112017]/85 p-6 hover:border-[#a3b18a]/40 transition duration-300 rounded-xl">
              <div className="text-xs font-bold text-[#a3b18a] mb-2 font-mono">02 //</div>
              <h4 className="text-sm font-serif font-bold text-white uppercase tracking-wider mb-2">Websocket Ingest</h4>
              <p className="text-[11px] leading-relaxed text-[#adc1b1] font-sans">
                Connected directly to Binance spot websockets for sub-millisecond price and volume evaluation.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="border border-[#243e30] bg-[#112017]/85 p-6 hover:border-[#a3b18a]/40 transition duration-300 rounded-xl">
              <div className="text-xs font-bold text-[#a3b18a] mb-2 font-mono">03 //</div>
              <h4 className="text-sm font-serif font-bold text-white uppercase tracking-wider mb-2">Route Gateways</h4>
              <p className="text-[11px] leading-relaxed text-[#adc1b1] font-sans">
                Dispatches matched alerts immediately to Telegram, WhatsApp, Email, or Discord webhook configurations.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="border border-[#243e30] bg-[#112017]/85 p-6 hover:border-[#a3b18a]/40 transition duration-300 rounded-xl">
              <div className="text-xs font-bold text-[#a3b18a] mb-2 font-mono">04 //</div>
              <h4 className="text-sm font-serif font-bold text-white uppercase tracking-wider mb-2">Accuracy Logs</h4>
              <p className="text-[11px] leading-relaxed text-[#adc1b1] font-sans">
                View rule history and record user feedback logs to track trigger performance.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 border-b border-[#243e30]/80 scroll-mt-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h3 className="text-2xl sm:text-3xl font-serif font-normal text-white uppercase tracking-wider mb-4">
              Subscription Tiers
            </h3>
            <p className="text-xs text-[#adc1b1] mb-6 uppercase tracking-wider font-mono">
              Establish rules and begin alerts processing. Select billing interval:
            </p>

            {/* Toggle Billing */}
            <div className="inline-flex items-center gap-2 bg-[#112017]/85 border border-[#243e30] p-1 rounded-full">
              <button 
                onClick={() => setBillingPeriod("monthly")}
                className={`rounded-full px-5 py-1.5 text-xs font-bold uppercase transition ${billingPeriod === "monthly" ? "bg-[#a3b18a] text-[#0f1711]" : "text-slate-300"}`}
              >
                Monthly
              </button>
              <button 
                onClick={() => setBillingPeriod("annually")}
                className={`rounded-full px-5 py-1.5 text-xs font-bold uppercase transition ${billingPeriod === "annually" ? "bg-[#a3b18a] text-[#0f1711]" : "text-slate-300"}`}
              >
                Annually (-20%)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {/* Starter Plan */}
            <div className="border border-[#243e30] bg-[#112017]/85 p-6 flex flex-col justify-between rounded-xl">
              <div>
                <h4 className="text-[10px] font-bold tracking-wider text-[#adc1b1] uppercase mb-1 font-mono">Starter</h4>
                <div className="text-2xl font-bold text-white mb-4">$0</div>
                <p className="text-[11px] text-[#adc1b1] mb-6 leading-relaxed uppercase">Basic tier for standard trading parameters.</p>
                <ul className="text-xs space-y-3 text-slate-300 font-sans">
                  <li>- 1 Active Alert Rule</li>
                  <li>- 3 Watched Symbols</li>
                  <li>- 15m Timeframe Period</li>
                  <li>- Standard In-App Logs</li>
                </ul>
              </div>
              <Link 
                href="/dashboard?action=signup"
                className="mt-8 block text-center rounded-lg border border-[#243e30] py-2.5 text-xs font-bold text-white hover:bg-white/[0.04] transition uppercase tracking-wider font-mono"
              >
                Get Started
              </Link>
            </div>

            {/* Pro Plan */}
            <div className="border-2 border-[#a3b18a] bg-[#112017]/85 p-6 flex flex-col justify-between relative rounded-xl shadow-lg">
              <div className="absolute -top-3.5 right-4 rounded bg-[#a3b18a] border border-[#a3b18a] px-3 py-1 text-[8px] font-bold uppercase text-[#0f1711] font-mono">
                RECOMMENDED
              </div>
              <div>
                <h4 className="text-[10px] font-bold tracking-wider text-[#a3b18a] uppercase mb-1 font-mono">Pro Trader</h4>
                <div className="text-2xl font-bold text-white mb-4">
                  {billingPeriod === "monthly" ? "$29" : "$23"}{" "}
                  <span className="text-xs font-normal text-[#adc1b1]/60">/ mo</span>
                </div>
                <p className="text-[11px] text-[#adc1b1] mb-6 leading-relaxed uppercase">Advanced settings and multi-channel routing.</p>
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
                className="mt-8 block text-center bg-[#a3b18a] py-2.5 text-xs font-bold text-[#0f1711] hover:bg-[#b5c99a] transition rounded-lg uppercase tracking-wider font-mono"
              >
                Get Started
              </Link>
            </div>

            {/* Institutional Plan */}
            <div className="border border-[#243e30] bg-[#112017]/85 p-6 flex flex-col justify-between rounded-xl">
              <div>
                <h4 className="text-[10px] font-bold tracking-wider text-[#adc1b1] uppercase mb-1 font-mono">Institutional</h4>
                <div className="text-2xl font-bold text-white mb-4">
                  {billingPeriod === "monthly" ? "$149" : "$119"}{" "}
                  <span className="text-xs font-normal text-[#adc1b1]/60">/ mo</span>
                </div>
                <p className="text-[11px] text-[#adc1b1] mb-6 leading-relaxed uppercase font-sans">High frequency tick data integration.</p>
                <ul className="text-xs space-y-3 text-slate-300 font-sans">
                  <li>- Unlimited Symbols</li>
                  <li>- Dedicated Websocket Pipeline</li>
                  <li>- Custom SMS & Twilio Routing</li>
                  <li>- Raw Tick Data Ingestion</li>
                  <li>- Priority 24/7 Support</li>
                </ul>
              </div>
              <Link 
                href="/dashboard?action=signup"
                className="mt-8 block text-center rounded-lg border border-[#243e30] py-2.5 text-xs font-bold text-white hover:bg-white/[0.04] transition uppercase tracking-wider font-mono"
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
          <h3 className="text-2xl sm:text-3xl font-serif font-normal text-white text-center uppercase tracking-wider mb-10">
            Frequently Asked Questions
          </h3>

          <div className="space-y-4">
            {faqs.map((faq, i) => {
              const isOpen = activeFaq === i;
              return (
                <div key={i} className="border border-[#243e30] bg-[#112017]/85 p-4 transition-all duration-300 rounded-xl">
                  <button 
                    onClick={() => setActiveFaq(isOpen ? null : i)}
                    className="w-full flex items-center justify-between text-left focus:outline-none"
                  >
                    <span className="text-xs font-bold uppercase text-slate-200 tracking-wider font-mono">{faq.q}</span>
                    <span className="text-[#a3b18a] font-extrabold text-sm ml-2 font-mono">{isOpen ? "[-]" : "[+]"}</span>
                  </button>
                  {isOpen && (
                    <p className="mt-3 text-[11px] leading-relaxed text-[#adc1b1] border-t border-[#243e30] pt-3 font-sans">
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
      <footer className="border-t border-[#243e30] py-8 text-center text-[10px] text-[#adc1b1]/40 bg-[#070b09]">
        <div className="mx-auto max-w-7xl px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-300">ST</span>
            <span>&copy; {new Date().getFullYear()} Sentio Trade. All rights reserved.</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
