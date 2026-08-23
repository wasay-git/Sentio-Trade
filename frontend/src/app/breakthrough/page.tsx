// ============================================================================
// SENTIO TRADE — TECHNICAL BREAKTHROUGH & ALL 18 INDICATORS GUIDE
// ============================================================================

"use client";

import { useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/layout/Logo";

interface IndicatorDetail {
  id: string;
  name: string;
  category: string;
  tag: string;
  description: string;
  makeMoney: string;
  saveMoney: string;
  mathExplanation: string;
}

const CATEGORIES = [
  { id: "oscillators", label: "Oscillators & Momentum" },
  { id: "trend", label: "Trend & Averages" },
  { id: "volatility", label: "Volatility & Price" },
  { id: "volume", label: "Volume Analysis" },
];

const INDICATORS: IndicatorDetail[] = [
  {
    id: "price",
    name: "Price Thresholds",
    category: "volatility",
    tag: "Price Levels",
    description: "Evaluates the asset's current market spot price against hard numerical bounds or zones.",
    makeMoney: "Buy breakouts above historical resistance limits when volume supports the move.",
    saveMoney: "Exit long setups instantly if the price cracks below key support coordinates.",
    mathExplanation: "Calculates whether Spot Price >= threshold or Spot Price <= threshold in real-time."
  },
  {
    id: "volume",
    name: "Volume Surge",
    category: "volume",
    tag: "Market Activity",
    description: "Compares current transaction volume against its 20-period simple moving average to measure trading intensity.",
    makeMoney: "Confirm momentum when a price breakout is backed by a volume multiplier > 2.0x.",
    saveMoney: "Avoid catching falling wicks if a dump occurs on a massive volume surge (panic capitulation).",
    mathExplanation: "Volume Surge = Current Volume / SMA(Volume, 20). Spikes > 1.5x denote anomalous activity."
  },
  {
    id: "rsi",
    name: "Relative Strength Index (RSI)",
    category: "oscillators",
    tag: "Momentum",
    description: "A famous velocity oscillator measuring the speed and scale of recent price changes on a scale of 0 to 100.",
    makeMoney: "Look for bullish reversals when the RSI falls below 30 (oversold) and begins to curve upwards.",
    saveMoney: "Restrain from entering FOMO longs if the RSI climbs above 70 (overbought), indicating correction risk.",
    mathExplanation: "RSI = 100 - (100 / (1 + RS)), where RS = Average Gain / Average Loss over 14 periods."
  },
  {
    id: "ema",
    name: "Exponential Moving Average (EMA)",
    category: "trend",
    tag: "Weighted Trend",
    description: "A moving average that applies more weight to recent price data, making it highly responsive to trend pivots.",
    makeMoney: "Ride a bullish trend when the fast EMA (e.g. 20) crosses above the slow EMA (e.g. 50) (Golden Cross).",
    saveMoney: "Avoid buying or hold cash when the 20 EMA trades below the 50 EMA, signaling a macro downtrend.",
    mathExplanation: "EMA_t = (Price_t * (2 / (N + 1))) + EMA_{t-1} * (1 - (2 / (N + 1)))."
  },
  {
    id: "macd",
    name: "MACD Momentum Crossover",
    category: "oscillators",
    tag: "Trend Power",
    description: "Computes the divergence between two exponential moving averages to measure shifting momentum waves.",
    makeMoney: "Enter buy trades when the MACD line crosses above the Signal line below the zero axis.",
    saveMoney: "Lock in profits or exit when the MACD line crosses below the Signal line, showing bull exhaustion.",
    mathExplanation: "MACD Line = EMA(12) - EMA(26). Signal Line = EMA(MACD Line, 9). Histogram = MACD - Signal."
  },
  {
    id: "bb",
    name: "Bollinger Bands Breakout",
    category: "volatility",
    tag: "Standard Deviation",
    description: "Measures statistical volatility by plotting bands at standard deviation offsets above and below a central average.",
    makeMoney: "Enter breakout trades when bands tighten (squeeze) and price closes outside the Upper Band.",
    saveMoney: "Exit immediately if price breaks below the Lower Band, indicating a strong downward expansion.",
    mathExplanation: "Upper/Lower Bands = 20 SMA +/- (2 * Standard Deviation of closing price)."
  },
  {
    id: "sma",
    name: "Simple Moving Average (SMA)",
    category: "trend",
    tag: "Baseline Trend",
    description: "The arithmetic mean of asset closing prices over N periods, smoothing out noise to establish general trend direction.",
    makeMoney: "Buy when price rebounds off a key historical simple moving average like the 200 SMA on daily charts.",
    saveMoney: "Protect capital by avoiding buys when price remains pinned below the descending 50 SMA.",
    mathExplanation: "SMA = (Price_1 + Price_2 + ... + Price_N) / N."
  },
  {
    id: "stoch",
    name: "Stochastic Oscillator",
    category: "oscillators",
    tag: "Price Range",
    description: "Compares a closing price to its price range over a given time span to locate overbought and oversold regions.",
    makeMoney: "Buy when the fast %K line crosses above the slow %D line while both are under the 20 oversold boundary.",
    saveMoney: "Sell or hedge when %K crosses below %D while floating above the 80 overbought boundary.",
    mathExplanation: "%K = 100 * (Current Close - Lowest Low) / (Highest High - Lowest Low). %D = 3-period SMA of %K."
  },
  {
    id: "cci",
    name: "Commodity Channel Index (CCI)",
    category: "oscillators",
    tag: "Cyclical Trend",
    description: "An oscillator measuring the current price level relative to an average price level over a given period.",
    makeMoney: "Buy when the CCI crosses back above the -100 line, signaling a strong recovery from cyclical lows.",
    saveMoney: "Take profits when the CCI line crosses back down below the +100 line, showing cycle exhaustion.",
    mathExplanation: "CCI = (Typical Price - 20 SMA of Typical Price) / (0.015 * Mean Absolute Deviation)."
  },
  {
    id: "adx",
    name: "Average Directional Index (ADX)",
    category: "oscillators",
    tag: "Trend Strength",
    description: "Measures the overall strength of a market trend from 0 to 100, regardless of the trend's upward or downward direction.",
    makeMoney: "Look for high-probability setups when ADX rises above 25, confirming a strong, tradable trend.",
    saveMoney: "Avoid trading breakout strategies when ADX is below 20, as the market is likely ranging sideways.",
    mathExplanation: "Derived from the smoothed averages of +DI and -DI. Trend strength is independent of direction."
  },
  {
    id: "ao",
    name: "Awesome Oscillator (AO)",
    category: "oscillators",
    tag: "Momentum Shifts",
    description: "Reflects market momentum by calculating the difference between a 5-period and a 34-period simple average.",
    makeMoney: "Buy when the histogram bars cross above the zero line, confirming bullish momentum is accelerating.",
    saveMoney: "Hedge positions when the histogram bars cross below the zero line, indicating sellers are taking control.",
    mathExplanation: "AO = SMA(Median Price, 5) - SMA(Median Price, 34). Median Price = (High + Low) / 2."
  },
  {
    id: "mom",
    name: "Momentum Indicator",
    category: "oscillators",
    tag: "Rate of Change",
    description: "Measures the rate of change of price movements by comparing the current close to a historical close N periods ago.",
    makeMoney: "Go long when the momentum line crosses above the zero baseline on high volume.",
    saveMoney: "Sell when the momentum line drops below the zero baseline, indicating a breakdown in price velocity.",
    mathExplanation: "Momentum = Close_t - Close_{t-N}. Demonstrates speed of price change."
  },
  {
    id: "stochrsi",
    name: "Stochastic RSI",
    category: "oscillators",
    tag: "Double Momentum",
    description: "Applies the Stochastic oscillator formula directly to RSI values, creating an ultra-sensitive momentum guide.",
    makeMoney: "Capture quick reversals when Stochastic RSI lines cross upward out of the extreme oversold zone (< 0.20).",
    saveMoney: "Avoid late entries when Stochastic RSI lines are flatlined in the overbought zone (> 0.80).",
    mathExplanation: "StochRSI = (RSI - Min(RSI)) / (Max(RSI) - Min(RSI)) calculated over a 14-period window."
  },
  {
    id: "williams",
    name: "Williams Percent Range (%R)",
    category: "oscillators",
    tag: "Peak Momentum",
    description: "A dynamic momentum indicator that scales between 0 and -100, useful for identifying short-term overbought/oversold levels.",
    makeMoney: "Buy when %R crosses upward past -80, indicating buying pressure is recovering from local extremes.",
    saveMoney: "Sell or exit when %R falls below -20, indicating price has topped out and sellers are taking over.",
    mathExplanation: "%R = (Highest High - Close) / (Highest High - Lowest Low) * -100."
  },
  {
    id: "uo",
    name: "Ultimate Oscillator (UO)",
    category: "oscillators",
    tag: "Multi-Timeframe",
    description: "Combines buying pressure across three separate time cycles (7, 14, and 28 periods) to reduce false divergence signals.",
    makeMoney: "Go long when a bullish divergence forms (price prints lower lows while UO prints higher lows) below 30.",
    saveMoney: "Hedge when a bearish divergence forms (price prints higher highs while UO prints lower highs) above 70.",
    mathExplanation: "A weighted average of three oscillators measuring buying pressure relative to true range."
  },
  {
    id: "ichimoku",
    name: "Ichimoku Cloud (Kijun-Sen)",
    category: "trend",
    tag: "Cloud Support",
    description: "Evaluates trend direction and support lines. The Kijun-Sen (Base Line) acts as a key indicator of trend shifts.",
    makeMoney: "Buy when the spot price crosses above the Kijun-Sen while price trades above the overall Cloud.",
    saveMoney: "Exit long trades immediately if the price breaks below the Kijun-Sen line, signaling a trend breakdown.",
    mathExplanation: "Kijun-Sen (Base Line) = (Highest High + Lowest Low) / 2 calculated over the last 26 periods."
  },
  {
    id: "vwma",
    name: "Volume Weighted Moving Average",
    category: "trend",
    tag: "Volume Filtered",
    description: "A moving average that weights price action by trading volume, emphasizing price points with high market liquidity.",
    makeMoney: "Enter long setups when price rises and holds above a rising VWMA, confirming strong institutional buying.",
    saveMoney: "Hedge or exit when price slips below the VWMA on high volume, indicating major distribution.",
    mathExplanation: "VWMA = Sum(Price * Volume) / Sum(Volume) over N periods (default 20)."
  },
  {
    id: "hma",
    name: "Hull Moving Average (HMA)",
    category: "trend",
    tag: "Zero-Lag Average",
    description: "An extremely fast and smooth moving average that eliminates lag using weighted regression and square-root periods.",
    makeMoney: "Buy early breakouts as soon as the HMA curves upward and price crosses above it.",
    saveMoney: "Protect capital by exiting positions when the HMA curves downward, signaling an immediate trend reversal.",
    mathExplanation: "HMA = WMA(2 * WMA(Price, N/2) - WMA(Price, N), Sqrt(N))."
  }
];

export default function BreakthroughPage() {
  const [activeCategory, setActiveCategory] = useState<string>("oscillators");
  const [activeIndicator, setActiveIndicator] = useState<string>("rsi");

  const filteredIndicators = INDICATORS.filter(ind => ind.category === activeCategory);
  const selectedIndDetail = INDICATORS.find(ind => ind.id === activeIndicator) || INDICATORS[0];

  return (
    <div className="min-h-screen bg-[#030712] text-[#cbd5e1] font-sans antialiased overflow-x-hidden selection:bg-indigo-500/30 selection:text-indigo-400">
      
      {/* Smooth premium ambient gradient background */}
      <div className="absolute inset-0 bg-gradient-to-b from-indigo-950/20 via-transparent to-transparent pointer-events-none" />

      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-slate-800/80 bg-[#030712]/95 px-6 py-4 backdrop-blur">
        <div className="mx-auto max-w-7xl flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <Logo className="h-9 w-9" />
            <div>
              <h1 className="text-md font-serif font-black text-white leading-none">Sentio Trade</h1>
              <span className="text-[9px] font-bold text-indigo-400 tracking-widest uppercase font-mono">QUANTUM CORE</span>
            </div>
          </Link>

          <div className="flex items-center gap-4">
            <Link 
              href="/"
              className="text-[11px] font-bold text-slate-300 hover:text-white uppercase tracking-wider transition"
            >
              Home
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
      <section className="relative mx-auto max-w-7xl px-6 pt-16 pb-12 text-center border-b border-slate-800/80">
        <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-[9px] font-bold uppercase text-indigo-400 tracking-widest font-mono">
          Indicator Blueprint
        </span>
        <h2 className="mx-auto max-w-4xl text-3xl sm:text-4xl lg:text-5xl font-serif font-normal tracking-tight text-white leading-[1.2] mb-4 mt-6">
          The Technical Breakthrough <br />
          <span className="text-indigo-400 italic">
            Confluence Engine Specifications
          </span>
        </h2>

        <p className="mx-auto max-w-2xl text-xs text-slate-400 leading-relaxed mb-6 font-sans">
          Sentio Trade processes tick-by-tick Binance web-socket streams in real-time, calculating 18 advanced indicators across multiple concurrent timeframes. Below is the technical breakdown of each tool configured in the confluence builder.
        </p>
      </section>

      {/* Main Interactive Guide */}
      <section className="py-12 mx-auto max-w-7xl px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Navigation: Categories and Indicator Lists */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Category Tabs */}
            <div className="flex flex-wrap gap-1.5 p-1 bg-slate-900/60 border border-slate-800 rounded-xl">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => {
                    setActiveCategory(cat.id);
                    // Automatically set first indicator of new category as active
                    const firstInd = INDICATORS.find(ind => ind.category === cat.id);
                    if (firstInd) setActiveIndicator(firstInd.id);
                  }}
                  className={`flex-1 min-w-[120px] text-[10px] font-bold uppercase tracking-wider py-2 rounded-lg transition-all ${
                    activeCategory === cat.id
                      ? "bg-indigo-600 text-white shadow-md"
                      : "text-slate-400 hover:text-white hover:bg-white/[0.02]"
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Indicators List for Active Category */}
            <div className="border border-slate-800 bg-slate-900/30 rounded-2xl p-4 space-y-2 max-h-[480px] overflow-y-auto">
              <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest font-mono block mb-2 px-1">
                Indicators in category:
              </span>
              {filteredIndicators.map((ind) => (
                <button
                  key={ind.id}
                  onClick={() => setActiveIndicator(ind.id)}
                  className={`w-full flex items-center justify-between p-3 rounded-xl border text-left transition-all ${
                    activeIndicator === ind.id
                      ? "border-indigo-500 bg-indigo-500/[0.08] text-white"
                      : "border-slate-800 bg-slate-950/40 text-slate-400 hover:border-slate-700 hover:text-white"
                  }`}
                >
                  <span className="text-xs font-bold font-sans">{ind.name}</span>
                  <span className="text-[8px] font-mono border border-white/10 px-1.5 py-0.5 rounded uppercase tracking-wider text-slate-500 bg-white/[0.02]">
                    {ind.tag}
                  </span>
                </button>
              ))}
            </div>

          </div>

          {/* Right Detail Display Area */}
          <div className="lg:col-span-8">
            <div className="border border-slate-800 bg-slate-900/90 rounded-3xl p-6 md:p-8 space-y-6 shadow-xl">
              
              {/* Heading */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-800 pb-5 gap-3">
                <div>
                  <span className="rounded bg-indigo-500/10 border border-indigo-500/25 px-2.5 py-1 text-[9px] font-black uppercase text-indigo-400 tracking-widest font-mono">
                    {CATEGORIES.find(c => c.id === selectedIndDetail.category)?.label}
                  </span>
                  <h3 className="text-2xl font-serif font-normal text-white uppercase tracking-wider mt-2.5">
                    {selectedIndDetail.name}
                  </h3>
                </div>
                <div className="text-xs text-slate-500 font-mono italic">
                  ID: {selectedIndDetail.id.toUpperCase()}_ENGINE
                </div>
              </div>

              {/* Description */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">Indicator Description</h4>
                <p className="text-xs md:text-sm leading-relaxed text-slate-300">
                  {selectedIndDetail.description}
                </p>
              </div>

              {/* Math / Under the Hood */}
              <div className="bg-slate-950/60 rounded-xl border border-slate-800 p-4 space-y-1.5 font-mono">
                <h4 className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">Under the Hood / Formula</h4>
                <p className="text-[11px] leading-relaxed text-slate-400">
                  {selectedIndDetail.mathExplanation}
                </p>
              </div>

              {/* Strategies Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-800/80 pt-6">
                
                {/* Bullish Strategy */}
                <div className="border border-emerald-500/20 bg-emerald-500/[0.02] p-5 rounded-2xl space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-bold">▲</span>
                    <h4 className="text-xs font-bold uppercase text-emerald-400 tracking-wide font-sans">Make Money (Bullish Trigger)</h4>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-300">
                    {selectedIndDetail.makeMoney}
                  </p>
                </div>

                {/* Bearish Strategy */}
                <div className="border border-rose-500/20 bg-rose-500/[0.02] p-5 rounded-2xl space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-rose-500/10 text-rose-400 text-xs font-bold">▼</span>
                    <h4 className="text-xs font-bold uppercase text-rose-400 tracking-wide font-sans">Save Money (Bearish Signal)</h4>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-300">
                    {selectedIndDetail.saveMoney}
                  </p>
                </div>

              </div>

            </div>
          </div>

        </div>
      </section>

      {/* Section 3: Confluence Advantage */}
      <section className="py-20 bg-slate-950/40 border-t border-slate-800/80">
        <div className="mx-auto max-w-4xl px-6 text-center space-y-8">
          <h2 className="font-serif text-2xl sm:text-3xl font-normal text-white uppercase tracking-wider">
            The Confluence Advantage
          </h2>
          <p className="text-xs sm:text-sm leading-relaxed text-slate-300 max-w-2xl mx-auto">
            Relying on a single indicator creates market noise. For example, RSI can remain oversold for weeks during a severe bear market. 
            <br /><br />
            <strong>Confluence</strong> solves this. By requiring multiple independent parameters to match simultaneously (e.g. RSI is oversold <strong>AND</strong> price is inside a major support zone <strong>AND</strong> MACD has crossed upward), you filter out over 90% of false signals.
          </p>
          <div className="pt-4">
            <Link
              href="/dashboard"
              className="inline-block rounded-full bg-indigo-600 px-8 py-3.5 text-xs font-bold uppercase tracking-wider text-white hover:bg-indigo-500 transition hover:scale-[1.01]"
            >
              Build your first rule
            </Link>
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
