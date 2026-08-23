// ============================================================================
// SENTIO TRADE — QUANTUM SAAS LANDING PAGE (OLIVE, FOREST & BLACK THEME)
// ============================================================================

"use client";

import { useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/layout/Logo";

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
      ruleName: "Support Bounce Setup",
      conditions: "RSI(14) <= 30.0 AND Volume Surge >= 2.5x",
      result: "TRIGGERED",
      price: "$98,420.00"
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
          conditions: activeConditions.join(operator === "AND" ? ", and " : ", or ") || "No conditions enabled",
          result: triggered ? "TRIGGERED" : "NO_TRIGGER",
          price: "$98,450.00"
        },
        ...prev.slice(0, 4)
      ]);
      setIsSimulating(false);
    }, 800);
  };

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
    <div className="min-h-screen bg-[#080a08] text-[#cbd5e1] font-sans antialiased overflow-x-hidden selection:bg-[#a3b18a]/30 selection:text-[#a3b18a]">
      
      {/* Smooth premium ambient gradient background */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#112017]/10 via-transparent to-transparent pointer-events-none" />

      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-[#243e30]/80 bg-[#080a08]/95 px-6 py-4 backdrop-blur">
        <div className="mx-auto max-w-7xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Logo className="h-9 w-9" />
            <div>
              <h1 className="text-md font-serif font-black text-white leading-none">Sentio Trade</h1>
              <span className="text-[9px] font-bold text-[#a3b18a] tracking-widest uppercase font-mono">QUANTUM CORE</span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-[11px] font-bold uppercase tracking-wider text-[#adc1b1]">
            <a href="#problems" className="hover:text-white transition">The Pain Points</a>
            <a href="#limitations" className="hover:text-white transition">Beyond Limits</a>
            <a href="#simulator" className="hover:text-white transition">Confluence Sandbox</a>
            <a href="#pricing" className="hover:text-white transition">Pricing</a>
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
        <span className="rounded-full border border-[#a3b18a]/30 bg-[#a3b18a]/10 px-3.5 py-1 text-[9px] font-bold uppercase text-[#a3b18a] tracking-widest font-mono">
          Free Yourself from Screen Slavery
        </span>
        <h2 className="mx-auto max-w-4xl text-4xl sm:text-5xl lg:text-6xl font-serif font-normal tracking-tight text-white leading-[1.2] mb-6 mt-6">
          Stop Chasing the Green. <br />
          <span className="text-[#a3b18a] italic">
            Stop Fearing the Dump.
          </span>
        </h2>

        <p className="mx-auto max-w-2xl text-xs sm:text-sm text-[#adc1b1] leading-relaxed mb-10 font-sans">
          Sentio Trade is an automated <strong>confluence alert engine</strong> designed to monitor cryptocurrency spot feeds 24/7. 
          It tracks price zones, volume spikes, and technical indicators, alerting you instantly when your target configurations are met.
          <span className="block mt-5 rounded-xl border border-[#a3b18a]/20 bg-[#a3b18a]/5 p-4 text-[#adc1b1]/80 text-[11px] leading-normal italic text-left max-w-xl mx-auto">
            Note: Sentio Trade does NOT provide buy/sell signals, market calls, or financial advice. To get the most from this platform, users must have technical analysis skills. You perform your own analysis, establish the confluence rules, and the engine acts as your tireless cloud observer, alerting you when your specific setup is met.
          </span>
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-20">
          <Link 
            href="/dashboard"
            className="w-full sm:w-auto rounded-full bg-[#a3b18a] px-8 py-3.5 text-xs font-bold uppercase tracking-wider text-[#0f1711] hover:bg-[#b5c99a] transition hover:scale-[1.01]"
          >
            Launch Trading Terminal
          </Link>
          <Link 
            href="/breakthrough"
            className="w-full sm:w-auto rounded-full border border-[#243e30] bg-[#112017]/30 px-8 py-3.5 text-xs font-bold uppercase tracking-wider text-[#adc1b1] hover:bg-[#112017]/60 hover:text-white transition"
          >
            Technical Indicators Breakthrough
          </Link>
        </div>        {/* Live Sandbox Controller Widget */}
        <div id="simulator" className="mx-auto max-w-4xl scroll-mt-24">
          <div className="border border-[#243e30] bg-[#112017]/85 rounded-2xl text-left relative overflow-hidden shadow-xl">
            
            {/* Widget Header */}
            <div className="flex items-center justify-between border-b border-[#243e30] bg-white/[0.01] px-6 py-4">
              <div className="flex items-center gap-2.5">
                <span className="h-2 w-2 rounded-full bg-emerald-400 status-beacon" />
                <span className="text-[10px] font-bold text-[#adc1b1] uppercase tracking-wider font-sans">Interactive Sandbox Controller</span>
              </div>
              <span className="text-[8px] font-extrabold text-[#a3b18a] bg-[#a3b18a]/10 px-2.5 py-0.5 rounded border border-[#a3b18a]/20 uppercase tracking-widest font-mono">Live Ingestion</span>
            </div>

            {/* Sandbox Split Panel */}
            <div className="grid grid-cols-1 md:grid-cols-5 divide-y md:divide-y-0 md:divide-x divide-[#243e30]">
              
              {/* Controls Column */}
              <div className="md:col-span-2 p-5 space-y-4">
                <h4 className="text-[10px] font-bold uppercase tracking-wider text-[#adc1b1] mb-2 font-sans">Rule Settings</h4>
                
                {/* Volume Surge Check */}
                <div className="border border-[#243e30] bg-white/[0.01] p-3 space-y-2 rounded-lg">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={volEnabled} 
                      onChange={(e) => setVolEnabled(e.target.checked)} 
                      className="accent-[#a3b18a] cursor-pointer"
                    />
                    <span className="text-[11px] font-bold text-slate-200 uppercase font-sans">Volume Surge</span>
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
                    <span className="text-[11px] font-bold text-slate-200 uppercase font-sans">RSI (14)</span>
                  </label>
                  {rsiEnabled && (
                    <div className="flex gap-2 pl-5">
                      <select 
                        value={rsiOperator} 
                        onChange={(e) => setRsiOperator(e.target.value)}
                        className="border border-[#243e30] bg-[#080a08] px-1.5 py-0.5 text-[10px] text-white font-bold font-mono outline-none"
                      >
                        <option value="&lt;=">&lt;= Less/Equal</option>
                        <option value="&gt;=">&gt;= Greater/Equal</option>
                      </select>
                      <input 
                        type="number" 
                        value={rsiVal} 
                        onChange={(e) => setRsiVal(e.target.value)}
                        className="w-12 border border-[#243e30] bg-[#080a08] px-1.5 py-0.5 text-[10px] text-white font-bold text-center font-mono outline-none"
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
                    <span className="text-[11px] font-bold text-slate-200 uppercase font-sans">EMA 20 &gt; 50 Trend</span>
                  </label>
                </div>

                {/* Confluence logic switch */}
                <div className="pt-2 flex flex-col gap-2 border-t border-[#243e30]">
                  <span className="text-[9px] font-bold text-[#adc1b1] uppercase tracking-wider font-sans">Trigger alert rule when:</span>
                  <div className="grid grid-cols-1 gap-2">
                    <button 
                      onClick={() => setOperator("AND")}
                      className={`px-3 py-2 text-[10px] font-bold uppercase text-left transition rounded border font-sans ${
                        operator === "AND" ? "bg-[#a3b18a] text-[#0f1711] border-[#a3b18a]" : "text-slate-400 border-[#243e30]"
                      }`}
                    >
                      All conditions must meet
                    </button>
                    <button 
                      onClick={() => setOperator("OR")}
                      className={`px-3 py-2 text-[10px] font-bold uppercase text-left transition rounded border font-sans ${
                        operator === "OR" ? "bg-[#a3b18a] text-[#0f1711] border-[#a3b18a]" : "text-slate-400 border-[#243e30]"
                      }`}
                    >
                      Only 1 condition needs to meet
                    </button>
                  </div>
                </div>

                {/* Simulation Fire Button */}
                <button
                  onClick={triggerSimulation}
                  disabled={isSimulating}
                  className="w-full rounded-lg bg-[#a3b18a] py-3 text-xs font-bold uppercase tracking-wider text-[#0f1711] hover:bg-[#b5c99a] transition disabled:opacity-50 font-sans"
                >
                  {isSimulating ? "Streaming..." : "Simulate Price Tick"}
                </button>
              </div>

              {/* Status Feed Output Column */}
              <div className="md:col-span-3 p-5 bg-slate-950/40 flex flex-col justify-between">
                <div>
                  <h4 className="text-[10px] font-bold uppercase tracking-wider text-[#adc1b1] mb-3 font-sans">Real-time Status Feed</h4>
                  <div className="space-y-2.5 text-[10px] font-sans">
                    {simLogs.map((log, i) => (
                      <div key={i} className={`border p-3 transition rounded-lg ${
                        log.result === "TRIGGERED" 
                          ? "border-[#a3b18a]/45 bg-[#a3b18a]/5 text-[#a3b18a]" 
                          : "border-[#243e30] bg-[#0c0f0d]"
                      }`}>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-[#adc1b1]/60 font-mono">{log.timestamp}</span>
                          <span className={`font-bold px-2 py-0.5 text-[8px] tracking-widest border uppercase rounded ${
                            log.result === "TRIGGERED" 
                              ? "border-[#a3b18a]/40 bg-[#a3b18a]/20 text-[#a3b18a]" 
                              : "border-slate-800 bg-slate-900 text-[#adc1b1]/80"
                          }`}>
                            {log.result}
                          </span>
                        </div>
                        <div className="text-white text-xs font-medium">
                          <strong>{log.symbol}</strong> ({log.price}) &mdash; {log.ruleName}
                        </div>
                        <div className="text-[10px] text-[#adc1b1]/80 mt-1 truncate font-mono">
                          {log.conditions}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>
      </section>

      {/* Why Your Trading Setups Need Sentio Trade */}
      <section className="py-20 border-b border-[#243e30]/80 bg-[#112017]/10">
        <div className="mx-auto max-w-4xl px-6 text-center space-y-6">
          <span className="text-[9px] font-bold text-[#a3b18a] tracking-widest uppercase font-mono">
            Automated Strategy Execution
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-normal text-white uppercase tracking-wider">
            Why Your Trading Setups Need Sentio Trade
          </h2>
          <p className="text-xs sm:text-sm leading-relaxed text-[#adc1b1] max-w-2xl mx-auto">
            The precise setups and confluence criteria you feel suitable for your strategy can take hours, days, or even weeks to actually occur in live market sessions. Sticking to a screen waiting for these triggers to form is exhausting and breeds psychological errors.
            <br /><br />
            Sentio Trade acts as your automated proxy. Instead of constant screen monitoring, you perform your analysis and set the rule. Our highly flexible engine then observes the market for you. Because of our rules structure, you can work with a combination of multiple indicators across multiple timeframes simultaneously—letting you walk away until the setup strikes.
          </p>
        </div>
      </section>

      {/* Section 1: The Pain Points */}
      <section id="problems" className="py-20 border-b border-[#243e30]/80 bg-[#070b09]/40 scroll-mt-20">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            
            {/* Left Column: Bold Statement */}
            <div className="lg:col-span-5 space-y-5">
              <span className="text-[9px] font-bold text-[#a3b18a] tracking-widest uppercase font-mono">Real-world Trading Cost</span>
              <h3 className="text-3xl sm:text-4xl font-serif font-normal text-white uppercase tracking-wider leading-tight">
                Trading Shouldn&apos;t Cost Your Life
              </h3>
              <p className="text-xs text-[#adc1b1] leading-relaxed max-w-md">
                Most traders bleed capital not due to a lack of indicators, but because of human psychology, constant screen slavery, and physical exhaustion. Sentio Trade is designed as a direct solution.
              </p>
              <div className="rounded-xl border border-[#243e30] bg-[#112017]/25 p-4 text-[11px] leading-relaxed text-[#adc1b1] italic">
                &ldquo;Sticking to screens waiting for structural trend setups breeds emotional mistakes. The cloud does not feel FOMO.&rdquo;
              </div>
            </div>

            {/* Right Column: Stacked Rows (Alternative to 3-column boxes) */}
            <div className="lg:col-span-7 space-y-6">
              
              {/* Problem 1 */}
              <div className="flex gap-4 border-b border-[#243e30] pb-6">
                <div className="text-[#a3b18a] font-mono text-sm font-bold tracking-widest pt-0.5">01/</div>
                <div className="space-y-1.5">
                  <h4 className="text-sm font-bold uppercase text-white font-sans tracking-wide">Eliminate FOMO & Impulsive Entries</h4>
                  <p className="text-[11px] leading-relaxed text-[#adc1b1] font-sans">
                    FOMO drives retail traders to buy near the top of structural pumps. Sentio Trade forces you to pre-define rules. Instead of impulsive clicking, the confluence engine checks live parameters in the background before triggering, keeping your execution cold, logical, and rational.
                  </p>
                </div>
              </div>

              {/* Problem 2 */}
              <div className="flex gap-4 border-b border-[#243e30] pb-6">
                <div className="text-[#a3b18a] font-mono text-sm font-bold tracking-widest pt-0.5">02/</div>
                <div className="space-y-1.5">
                  <h4 className="text-sm font-bold uppercase text-white font-sans tracking-wide">Break Free from Screen Slavery</h4>
                  <p className="text-[11px] leading-relaxed text-[#adc1b1] font-sans">
                    Sticking to monitor displays waiting for trend shifts creates massive mental fatigue. Sentio Trade is not designed to consume your attention. It runs completely in the cloud, monitoring ticks, and dispatching instant alerts to Telegram or WhatsApp only when active criteria hit.
                  </p>
                </div>
              </div>

              {/* Problem 3 */}
              <div className="flex gap-4">
                <div className="text-[#a3b18a] font-mono text-sm font-bold tracking-widest pt-0.5">03/</div>
                <div className="space-y-1.5">
                  <h4 className="text-sm font-bold uppercase text-white font-sans tracking-wide">Prevent Lagging Entries & Dumps</h4>
                  <p className="text-[11px] leading-relaxed text-[#adc1b1] font-sans">
                    Missing a crucial structural bounce or getting trapped in a sudden bearish dump eats years of savings. Sentio Trade monitors multiple timeframes simultaneously, warning you the second a macro crossover occurs or a Bollinger breakout develops.
                  </p>
                </div>
              </div>

            </div>

          </div>
        </div>
      </section>

      {/* Section 2: Beyond Limit Orders and Stop Losses */}
      <section id="limitations" className="py-20 border-b border-[#243e30]/80 bg-[#080a08]/90 scroll-mt-20">
        <div className="mx-auto max-w-5xl px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            <div className="lg:col-span-5 space-y-6">
              <span className="text-[9px] font-bold text-[#a3b18a] tracking-widest uppercase font-mono">The Execution Trap</span>
              <h3 className="font-serif text-2xl sm:text-3xl font-normal text-white uppercase tracking-wider leading-tight">
                Why Limit Orders and Stop Losses Fail You
              </h3>
              <p className="text-xs leading-relaxed text-[#adc1b1]">
                Traditional order books assume price is the only variable that matters. In modern volatile spot markets, rigid limits expose your capital to unnecessary risk.
              </p>
            </div>

            <div className="lg:col-span-7 space-y-4">
              {/* Point 1 */}
              <div className="border border-[#243e30] bg-[#112017]/35 p-5 rounded-xl">
                <h4 className="text-xs font-bold uppercase text-[#a3b18a] mb-2 font-mono">Price alone is a trap</h4>
                <p className="text-[11px] leading-relaxed text-[#adc1b1]">
                  If your asset reaches your take-profit target at $210, a limit order automatically sells. But what if volume is surging, 
                  RSI is building strong momentum, and the asset is rallying to $230? You miss a massive wave. Sentio Trade alerts you of the condition at $208, 
                  allowing you to assess local indicators and lock in maximum profits.
                </p>
              </div>

              {/* Point 2 */}
              <div className="border border-[#243e30] bg-[#112017]/35 p-5 rounded-xl">
                <h4 className="text-xs font-bold uppercase text-[#a3b18a] mb-2 font-mono">Stop losses should be structural, not arbitrary</h4>
                <p className="text-[11px] leading-relaxed text-[#adc1b1]">
                  Placing an arbitrary line trigger stop loss leaves you vulnerable to brief local wick liquidations. Stop-outs should only occur 
                  when structure breaks. Sentio Trade evaluates rules like <em>Price outside lower Bollinger Band AND RSI bearish crossover</em>, 
                  saving you from getting fake-out stopped on simple variance.
                </p>
              </div>

              {/* Point 3 */}
              <div className="border border-[#243e30] bg-[#112017]/35 p-5 rounded-xl">
                <h4 className="text-xs font-bold uppercase text-[#a3b18a] mb-2 font-mono">Dynamic sentiment shifts</h4>
                <p className="text-[11px] leading-relaxed text-[#adc1b1]">
                  Markets are alive; what was a logical exit target 2 days ago might be a trap today. Sentio Trade allows you to build highly flexible rules, 
                  adapting to dynamic crossovers and volume anomalies as they happen.
                </p>
              </div>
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

          {/* Restructured Pricing Layout: 2 Main Plans side-by-side */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-3xl mx-auto mb-8">
            {/* Starter Plan */}
            <div className="border border-[#243e30] bg-[#112017]/85 p-6 flex flex-col justify-between rounded-xl">
              <div>
                <h4 className="text-[10px] font-bold tracking-wider text-[#adc1b1] uppercase mb-1 font-sans">Starter Plan</h4>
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
                className="mt-8 block text-center rounded-lg border border-[#243e30] py-2.5 text-xs font-bold text-white hover:bg-white/[0.04] transition uppercase tracking-wider font-sans"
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
                <h4 className="text-[10px] font-bold tracking-wider text-[#a3b18a] uppercase mb-1 font-sans">Pro Trader</h4>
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
                className="mt-8 block text-center bg-[#a3b18a] py-2.5 text-xs font-bold text-[#0f1711] hover:bg-[#b5c99a] transition rounded-lg uppercase tracking-wider font-sans"
              >
                Get Started
              </Link>
            </div>
          </div>

          {/* Institutional Plan: Full-width Banner below (Breaks the 3-column template) */}
          <div className="max-w-3xl mx-auto border border-[#243e30] bg-[#112017]/55 p-6 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-2 text-center sm:text-left">
              <span className="text-[8px] font-bold uppercase text-[#a3b18a] border border-[#a3b18a]/35 px-2 py-0.5 rounded tracking-widest font-mono">Market Maker Tier</span>
              <h4 className="text-md font-bold text-white uppercase tracking-wider">Institutional Custom Platform</h4>
              <p className="text-[11px] leading-relaxed text-[#adc1b1] max-w-md">
                Unlimited symbols, high frequency dedicated websocket pipeline, custom SMS alerts, and raw tick data ingestion interfaces.
              </p>
            </div>
            <div className="flex flex-col items-center sm:items-end justify-center min-w-[150px]">
              <div className="text-xl font-bold text-white mb-2">
                {billingPeriod === "monthly" ? "$149" : "$119"}
                <span className="text-xs font-normal text-[#adc1b1]/60"> / mo</span>
              </div>
              <Link 
                href="/dashboard?action=signup"
                className="rounded bg-white/[0.04] border border-[#243e30] hover:bg-white/[0.08] hover:border-white/20 px-6 py-2.5 text-xs font-bold uppercase text-white tracking-wider transition whitespace-nowrap"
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
                <div key={i} className="border border-[#243e30] bg-[#112017]/85 p-4 transition-all duration-300 rounded-xl">
                  <button 
                    onClick={() => setActiveFaq(isOpen ? null : i)}
                    className="w-full flex items-center justify-between text-left focus:outline-none"
                  >
                    <span className="text-xs font-bold uppercase text-slate-200 tracking-wider font-sans">{faq.q}</span>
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
      <footer className="border-t border-[#243e30] py-8 text-[10px] text-[#adc1b1]/40 bg-[#070b09]">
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
