// ============================================================================
// SENTIO TRADE — TECHNICAL INDICATORS UTILITY
// Pure calculation functions for RSI, EMA, SMA, Volume Analysis
// ============================================================================

/**
 * Calculate Relative Strength Index (RSI) over N periods.
 */
export function calculateRSI(prices: number[], period: number = 14): number {
  if (prices.length < period) return 50; // neutral fallback

  const actualPeriod = Math.min(period, prices.length - 1);
  if (actualPeriod <= 0) return 50;

  let gains = 0;
  let losses = 0;

  // Initial average gain/loss
  for (let i = 1; i <= actualPeriod; i++) {
    const change = prices[prices.length - actualPeriod - 1 + i] - prices[prices.length - actualPeriod - 1 + i - 1];
    if (change >= 0) gains += change;
    else losses += Math.abs(change);
  }

  let avgGain = gains / actualPeriod;
  let avgLoss = losses / actualPeriod;

  if (avgLoss === 0) return 100;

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
