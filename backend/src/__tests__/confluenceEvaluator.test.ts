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
    urgencyFilter: ['BREAKING'],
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
}
