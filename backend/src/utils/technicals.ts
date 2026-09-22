// ============================================================================
// SENTIO TRADE — TECHNICAL INDICATORS UTILITY
// Pure calculation functions for RSI, EMA, SMA, Volume Analysis
// ============================================================================

import {
  Stochastic,
  CCI,
  ADX,
  AwesomeOscillator,
  StochasticRSI,
  WilliamsR,
  IchimokuCloud,
  WMA
} from 'technicalindicators';

/**
 * Calculate Relative Strength Index (RSI) using Wilder's smoothed moving average (TradingView/Binance standard).
 */
export function calculateRSI(prices: number[], period: number = 14): number {
  if (!prices || prices.length <= period) return 50; // neutral fallback

  let gains = 0;
  let losses = 0;

  // 1. Initial average gain and loss over first `period` bars
  for (let i = 1; i <= period; i++) {
    const change = prices[i] - prices[i - 1];
    if (change >= 0) gains += change;
    else losses += Math.abs(change);
  }

  let avgGain = gains / period;
  let avgLoss = losses / period;

  // 2. Wilder's continuous exponential smoothing over remaining history
  for (let i = period + 1; i < prices.length; i++) {
    const change = prices[i] - prices[i - 1];
    const gain = change >= 0 ? change : 0;
    const loss = change < 0 ? Math.abs(change) : 0;

    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
  }

  if (avgLoss === 0) return 100;
  if (avgGain === 0) return 0;

  const rs = avgGain / avgLoss;
  return parseFloat((100 - 100 / (1 + rs)).toFixed(2));
}

/**
 * Calculate Exponential Moving Average (EMA) over N periods.
 */
export function calculateEMA(prices: number[], period: number): number {
  if (prices.length < period) return prices[prices.length - 1];

  const multiplier = 2 / (period + 1);
  let ema = prices.slice(0, period).reduce((a, b) => a + b, 0) / period;

  for (let i = period; i < prices.length; i++) {
    ema = (prices[i] - ema) * multiplier + ema;
  }

  return parseFloat(ema.toFixed(8));
}

/**
 * Calculate Simple Moving Average (SMA) over N periods.
 */
export function calculateSMA(values: number[], period: number): number {
  if (values.length < period) return values[values.length - 1];
  const slice = values.slice(-period);
  return slice.reduce((a, b) => a + b, 0) / period;
}

/**
 * Detect volume spike relative to the 20-period SMA.
 * Returns the multiplier (e.g., 2.5 means 2.5x normal).
 */
export function detectVolumeSurge(currentVolume: number, smaVolume: number): number {
  if (smaVolume <= 0) return 1;
  return parseFloat((currentVolume / smaVolume).toFixed(2));
}

/**
 * Detect EMA crossover (golden cross / death cross).
 * Returns 'GOLDEN_CROSS', 'DEATH_CROSS', or null.
 */
export function detectEMACrossover(
  ema20Current: number, ema50Current: number,
  ema20Prev: number, ema50Prev: number
): 'GOLDEN_CROSS' | 'DEATH_CROSS' | null {
  if (ema20Prev <= ema50Prev && ema20Current > ema50Current) return 'GOLDEN_CROSS';
  if (ema20Prev >= ema50Prev && ema20Current < ema50Current) return 'DEATH_CROSS';
  return null;
}

/**
 * Calculate EMA values history across the entire array of prices.
 */
export function calculateEMAHistory(prices: number[], period: number): number[] {
  if (prices.length < period) return Array(prices.length).fill(prices[prices.length - 1] || 0);

  const emas: number[] = [];
  const multiplier = 2 / (period + 1);
  let ema = prices.slice(0, period).reduce((a, b) => a + b, 0) / period;
  emas.push(ema);

  for (let i = period; i < prices.length; i++) {
    ema = (prices[i] - ema) * multiplier + ema;
    emas.push(ema);
  }
  return emas;
}

/**
 * Calculate Moving Average Convergence Divergence (MACD).
 */
