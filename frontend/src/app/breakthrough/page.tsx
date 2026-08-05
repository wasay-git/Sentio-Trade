// ============================================================================
// SENTIO TRADE — TECHNICAL BREAKTHROUGH & INDICATORS GUIDE
// ============================================================================

"use client";

import Link from "next/link";
import { Logo } from "@/components/layout/Logo";

export default function BreakthroughPage() {
  return (
    <div className="min-h-screen bg-[#070b09] text-[#adc1b1] font-sans selection:bg-[#a3b18a] selection:text-[#0f1711]">
      
      {/* Premium Header */}
      <header className="border-b border-[#243e30]/80 bg-[#070b09]/80 backdrop-blur-md sticky top-0 z-50">
        <div className="mx-auto max-w-7xl px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group">
            <Logo className="h-7 w-7" />
            <span className="font-serif text-sm font-bold text-white uppercase tracking-wider group-hover:text-[#a3b18a] transition">
              Sentio Trade
            </span>
          </Link>
          <div className="flex items-center gap-4">
            <Link 
              href="/"
              className="text-[10px] font-extrabold uppercase tracking-wider text-[#adc1b1] hover:text-white transition"
            >
              Home
            </Link>
            <Link 
              href="/dashboard"
              className="rounded-full bg-[#a3b18a] px-4 py-2 text-[10px] font-extrabold text-[#0f1711] uppercase tracking-wider hover:bg-[#b5c99a] transition"
            >
              Launch Terminal
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative py-20 border-b border-[#243e30]/80 bg-gradient-to-b from-[#112017]/20 to-[#070b09]">
        <div className="mx-auto max-w-4xl px-6 text-center">
          <span className="rounded-full border border-[#a3b18a]/30 bg-[#a3b18a]/10 px-3.5 py-1 text-[9px] font-bold uppercase text-[#a3b18a] tracking-widest font-mono">
            Technical Breakthrough
          </span>
          <h1 className="mt-5 font-serif text-3xl sm:text-4xl lg:text-5xl font-normal text-white uppercase tracking-wider leading-tight">
            The Confluence Engine <br />
            <span className="text-[#a3b18a] italic font-sans lowercase">and</span> Indicator Blueprint
          </h1>
          <p className="mt-6 text-xs sm:text-sm text-[#adc1b1] leading-relaxed max-w-2xl mx-auto">
            Traditional charting tools isolate parameters, forcing traders to manually track crossovers. 
            Sentio Trade evaluates multi-indicator math on live websocket feeds, alerting you only when 
            a configuration of signals overlaps. Here is how it functions under the hood.
          </p>
          <p className="mt-4 text-[11px] leading-relaxed text-[#adc1b1]/85 border-t border-[#243e30]/80 pt-4 max-w-2xl mx-auto italic">
            Disclaimer: Sentio Trade is not a advisory signal tool. We do not distribute preset buy/sell advice. 
            This platform requires users to possess active technical analysis skills. You perform your own analysis, 
            determine where rules are valid, and code them into the dashboard. Sentio Trade acts strictly as your automated market monitor.
          </p>
        </div>
      </section>

      {/* Section: Why Your Trading Setups Need Sentio Trade */}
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

      {/* Section 1: Multi-Timeframe Strategy */}
      <section className="py-20 border-b border-[#243e30]/80">
        <div className="mx-auto max-w-5xl px-6">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-12 items-center">
            
            <div className="lg:col-span-2 space-y-4">
              <h2 className="font-serif text-2xl font-bold text-white uppercase tracking-wider">
                Multi-Timeframe <br />
                Strategy Blueprint
              </h2>
              <p className="text-xs sm:text-sm leading-relaxed text-[#adc1b1]">
                Timeframe selection determines signal resolution. Sentio Trade operates 
                concurrently across 6 separate periods, allowing you to combine structural filters 
                with entry triggers.
              </p>
            </div>

            <div className="lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="border border-[#243e30] bg-[#112017]/25 p-5 rounded-xl">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#a3b18a] font-mono block mb-2">
                  Macro Filters (1d, 4h, 1h)
                </span>
                <p className="text-xs leading-relaxed text-[#adc1b1]">
                  Used to establish market structural bias. An EMA crossover or price channel breakout 
                  on the 1-hour or 4-hour chart determines the primary trend, telling you whether 
                  to look for buying or selling opportunities.
                </p>
              </div>

              <div className="border border-[#243e30] bg-[#112017]/25 p-5 rounded-xl">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#a3b18a] font-mono block mb-2">
                  Micro Triggers (15m, 5m, 1m)
                </span>
                <p className="text-xs leading-relaxed text-[#adc1b1]">
                  Pinpoint exact trade execution bounds. While the macro trend filters direction, 
                  micro triggers alert you of local oversold dip coordinates or instant momentum shifts, 
                  slashing your initial entry drawdown.
                </p>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Section 2: Indicator Deep Dive */}
      <section className="py-20 border-b border-[#243e30]/80">
        <div className="mx-auto max-w-5xl px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="font-serif text-2xl sm:text-3xl font-normal text-white uppercase tracking-wider">
              Indicator Mechanics
            </h2>
            <p className="text-xs text-[#adc1b1] mt-2">
              Understanding the math behind parameters to capture trends and avoid traps.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* EMA Card */}
            <div className="border border-[#243e30] bg-[#112017]/30 p-6 rounded-2xl space-y-4">
              <div className="flex justify-between items-start">
                <h3 className="text-sm font-serif font-extrabold text-white uppercase tracking-wider">
                  Exponential Moving Average (EMA)
                </h3>
                <span className="text-[9px] font-mono border border-[#a3b18a]/30 bg-[#a3b18a]/10 px-2 py-0.5 rounded text-[#a3b18a] uppercase font-bold">Trend Filter</span>
              </div>
              <p className="text-xs leading-relaxed text-[#adc1b1]">
                Unlike simple averages, EMAs weight recent price actions more heavily, rendering them more responsive 
                to trend shifts. A golden cross (short-term 20 EMA crossing above the 50 EMA) signals emerging upward momentum.
              </p>
              <div className="grid grid-cols-2 gap-4 border-t border-[#243e30]/60 pt-4 text-[11px]">
                <div>
                  <span className="text-emerald-400 block font-bold uppercase mb-0.5 font-mono">Make Money</span>
                  Riding early trend breakouts before standard moving averages trigger, catching the bulk of a bull cycle.
                </div>
                <div>
                  <span className="text-sky-400 block font-bold uppercase mb-0.5 font-mono">Save Money</span>
                  Avoiding buys during a bearish cross. If EMA20 is below EMA50, the trend is down; buying is barred.
                </div>
              </div>
            </div>

            {/* RSI Card */}
            <div className="border border-[#243e30] bg-[#112017]/30 p-6 rounded-2xl space-y-4">
              <div className="flex justify-between items-start">
                <h3 className="text-sm font-serif font-extrabold text-white uppercase tracking-wider">
                  Relative Strength Index (RSI)
                </h3>
                <span className="text-[9px] font-mono border border-[#a3b18a]/30 bg-[#a3b18a]/10 px-2 py-0.5 rounded text-[#a3b18a] uppercase font-bold">Momentum</span>
              </div>
              <p className="text-xs leading-relaxed text-[#adc1b1]">
                A momentum oscillator measuring the speed and change of price moves between 0 and 100. Values above 70 
                indicate overbought conditions, while values below 30 suggest oversold coordinates.
              </p>
              <div className="grid grid-cols-2 gap-4 border-t border-[#243e30]/60 pt-4 text-[11px]">
                <div>
                  <span className="text-emerald-400 block font-bold uppercase mb-0.5 font-mono">Make Money</span>
                  Spotting local bottoms on oversold dips (e.g., RSI drops below 30 and starts curling upward).
                </div>
                <div>
                  <span className="text-sky-400 block font-bold uppercase mb-0.5 font-mono">Save Money</span>
                  Preventing FOMO buys when RSI is above 75, which typically signals immediate profit-taking pullbacks.
                </div>
              </div>
            </div>

            {/* Bollinger Bands */}
            <div className="border border-[#243e30] bg-[#112017]/30 p-6 rounded-2xl space-y-4">
              <div className="flex justify-between items-start">
                <h3 className="text-sm font-serif font-extrabold text-white uppercase tracking-wider">
                  Bollinger Bands (BB)
                </h3>
                <span className="text-[9px] font-mono border border-[#a3b18a]/30 bg-[#a3b18a]/10 px-2 py-0.5 rounded text-[#a3b18a] uppercase font-bold">Volatility</span>
              </div>
              <p className="text-xs leading-relaxed text-[#adc1b1]">
                Volatility bands placed above and below a 20-period simple moving average. The band width is determined 
                by standard deviations, automatically expanding during volatility spikes and contracting during squeezes.
              </p>
              <div className="grid grid-cols-2 gap-4 border-t border-[#243e30]/60 pt-4 text-[11px]">
                <div>
                  <span className="text-emerald-400 block font-bold uppercase mb-0.5 font-mono">Make Money</span>
                  Entering trades during standard volatility squeezes followed by a breakout candle passing the upper band limit.
                </div>
                <div>
                  <span className="text-sky-400 block font-bold uppercase mb-0.5 font-mono">Save Money</span>
                  Exiting long setups immediately if the price closes below the lower band, indicating a bearish breakdown.
                </div>
              </div>
            </div>

            {/* MACD */}
            <div className="border border-[#243e30] bg-[#112017]/30 p-6 rounded-2xl space-y-4">
              <div className="flex justify-between items-start">
                <h3 className="text-sm font-serif font-extrabold text-white uppercase tracking-wider">
                  MACD Oscillator
                </h3>
                <span className="text-[9px] font-mono border border-[#a3b18a]/30 bg-[#a3b18a]/10 px-2 py-0.5 rounded text-[#a3b18a] uppercase font-bold">Reversals</span>
              </div>
              <p className="text-xs leading-relaxed text-[#adc1b1]">
                Computes the difference between 12-day and 26-day EMAs. A 9-day EMA acts as the "Signal Line." 
                Crossovers between the MACD and Signal line reflect accelerating momentum shifts.
              </p>
              <div className="grid grid-cols-2 gap-4 border-t border-[#243e30]/60 pt-4 text-[11px]">
                <div>
                  <span className="text-emerald-400 block font-bold uppercase mb-0.5 font-mono">Make Money</span>
                  Entering as the MACD line crosses above the Signal line, indicating momentum is shifting to the bulls.
                </div>
                <div>
                  <span className="text-sky-400 block font-bold uppercase mb-0.5 font-mono">Save Money</span>
                  Spotting a bearish crossover early, letting you lock in profits before the major drop occurs.
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Section 3: Confluence Advantage */}
      <section className="py-20 bg-gradient-to-t from-[#112017]/10 to-[#070b09]">
        <div className="mx-auto max-w-4xl px-6 text-center space-y-8">
          <h2 className="font-serif text-2xl sm:text-3xl font-normal text-white uppercase tracking-wider">
            The Confluence Advantage
          </h2>
          <p className="text-xs sm:text-sm leading-relaxed text-[#adc1b1] max-w-2xl mx-auto">
            Relying on a single indicator creates &quot;false positives&quot; (trading noise). For example, RSI 
            can remain oversold for weeks during a severe bear market. 
            <br /><br />
            <strong className="text-white font-bold">Confluence</strong> resolves this. By requiring multiple independent parameters to match simultaneously 
            (e.g., RSI is oversold <strong className="text-[#a3b18a] font-bold">AND</strong> price is inside a major support zone <strong className="text-[#a3b18a] font-bold">AND</strong> MACD has crossed upward), 
            you filter out over 90% of bad signals. Sentio Trade automates this check 24/7, keeping your emotional bias completely out of play.
          </p>
          <div className="pt-4">
            <Link
              href="/dashboard"
              className="inline-block rounded-full bg-[#a3b18a] px-8 py-3.5 text-xs font-bold uppercase tracking-wider text-[#0f1711] hover:bg-[#b5c99a] transition hover:scale-[1.01]"
            >
              Build your first rule
            </Link>
          </div>
        </div>
      </section>

      {/* Clean Footer */}
      <footer className="border-t border-[#243e30] py-8 text-center text-[10px] text-[#adc1b1]/40 bg-[#070b09]">
        <div className="mx-auto max-w-7xl px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Logo className="h-6 w-6" />
            <span>&copy; {new Date().getFullYear()} Sentio Trade. All rights reserved.</span>
          </div>
          <div className="flex gap-4">
            <Link href="/" className="hover:text-white transition">Home</Link>
            <Link href="/dashboard" className="hover:text-white transition">Dashboard</Link>
          </div>
        </div>
      </footer>

    </div>
  );
}
