import { ConfluenceEvaluator } from '../services/confluenceEvaluator.js';
import type { AlertRule, MarketTick } from '../types/index.js';

export async function runEvaluatorTests() {
  console.log('\n🏃 Running Confluence Evaluator Tests...');

  const mockRule: AlertRule = {
    id: 'test-rule-1',
    userId: 'test-user',
    assetSymbol: 'TSLA',
    name: 'TSLA Triple Confluence',
    isEnabled: true,
    confluenceOperator: 'AND',
    conditions: [
      { type: 'PRICE_ZONE', params: { min: 218, max: 222 } },
      { type: 'VOLUME_SPIKE', params: { multiplier: 2.5 } },
      { type: 'RSI_THRESHOLD', params: { value: 35, operator: '<=' } }
    ],
    channels: ['IN_APP'],
    cooldownMinutes: 1,
    lastTriggeredAt: null,
    triggerCount: 0,
    createdAt: new Date()
  };

  // Test Case 1: All conditions match -> should trigger
  {
    const evaluator = new ConfluenceEvaluator();
    evaluator.loadRules([mockRule]);

    let triggered = false;
    evaluator.on('confluence:triggered', () => {
      triggered = true;
    });

    // Enriched tick: Price inside zone, volume > 2.5x SMA volume, RSI <= 35
    const tick: MarketTick = {
      assetId: 'TSLA',
      price: 220,
      volume: 300000,
      high: 222,
      low: 218,
      rsi14: 30,
      ema20: 221,
      ema50: 225,
      smaVolume20: 100000, // 3x volume surge
      timestamp: new Date()
    };

    evaluator.onTick(tick);

    if (triggered) {
      console.log('✅ Test 1 Passed: Correctly triggered on valid triple confluence setup.');
    } else {
      throw new Error('❌ Test 1 Failed: Confluence did not trigger when all conditions matched.');
    }
  }

  // Test Case 2: One condition fails (Volume too low) -> should NOT trigger
  {
    const evaluator = new ConfluenceEvaluator();
    evaluator.loadRules([mockRule]);

    let triggered = false;
    evaluator.on('confluence:triggered', () => {
      triggered = true;
    });

    const tick: MarketTick = {
      assetId: 'TSLA',
      price: 220,
      volume: 110000, // only 1.1x volume surge
      high: 222,
      low: 218,
      rsi14: 30,
      ema20: 221,
      ema50: 225,
      smaVolume20: 100000,
      timestamp: new Date()
    };

    evaluator.onTick(tick);

    if (!triggered) {
      console.log('✅ Test 2 Passed: Correctly did not trigger on incomplete confluence.');
    } else {
      throw new Error('❌ Test 2 Failed: Triggered when volume was below threshold.');
    }
  }

  // Test Case 3: Cooldown logic -> should not trigger twice within cooldown period
  {
    const evaluator = new ConfluenceEvaluator();
    evaluator.loadRules([mockRule]);

    let triggerCount = 0;
    evaluator.on('confluence:triggered', () => {
      triggerCount++;
    });

    const tick: MarketTick = {
      assetId: 'TSLA',
      price: 220,
      volume: 300000,
      high: 222,
      low: 218,
      rsi14: 30,
      ema20: 221,
      ema50: 225,
      smaVolume20: 100000,
      timestamp: new Date()
    };

    // Trigger 1
    evaluator.onTick(tick);
    // Trigger 2 (immediate tick, should be blocked by cooldown)
    evaluator.onTick(tick);

    if (triggerCount === 1) {
      console.log('✅ Test 3 Passed: Cooldown blocked secondary signals correctly.');
    } else {
      throw new Error(`❌ Test 3 Failed: Triggered ${triggerCount} times, ignoring cooldown.`);
    }
  }

  // Test Case 4: Timeframe-specific conditions
  {
    const evaluator = new ConfluenceEvaluator();
    const timeframeRule: AlertRule = {
      id: 'test-rule-4',
      userId: 'test-user',
      assetSymbol: 'SOLUSDT',
      name: 'SOL Multi-Timeframe Alert',
      isEnabled: true,
      confluenceOperator: 'AND',
      conditions: [
        { type: 'RSI_THRESHOLD', params: { value: 30, operator: '<=', timeframe: '15m' } },
        { type: 'VOLUME_SPIKE', params: { multiplier: 3.0, timeframe: '5m' } }
      ],
      channels: ['IN_APP'],
      cooldownMinutes: 1,
      lastTriggeredAt: null,
      triggerCount: 0,
      createdAt: new Date()
    };
    evaluator.loadRules([timeframeRule]);

    let triggered = false;
    evaluator.on('confluence:triggered', () => {
      triggered = true;
    });

    const tick: MarketTick = {
      assetId: 'SOLUSDT',
      price: 150,
      volume: 1000,
      high: 150,
      low: 150,
      rsi14: 50,
      ema20: 150,
      ema50: 150,
      smaVolume20: 1000,
      timeframes: {
        '15m': {
          rsi14: 28,
          ema20: 150,
          ema50: 150,
          smaVolume20: 1000,
          volume: '1.5x',
          buyerSellerControl: 'NEUTRAL'
        },
        '5m': {
          rsi14: 50,
          ema20: 150,
          ema50: 150,
          smaVolume20: 1000,
          volume: '3.5x',
          buyerSellerControl: 'NEUTRAL'
        }
      },
      timestamp: new Date()
    };

    evaluator.onTick(tick);

    if (triggered) {
      console.log('✅ Test 4 Passed: Timeframe-specific checks worked correctly.');
    } else {
      throw new Error('❌ Test 4 Failed: Timeframe-specific conditions did not trigger correctly.');
    }
  }

  // Test Case 5: EMA_CROSSOVER condition evaluation
  {
    const evaluator = new ConfluenceEvaluator();
    const crossoverRule: AlertRule = {
      id: 'test-rule-5',
      userId: 'test-user',
      assetSymbol: 'ETHUSDT',
      name: 'ETH Bullish Cross',
      isEnabled: true,
      confluenceOperator: 'AND',
      conditions: [
        { type: 'EMA_CROSSOVER', params: { operator: '>', timeframe: '1h' } }
      ],
      channels: ['IN_APP'],
      cooldownMinutes: 1,
      lastTriggeredAt: null,
      triggerCount: 0,
      createdAt: new Date()
    };
    evaluator.loadRules([crossoverRule]);

    let triggered = false;
    evaluator.on('confluence:triggered', () => {
      triggered = true;
    });

    const tick: MarketTick = {
      assetId: 'ETHUSDT',
      price: 3400,
      volume: 1000,
      high: 3400,
      low: 3400,
      rsi14: 50,
      ema20: 3400,
      ema50: 3400,
      smaVolume20: 1000,
      timeframes: {
        '1h': {
          rsi14: 50,
          ema20: 3420,
          ema50: 3400,
          smaVolume20: 1000,
          volume: '1.0x',
          buyerSellerControl: 'NEUTRAL'
        }
      },
      timestamp: new Date()
    };

    evaluator.onTick(tick);

    if (triggered) {
      console.log('✅ Test 5 Passed: EMA_CROSSOVER condition matched successfully.');
    } else {
      throw new Error('❌ Test 5 Failed: EMA_CROSSOVER condition did not match.');
    }
  }

  // Test Case 6: OR operator evaluation
  {
    const evaluator = new ConfluenceEvaluator();
    const orRule: AlertRule = {
      id: 'test-rule-6',
      userId: 'test-user',
      assetSymbol: 'BTCUSDT',
      name: 'BTC OR Rule',
      isEnabled: true,
      confluenceOperator: 'OR',
      conditions: [
        { type: 'PRICE_ABOVE', params: { value: 65000 } },
        { type: 'RSI_THRESHOLD', params: { value: 30, operator: '<=' } }
      ],
      channels: ['IN_APP'],
      cooldownMinutes: 1,
      lastTriggeredAt: null,
      triggerCount: 0,
      createdAt: new Date()
    };
    evaluator.loadRules([orRule]);

    let triggered = false;
    evaluator.on('confluence:triggered', () => {
      triggered = true;
    });

    const tick: MarketTick = {
      assetId: 'BTCUSDT',
      price: 66000,
      volume: 1000,
      high: 66000,
      low: 66000,
      rsi14: 50,
      ema20: 66000,
      ema50: 66000,
      smaVolume20: 1000,
      timestamp: new Date()
    };

    evaluator.onTick(tick);

    if (triggered) {
      console.log('✅ Test 6 Passed: OR logic correctly triggered when one of two conditions matched.');
    } else {
      throw new Error('❌ Test 6 Failed: OR logic did not trigger on partial match.');
    }
  }

  // Test Case 7: MACD crossover check
  {
    const evaluator = new ConfluenceEvaluator();
    const macdRule: AlertRule = {
      id: 'test-rule-7',
      userId: 'test-user',
      assetSymbol: 'BTCUSDT',
      name: 'BTC MACD Cross',
      isEnabled: true,
      confluenceOperator: 'AND',
      conditions: [
        { type: 'MACD_CROSSOVER', params: { operator: '>', timeframe: '4h' } }
      ],
      channels: ['IN_APP'],
      cooldownMinutes: 1,
      lastTriggeredAt: null,
      triggerCount: 0,
      createdAt: new Date()
    };
    evaluator.loadRules([macdRule]);

    let triggered = false;
    evaluator.on('confluence:triggered', () => {
      triggered = true;
    });

    const tick: MarketTick = {
      assetId: 'BTCUSDT',
      price: 64000,
      volume: 1000,
      high: 64000,
      low: 64000,
      rsi14: 50,
      ema20: 64000,
      ema50: 64000,
      smaVolume20: 1000,
      timeframes: {
        '4h': {
          rsi14: 50,
          ema20: 64000,
          ema50: 64000,
          smaVolume20: 1000,
          volume: '1.0x',
          buyerSellerControl: 'NEUTRAL',
          macd: {
            macd: 15.5,
            signal: 10.2,
            histogram: 5.3
          }
        }
      },
      timestamp: new Date()
    };

    evaluator.onTick(tick);

    if (triggered) {
      console.log('✅ Test 7 Passed: MACD_CROSSOVER condition checked and triggered successfully.');
    } else {
      throw new Error('❌ Test 7 Failed: MACD_CROSSOVER condition did not match.');
    }
  }

  // Test Case 8: Bollinger Band breakout check
  {
    const evaluator = new ConfluenceEvaluator();
    const bbRule: AlertRule = {
      id: 'test-rule-8',
      userId: 'test-user',
      assetSymbol: 'SOLUSDT',
      name: 'SOL BB Breakout',
      isEnabled: true,
      confluenceOperator: 'AND',
      conditions: [
        { type: 'BOLLINGER_BAND_BREAKOUT', params: { checkType: 'UPPER', timeframe: '1d' } }
      ],
      channels: ['IN_APP'],
      cooldownMinutes: 1,
      lastTriggeredAt: null,
      triggerCount: 0,
      createdAt: new Date()
    };
    evaluator.loadRules([bbRule]);

    let triggered = false;
    evaluator.on('confluence:triggered', () => {
      triggered = true;
    });

    const tick: MarketTick = {
      assetId: 'SOLUSDT',
      price: 165,
      volume: 1000,
      high: 165,
      low: 165,
      rsi14: 50,
      ema20: 150,
      ema50: 150,
      smaVolume20: 1000,
      timeframes: {
        '1d': {
          rsi14: 50,
          ema20: 150,
          ema50: 150,
          smaVolume20: 1000,
          volume: '1.0x',
          buyerSellerControl: 'NEUTRAL',
          bb: {
            upper: 160,
            middle: 150,
            lower: 140
          }
        }
      },
      timestamp: new Date()
    };

    evaluator.onTick(tick);

    if (triggered) {
      console.log('✅ Test 8 Passed: BOLLINGER_BAND_BREAKOUT upper band breakout matched.');
    } else {
      throw new Error('❌ Test 8 Failed: BOLLINGER_BAND_BREAKOUT condition did not match.');
    }
  }

  // Test Case 9: Stochastic & CCI indicators check
  {
    const evaluator = new ConfluenceEvaluator();
    const stochCciRule: AlertRule = {
      id: 'test-rule-9',
      userId: 'test-user',
      assetSymbol: 'ADAUSDT',
      name: 'ADA Stochastic & CCI',
      isEnabled: true,
      confluenceOperator: 'AND',
      conditions: [
        { type: 'STOCHASTIC_THRESHOLD', params: { value: 20, operator: '<=', timeframe: '1h' } },
        { type: 'CCI_THRESHOLD', params: { value: -100, operator: '<=', timeframe: '1h' } }
      ],
      channels: ['IN_APP'],
      cooldownMinutes: 1,
      lastTriggeredAt: null,
      triggerCount: 0,
      createdAt: new Date()
    };
    evaluator.loadRules([stochCciRule]);

    let triggered = false;
    evaluator.on('confluence:triggered', () => {
      triggered = true;
    });

    const tick: MarketTick = {
      assetId: 'ADAUSDT',
      price: 0.35,
      volume: 10000,
      high: 0.36,
      low: 0.34,
      rsi14: 30,
      ema20: 0.35,
      ema50: 0.35,
      smaVolume20: 10000,
      timeframes: {
        '1h': {
          rsi14: 30,
          ema20: 0.35,
          ema50: 0.35,
          smaVolume20: 10000,
          volume: '1.0x',
          buyerSellerControl: 'NEUTRAL',
          stoch: { k: 15, d: 18 },
          cci: -120
        }
      },
      timestamp: new Date()
    };

    evaluator.onTick(tick);

    if (triggered) {
      console.log('✅ Test 9 Passed: Stochastic and CCI condition match triggered correctly.');
    } else {
      throw new Error('❌ Test 9 Failed: Stochastic & CCI conditions did not match.');
    }
  }

  // Test Case 10: AO & ADX & Momentum check
  {
    const evaluator = new ConfluenceEvaluator();
    const rule: AlertRule = {
      id: 'test-rule-10',
      userId: 'test-user',
      assetSymbol: 'XRPUSDT',
      name: 'XRP AO & ADX',
      isEnabled: true,
      confluenceOperator: 'AND',
      conditions: [
        { type: 'AWESOME_OSCILLATOR_CROSSOVER', params: { operator: '>', timeframe: '1d' } },
        { type: 'ADX_THRESHOLD', params: { value: 25, operator: '>=', timeframe: '1d' } }
      ],
      channels: ['IN_APP'],
      cooldownMinutes: 1,
      lastTriggeredAt: null,
      triggerCount: 0,
      createdAt: new Date()
    };
    evaluator.loadRules([rule]);

    let triggered = false;
    evaluator.on('confluence:triggered', () => {
      triggered = true;
    });

    const tick: MarketTick = {
      assetId: 'XRPUSDT',
      price: 0.60,
      volume: 50000,
      high: 0.61,
      low: 0.59,
      rsi14: 55,
      ema20: 0.58,
      ema50: 0.57,
      smaVolume20: 50000,
      timeframes: {
        '1d': {
          rsi14: 55,
          ema20: 0.58,
          ema50: 0.57,
          smaVolume20: 50000,
          volume: '1.0x',
          buyerSellerControl: 'NEUTRAL',
          ao: 1.25,
          adx: 28.5
        }
      },
      timestamp: new Date()
    };

    evaluator.onTick(tick);

    if (triggered) {
      console.log('✅ Test 10 Passed: AO crossover and ADX strength conditions triggered correctly.');
    } else {
      throw new Error('❌ Test 10 Failed: AO & ADX conditions did not match.');
    }
  }

  // Test Case 11: Dynamic EMA & SMA crossovers check
  {
    const evaluator = new ConfluenceEvaluator();
    const rule: AlertRule = {
      id: 'test-rule-11',
      userId: 'test-user',
      assetSymbol: 'LINKUSDT',
      name: 'LINK Dynamic MA Cross',
      isEnabled: true,
      confluenceOperator: 'AND',
      conditions: [
        { type: 'EMA_CROSSOVER', params: { period: 100, operator: '>', timeframe: '1h' } },
        { type: 'SMA_CROSSOVER', params: { period: 200, operator: '>', timeframe: '1h' } }
      ],
      channels: ['IN_APP'],
      cooldownMinutes: 1,
      lastTriggeredAt: null,
      triggerCount: 0,
      createdAt: new Date()
    };
    evaluator.loadRules([rule]);

    let triggered = false;
    evaluator.on('confluence:triggered', () => {
      triggered = true;
    });

    const tick: MarketTick = {
      assetId: 'LINKUSDT',
      price: 15.5,
      volume: 20000,
      high: 16.0,
      low: 15.0,
      rsi14: 50,
      ema20: 15.0,
      ema50: 14.5,
      smaVolume20: 20000,
      timeframes: {
        '1h': {
          rsi14: 50,
          ema20: 15.0,
          ema50: 14.5,
          smaVolume20: 20000,
          volume: '1.0x',
          buyerSellerControl: 'NEUTRAL',
          ema: {
            100: 14.2
          },
          sma: {
            200: 13.8
          }
        }
      },
      timestamp: new Date()
    };

    evaluator.onTick(tick);

    if (triggered) {
      console.log('✅ Test 11 Passed: Dynamic EMA and SMA crossover conditions verified.');
    } else {
      throw new Error('❌ Test 11 Failed: Dynamic EMA & SMA conditions did not match.');
    }
  }
}