export function calculateMACD(
  prices: number[],
  fastPeriod: number = 12,
  slowPeriod: number = 26,
  signalPeriod: number = 9
): { macd: number; signal: number; histogram: number } | null {
  if (prices.length < slowPeriod) return null;

  const fastEMAs = calculateEMAHistory(prices, fastPeriod);
  const slowEMAs = calculateEMAHistory(prices, slowPeriod);

  // Align EMAs
  const macdHistory: number[] = [];
  for (let i = slowPeriod - 1; i < prices.length; i++) {
    const fEma = fastEMAs[i - (fastPeriod - 1)];
    const sEma = slowEMAs[i - (slowPeriod - 1)];
    macdHistory.push(fEma - sEma);
  }

  if (macdHistory.length < signalPeriod) return null;

  const signalEMAs = calculateEMAHistory(macdHistory, signalPeriod);

  const macd = macdHistory[macdHistory.length - 1];
  const signal = signalEMAs[signalEMAs.length - 1];
  const histogram = macd - signal;

  return {
    macd: parseFloat(macd.toFixed(4)),
    signal: parseFloat(signal.toFixed(4)),
    histogram: parseFloat(histogram.toFixed(4))
  };
}

/**
 * Calculate Bollinger Bands.
 */
export function calculateBollingerBands(
  prices: number[],
  period: number = 20,
  multiplier: number = 2
): { upper: number; middle: number; lower: number } | null {
  if (prices.length < period) return null;

  const slice = prices.slice(-period);
  const middle = slice.reduce((a, b) => a + b, 0) / period;

  // Calculate Standard Deviation
  const variance = slice.reduce((sum, p) => sum + Math.pow(p - middle, 2), 0) / period;
  const stdDev = Math.sqrt(variance);

  return {
    upper: parseFloat((middle + multiplier * stdDev).toFixed(4)),
    middle: parseFloat(middle.toFixed(4)),
    lower: parseFloat((middle - multiplier * stdDev).toFixed(4))
  };
}

/**
 * Calculate Stochastic Oscillator.
 */
export function calculateStochastic(
  high: number[], low: number[], close: number[],
  period: number = 14, signalPeriod: number = 3
): { k: number; d: number } | null {
  if (close.length < period) return null;
  try {
    const results = Stochastic.calculate({
      high,
      low,
      close,
      period,
      signalPeriod
    });
    if (!results || results.length === 0) return null;
    const last = results[results.length - 1];
    return {
      k: parseFloat(last.k.toFixed(2)),
      d: last.d !== undefined ? parseFloat(last.d.toFixed(2)) : parseFloat(last.k.toFixed(2))
    };
  } catch {
    return null;
  }
}

/**
 * Calculate Commodity Channel Index (CCI).
 */
export function calculateCCI(
  high: number[], low: number[], close: number[],
  period: number = 20
): number | null {
  if (close.length < period) return null;
  try {
    const results = CCI.calculate({ high, low, close, period });
    if (!results || results.length === 0) return null;
    return parseFloat(results[results.length - 1].toFixed(2));
  } catch {
    return null;
  }
}

/**
 * Calculate Average Directional Index (ADX).
 */
export function calculateADX(
  high: number[], low: number[], close: number[],
  period: number = 14
): number | null {
  if (close.length < period * 2) return null;
  try {
    const results = ADX.calculate({ high, low, close, period });
    if (!results || results.length === 0) return null;
    return parseFloat(results[results.length - 1].adx.toFixed(2));
  } catch {
    return null;
  }
}

/**
 * Calculate Awesome Oscillator (AO).
 */
export function calculateAO(
  high: number[], low: number[],
  fastPeriod: number = 5, slowPeriod: number = 34
): number | null {
  if (high.length < slowPeriod) return null;
  try {
    const results = AwesomeOscillator.calculate({ high, low, fastPeriod, slowPeriod });
    if (!results || results.length === 0) return null;
    return parseFloat(results[results.length - 1].toFixed(4));
  } catch {
    return null;
  }
}

/**
 * Calculate Stochastic RSI.
 */
export function calculateStochRSI(
  close: number[],
  rsiPeriod: number = 14, stochasticPeriod: number = 14, kPeriod: number = 3, dPeriod: number = 3
): { k: number; d: number } | null {
  if (close.length < rsiPeriod + stochasticPeriod) return null;
  try {
    const results = StochasticRSI.calculate({
      values: close,
      rsiPeriod,
      stochasticPeriod,
      kPeriod,
      dPeriod
    });
    if (!results || results.length === 0) return null;
    const last = results[results.length - 1];
    return { k: parseFloat(last.k.toFixed(2)), d: parseFloat(last.d.toFixed(2)) };
  } catch {
    return null;
  }
}

/**
 * Calculate Williams %R.
 */
