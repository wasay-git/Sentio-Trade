import { technicalAnalysisService, type Candle } from '../services/technicalAnalysisService.js';

export async function runTechnicalAnalysisTests() {
  console.log('\n🏃 Running Technical Structure & Pattern Engine Tests...');

  // 1. Test synthetic candles with known pivots
  const candles: Candle[] = [
    { time: 1000, open: 100, high: 102, low: 99, close: 101, volume: 100 },
    { time: 1900, open: 101, high: 110, low: 100, close: 108, volume: 200 }, // High pivot
    { time: 2800, open: 108, high: 107, low: 103, close: 104, volume: 150 },
    { time: 3700, open: 104, high: 105, low: 95, close: 96, volume: 180 },   // Low pivot
    { time: 4600, open: 96, high: 103, low: 96, close: 102, volume: 190 },
    { time: 5500, open: 102, high: 115, low: 101, close: 114, volume: 250 }, // High pivot
    { time: 6400, open: 114, high: 113, low: 107, close: 108, volume: 160 },
  ];

  const pivots = technicalAnalysisService.detectPivots(candles, 1);
  if (pivots.length < 2) {
    throw new Error(`Expected at least 2 pivots, got ${pivots.length}`);
  }
  console.log('✅ Test 1 Passed: Swing pivots correctly identified.');

  // 2. Test Fair Value Gap detection
  // Bullish FVG: c1.high (102) < c3.low (105)
  const fvgCandles: Candle[] = [
    { time: 1000, open: 100, high: 102, low: 99, close: 101, volume: 100 },
    { time: 1900, open: 101, high: 112, low: 101, close: 111, volume: 400 }, // Big displacement
    { time: 2800, open: 111, high: 116, low: 105, close: 114, volume: 200 },
  ];
  const fvgs = technicalAnalysisService.detectFairValueGaps(fvgCandles);
  const bullishFVG = fvgs.find((f) => f.type === 'BULLISH_FVG');
  if (!bullishFVG || bullishFVG.bottom !== 102 || bullishFVG.top !== 105) {
    throw new Error(`Expected bullish FVG between 102 and 105, got ${JSON.stringify(bullishFVG)}`);
  }
  console.log('✅ Test 2 Passed: 3-candle Fair Value Gap (FVG) detected with precise bounds.');

  // 3. Test ABCD Pattern calculation
  const abcdPivots = [
    { index: 1, time: 1000, type: 'LOW' as const, price: 100 },  // Point A
    { index: 5, time: 2000, type: 'HIGH' as const, price: 120 }, // Point B (AB leg = +20)
    { index: 9, time: 3000, type: 'LOW' as const, price: 110 },  // Point C (50% retrace)
  ];
  const abcdCandles: Candle[] = [
    { time: 1000, open: 100, high: 101, low: 100, close: 101, volume: 100 },
    { time: 2000, open: 115, high: 120, low: 114, close: 119, volume: 200 },
    { time: 3000, open: 112, high: 113, low: 110, close: 111, volume: 150 },
    { time: 3500, open: 111, high: 114, low: 111, close: 113, volume: 160 },
  ];
  const pattern = technicalAnalysisService.detectABCDPatterns(abcdCandles, abcdPivots);
  if (!pattern || pattern.direction !== 'BULLISH') {
    throw new Error(`Expected Bullish ABCD pattern, got ${JSON.stringify(pattern)}`);
  }
  if (pattern.pointD.equalLeg !== 130) {
    throw new Error(`Expected Point D equal leg to be 130, got ${pattern.pointD.equalLeg}`);
  }
  console.log('✅ Test 3 Passed: ABCD Pattern accurately identified Point D target at 130 (1:1 CD=AB).');

  // 4. Test live structure briefing generation
  const analysis = await technicalAnalysisService.getLiveChartAnalysis('SOLUSDT', '15m');
  if (!analysis.summaryText || !analysis.summaryText.includes('Live Price')) {
    throw new Error('Expected live analysis summaryText to be populated');
  }
  console.log('✅ Test 4 Passed: Live chart structural briefing generated successfully.');

  // 5. Test Fibonacci Retracement Levels
  const fibCandles: Candle[] = [
    { time: 1000, open: 100, high: 200, low: 100, close: 190, volume: 100 }, // Range: 100 to 200
  ];
  const fibPivots = [
    { index: 0, time: 1000, type: 'LOW' as const, price: 100 },
    { index: 0, time: 1000, type: 'HIGH' as const, price: 200 },
  ];
  const fibs = technicalAnalysisService.calculateFibonacciLevels(fibCandles, fibPivots);
  if (!fibs || fibs.fib0500 !== 150 || fibs.fib0618 !== 138.2) {
    throw new Error(`Expected Fib 0.5=150 and Fib 0.618=138.2, got ${JSON.stringify(fibs)}`);
  }
  console.log('✅ Test 5 Passed: Fibonacci retracement & 0.618 Golden Pocket computed accurately.');

  // 6. Test Liquidity Pools
  const liq = technicalAnalysisService.detectLiquidityPools(fibCandles, fibPivots);
  if (!liq || liq.buySideLiquidity.price !== 200 || liq.sellSideLiquidity.price !== 100) {
    throw new Error(`Expected BSL=200 and SSL=100, got ${JSON.stringify(liq)}`);
  }
  console.log('✅ Test 6 Passed: Resting Buy-Side (BSL) and Sell-Side (SSL) liquidity pools identified.');
  console.log('🎉 Technical Structure & Pattern Engine tests finished successfully.');
}
