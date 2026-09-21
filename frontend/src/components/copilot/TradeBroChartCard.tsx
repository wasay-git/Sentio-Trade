// ============================================================================
// SENTIO TRADE — TRADE BRO INTERACTIVE CHART CARD
// Renders live candlestick chart powered by TradingView lightweight-charts (v5)
// with Trade Bro's marked structural key levels, invalidation, targets, & sweeps.
// ============================================================================

"use client";

import { useEffect, useRef, useState } from "react";
import {
  createChart,
  CandlestickSeries,
  ColorType,
  LineStyle,
  type IChartApi,
  type ISeriesApi,
} from "lightweight-charts";
import { api } from "@/lib/api";
import type { ChartAnalysisData, ChartKeyLevel } from "@/lib/types";

interface TradeBroChartCardProps {
  analysis: ChartAnalysisData;
}

export function TradeBroChartCard({ analysis }: TradeBroChartCardProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);

  const [timeframe, setTimeframe] = useState(analysis.timeframe || "15m");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [latestPrice, setLatestPrice] = useState<number | null>(null);

  // Fetch klines and render chart
  useEffect(() => {
    let isCancelled = false;
    const container = containerRef.current;
    if (!container) return;

    // Clean up previous chart instance
    if (chartRef.current) {
      chartRef.current.remove();
      chartRef.current = null;
      seriesRef.current = null;
    }

    const height = isExpanded ? 400 : 250;

    const chart = createChart(container, {
      width: container.clientWidth || 500,
      height,
      layout: {
        background: { type: ColorType.Solid, color: "#090d16" },
        textColor: "#94a3b8",
        fontSize: 11,
      },
      grid: {
        vertLines: { color: "rgba(255, 255, 255, 0.04)" },
        horzLines: { color: "rgba(255, 255, 255, 0.04)" },
      },
      crosshair: {
        vertLine: { color: "rgba(99, 102, 241, 0.5)", width: 1, style: LineStyle.Dashed },
        horzLine: { color: "rgba(99, 102, 241, 0.5)", width: 1, style: LineStyle.Dashed },
      },
      timeScale: {
        borderColor: "rgba(255, 255, 255, 0.08)",
        timeVisible: true,
        secondsVisible: false,
      },
      rightPriceScale: {
        borderColor: "rgba(255, 255, 255, 0.08)",
        autoScale: true,
      },
    });

    chartRef.current = chart;

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: "#10b981",
      downColor: "#f43f5e",
      borderVisible: false,
      wickUpColor: "#10b981",
      wickDownColor: "#f43f5e",
      autoscaleInfoProvider: (original: any) => {
        const res = original();
        if (!res || !analysis.keyLevels || analysis.keyLevels.length === 0) return res;
        let minPrice = res.priceRange.minValue;
        let maxPrice = res.priceRange.maxValue;
        for (const lvl of analysis.keyLevels) {
          if (typeof lvl.price === "number" && !isNaN(lvl.price) && lvl.price > 0) {
            minPrice = Math.min(minPrice, lvl.price);
            maxPrice = Math.max(maxPrice, lvl.price);
          }
        }
        const padding = (maxPrice - minPrice) * 0.05;
        return {
          priceRange: {
            minValue: minPrice - padding,
            maxValue: maxPrice + padding,
          },
        };
      },
    });

    seriesRef.current = candleSeries;

    // Load kline data
    async function loadKlines() {
      try {
        setIsLoading(true);
        setError(null);
        const data = await api.getCopilotKlines(analysis.symbol, timeframe, 100);

        if (isCancelled || !data || data.length === 0) return;

        candleSeries.setData(data as any);
        const last = data[data.length - 1];
        if (last) setLatestPrice(last.close);

        // Plot Trade Bro's marked levels
        if (analysis.keyLevels && analysis.keyLevels.length > 0) {
          analysis.keyLevels.forEach((level) => {
            const lineColor = getLevelColor(level);
            candleSeries.createPriceLine({
              price: level.price,
              color: lineColor,
              lineWidth: 2,
              lineStyle: LineStyle.Dashed,
              axisLabelVisible: true,
              title: `${level.label} ($${level.price.toLocaleString()})`,
            });
          });
        }

        chart.timeScale().fitContent();
      } catch (err: any) {
        if (!isCancelled) {
          console.warn("[ChartCard] Failed to load klines:", err.message);
          setError("Live exchange feed unavailable");
        }
      } finally {
        if (!isCancelled) setIsLoading(false);
      }
    }

    loadKlines();

    // Auto-resize on container width change
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect && chartRef.current) {
          chartRef.current.applyOptions({
            width: entry.contentRect.width,
          });
        }
      }
    });

    resizeObserver.observe(container);

    return () => {
      isCancelled = true;
      resizeObserver.disconnect();
      if (chartRef.current) {
        chartRef.current.remove();
        chartRef.current = null;
      }
    };
  }, [analysis.symbol, timeframe, isExpanded, analysis.keyLevels]);

  const getLevelColor = (level: ChartKeyLevel) => {
    if (level.color) return level.color;
    switch (level.type) {
      case "STOP_LOSS":
        return "#ef4444";
      case "TARGET":
        return "#10b981";
      case "SWEEP_LEVEL":
        return "#f59e0b";
      case "LOCAL_SUPPORT":
      case "SUPPORT":
        return "#06b6d4";
      case "LOCAL_RESISTANCE":
      case "RESISTANCE":
        return "#f43f5e";
      case "ENTRY":
        return "#6366f1";
      case "ABCD_POINT_A":
      case "ABCD_POINT_B":
      case "ABCD_POINT_C":
        return "#0ea5e9";
      case "ABCD_POINT_D":
        return "#10b981";
      case "FVG_TOP":
      case "FVG_BOTTOM":
        return "#a855f7";
      case "GOLDEN_POCKET":
        return "#eab308";
      case "FIBONACCI":
        return "#06b6d4";
      case "LIQUIDITY_BSL":
      case "LIQUIDITY_SSL":
        return "#f59e0b";
      default:
        return "#94a3b8";
    }
  };

  const getBiasBadge = () => {
    switch (analysis.bias) {
      case "BULLISH":
        return "bg-emerald-500/10 text-emerald-400 border-emerald-500/30";
      case "BEARISH":
        return "bg-rose-500/10 text-rose-400 border-rose-500/30";
      default:
        return "bg-slate-500/10 text-slate-300 border-slate-500/30";
    }
  };

  return (
    <div className="mt-3 rounded-xl border border-indigo-500/30 bg-slate-950/90 shadow-xl overflow-hidden backdrop-blur-md">
      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between border-b border-white/[0.08] bg-slate-900/80 px-3.5 py-2">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5">
            <span className="font-mono font-bold text-xs text-white">{analysis.symbol}</span>
            {latestPrice && (
              <span className="font-mono text-[11px] text-slate-300">
                ${latestPrice.toLocaleString("en-US", { minimumFractionDigits: 2 })}
              </span>
            )}
          </div>
          {analysis.bias && (
            <span
              className={`rounded border px-1.5 py-0.2 text-[9px] font-bold uppercase tracking-wider ${getBiasBadge()}`}
            >
              {analysis.bias}
            </span>
          )}
          <span className="rounded bg-indigo-500/20 border border-indigo-400/30 px-1.5 py-0.2 text-[9px] font-semibold text-indigo-300">
            Trade Bro Marked Chart
          </span>
        </div>

        {/* Controls: Timeframes & Expand */}
        <div className="flex items-center gap-1.5 mt-1 sm:mt-0">
          <div className="flex rounded-lg bg-black/40 p-0.5 border border-white/[0.06]">
            {["5m", "15m", "1h", "4h"].map((tf) => (
              <button
                key={tf}
                onClick={() => setTimeframe(tf)}
                className={`rounded px-2 py-0.5 text-[10px] font-medium transition ${
                  timeframe === tf
                    ? "bg-indigo-600 text-white shadow"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="rounded-lg border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[10px] text-slate-300 hover:bg-white/[0.1] hover:text-white transition"
            title={isExpanded ? "Collapse height" : "Expand chart"}
          >
            {isExpanded ? "Compact" : "Expand"}
          </button>
        </div>
      </div>

      {/* ── Interactive Canvas Container ────────────────────────────────────── */}
      <div className="relative w-full">
        {isLoading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs">
            <div className="flex items-center gap-2 text-xs text-indigo-300">
              <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-indigo-400 border-t-transparent" />
              <span>Plotting live candles & marked levels...</span>
            </div>
          </div>
        )}

        {error && (
          <div className="absolute top-2 right-2 z-10 rounded bg-amber-500/20 border border-amber-500/30 px-2 py-1 text-[10px] text-amber-300">
            {error}
          </div>
        )}

        <div ref={containerRef} className="w-full" />
      </div>

      {/* ── Key Levels Legend Bar ───────────────────────────────────────────── */}
      {analysis.keyLevels && analysis.keyLevels.length > 0 && (
        <div className="border-t border-white/[0.06] bg-slate-950/60 px-3.5 py-2">
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span className="text-[10px] uppercase font-bold text-slate-500">Plotted Levels:</span>
            {analysis.keyLevels.map((lvl, idx) => (
              <span
                key={idx}
                className="flex items-center gap-1.5 rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 font-mono text-[10px] text-slate-200"
              >
                <span
                  className="h-2 w-2 rounded-full inline-block"
                  style={{ backgroundColor: getLevelColor(lvl) }}
                />
                <span className="text-slate-400">{lvl.label}:</span>
                <span className="font-bold text-white">${lvl.price.toLocaleString()}</span>
              </span>
            ))}
          </div>

          {analysis.summary && (
            <p className="mt-1.5 text-[11px] italic text-indigo-200/90 leading-snug">
              &ldquo;{analysis.summary}&rdquo;
            </p>
          )}
        </div>
      )}
    </div>
  );
}