export function calculateWilliamsR(
  high: number[], low: number[], close: number[],
  period: number = 14
): number | null {
  if (close.length < period) return null;
  try {
    const results = WilliamsR.calculate({ high, low, close, period });
    if (!results || results.length === 0) return null;
    return parseFloat(results[results.length - 1].toFixed(2));
  } catch {
    return null;
  }
}

/**
 * Calculate Ultimate Oscillator (UO).
 */
export function calculateUltimateOscillator(
  high: number[], low: number[], close: number[],
  period1: number = 7, period2: number = 14, period3: number = 28
): number | null {
  if (close.length < period3 + 1) return null;
  try {
    const bp: number[] = [];
    const tr: number[] = [];

    for (let i = 1; i < close.length; i++) {
      const priorClose = close[i - 1];
      const currentLow = low[i];
      const currentHigh = high[i];
      const currentClose = close[i];

      const bpVal = currentClose - Math.min(currentLow, priorClose);
      const trVal = Math.max(currentHigh, priorClose) - Math.min(currentLow, priorClose);

      bp.push(bpVal);
      tr.push(trVal);
    }

    const getSum = (arr: number[], period: number) => {
      return arr.slice(-period).reduce((a, b) => a + b, 0);
    };

    const sumBP7 = getSum(bp, period1);
    const sumTR7 = getSum(tr, period1);

    const sumBP14 = getSum(bp, period2);
    const sumTR14 = getSum(tr, period2);

    const sumBP28 = getSum(bp, period3);
    const sumTR28 = getSum(tr, period3);

    if (sumTR7 === 0 || sumTR14 === 0 || sumTR28 === 0) return null;

    const avg7 = sumBP7 / sumTR7;
    const avg14 = sumBP14 / sumTR14;
    const avg28 = sumBP28 / sumTR28;

    const uo = 100 * ((4 * avg7) + (2 * avg14) + avg28) / (4 + 2 + 1);
    return parseFloat(uo.toFixed(2));
  } catch {
    return null;
  }
}

/**
 * Calculate Ichimoku Cloud.
 */
export function calculateIchimokuBaseLine(
  high: number[], low: number[],
  conversionPeriod: number = 9, basePeriod: number = 26, spanPeriod: number = 52, displacement: number = 26
): { conversion: number; base: number; spanA: number; spanB: number } | null {
  if (high.length < spanPeriod) return null;
  try {
    const results = IchimokuCloud.calculate({
      high, low,
      conversionPeriod,
      basePeriod,
      spanPeriod,
      displacement
    });
    if (!results || results.length === 0) return null;
    const last = results[results.length - 1];
    return {
      conversion: parseFloat(last.conversion.toFixed(4)),
      base: parseFloat(last.base.toFixed(4)),
      spanA: parseFloat(last.spanA.toFixed(4)),
      spanB: parseFloat(last.spanB.toFixed(4))
    };
  } catch {
    return null;
  }
}

/**
 * Calculate Volume Weighted Moving Average (VWMA).
 */
export function calculateVWMA(prices: number[], volumes: number[], period: number): number | null {
  if (prices.length < period || volumes.length < period) return null;
  try {
    const priceSlice = prices.slice(-period);
    const volumeSlice = volumes.slice(-period);
    
    let pvSum = 0;
    let vSum = 0;
    for (let i = 0; i < period; i++) {
      pvSum += priceSlice[i] * volumeSlice[i];
      vSum += volumeSlice[i];
    }
    
    return vSum === 0 ? null : parseFloat((pvSum / vSum).toFixed(8));
  } catch {
    return null;
  }
}

/**
 * Calculate Hull Moving Average (HMA).
 */
export function calculateHMA(
  prices: number[],
  period: number = 9
): number | null {
  if (prices.length < period) return null;
  try {
    const halfPeriod = Math.floor(period / 2);
    const sqrtPeriod = Math.floor(Math.sqrt(period));

    const wmaHalf = WMA.calculate({ values: prices, period: halfPeriod });
    const wmaFull = WMA.calculate({ values: prices, period: period });

    const diffSeries: number[] = [];
    const offset = period - halfPeriod;
    for (let i = 0; i < wmaFull.length; i++) {
      diffSeries.push(2 * wmaHalf[i + offset] - wmaFull[i]);
    }

    if (diffSeries.length < sqrtPeriod) return null;
    const hmaSeries = WMA.calculate({ values: diffSeries, period: sqrtPeriod });
    if (!hmaSeries || hmaSeries.length === 0) return null;
    return parseFloat(hmaSeries[hmaSeries.length - 1].toFixed(8));
  } catch {
    return null;
  }
}

