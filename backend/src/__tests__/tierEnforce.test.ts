// ============================================================================
// SENTIO TRADE — TIER ENFORCEMENT UNIT TESTS
// ============================================================================

import { checkTierLimits } from '../middleware/tierEnforce.js';
import { query, testConnection } from '../config/database.js';
import type { Request, Response } from 'express';

const TEST_USER_ID = '99999999-9999-9999-9999-999999999999';

export async function runTierEnforceTests() {
  console.log('🏃 Running Subscription Tier Enforcement Tests...');

  const dbActive = await testConnection();
  if (!dbActive) {
    console.log('⚠️ PostgreSQL is not connected. Skipping integration tests.');
    return;
  }

  // Setup migrations for test database
  await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS stripe_customer_id VARCHAR(255)`);
  await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS stripe_subscription_id VARCHAR(255)`);
  await query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS subscription_status VARCHAR(50) DEFAULT 'inactive'`);
  try {
    await query(`ALTER TABLE users DROP CONSTRAINT IF EXISTS users_tier_check`);
    await query(`ALTER TABLE users ADD CONSTRAINT users_tier_check CHECK (tier IN ('OBSERVER', 'STRATEGIST', 'MARKET_MAKER'))`);
  } catch (err) {}

  // Setup: Clean up any existing test user
  await query('DELETE FROM alert_rules WHERE user_id = $1', [TEST_USER_ID]);
  await query('DELETE FROM users WHERE id = $1', [TEST_USER_ID]);

  // Create test user in database
  await query(
    `INSERT INTO users (id, email, password_hash, full_name, tier, subscription_status)
     VALUES ($1, 'test-tier-enforce@sentiotrade.com', 'hash', 'Test Tier User', 'OBSERVER', 'inactive')`,
    [TEST_USER_ID]
  );

  // Helper to construct express mocks
  function makeMockExpress(body: any) {
    let statusVal = 200;
    let jsonVal: any = null;
    let nextCalled = false;

    const req = {
      body,
      user: { userId: TEST_USER_ID, email: 'test-tier-enforce@sentiotrade.com' }
    } as any as Request;

    const res = {
      status(code: number) {
        statusVal = code;
        return this;
      },
      json(data: any) {
        jsonVal = data;
        return this;
      }
    } as any as Response;

    const next = () => {
      nextCalled = true;
    };

    return { req, res, next, getResult: () => ({ status: statusVal, json: jsonVal, nextCalled }) };
  }

  // TEST 1: OBSERVER tier should be blocked from creating rules
  {
    await query("UPDATE users SET tier = 'OBSERVER', subscription_status = 'inactive' WHERE id = $1", [TEST_USER_ID]);
    
    const { req, res, next, getResult } = makeMockExpress({
      assetSymbol: 'BTCUSDT',
      conditions: [{ type: 'RSI', params: { value: 30 } }]
    });

    await checkTierLimits(req, res, next);
    const result = getResult();

    if (result.status === 403 && result.json?.code === 'OBSERVER_LIMIT_REACHED') {
      console.log('✅ Test 1 Passed: Observer tier blocked from rule creation correctly.');
    } else {
      throw new Error(`Test 1 Failed: Expected 403 OBSERVER_LIMIT_REACHED, got status ${result.status}`);
    }
  }

  // TEST 2: STRATEGIST tier should be blocked from more than 5 conditions
  {
    await query("UPDATE users SET tier = 'STRATEGIST', subscription_status = 'active' WHERE id = $1", [TEST_USER_ID]);

    const { req, res, next, getResult } = makeMockExpress({
      assetSymbol: 'BTCUSDT',
      conditions: [
        { type: 'RSI', params: {} },
        { type: 'MACD', params: {} },
        { type: 'EMA', params: {} },
        { type: 'CCI', params: {} },
        { type: 'ADX', params: {} },
        { type: 'AO', params: {} } // 6 conditions
      ]
    });

    await checkTierLimits(req, res, next);
    const result = getResult();

    if (result.status === 403 && result.json?.code === 'STRATEGIST_CONDITION_LIMIT') {
      console.log('✅ Test 2 Passed: Strategist tier blocked from > 5 conditions.');
    } else {
      throw new Error(`Test 2 Failed: Expected 403 STRATEGIST_CONDITION_LIMIT, got status ${result.status}`);
    }
  }

  // TEST 3: STRATEGIST tier should be blocked from setting > 1 rule per asset
  {
    // Clear rules
    await query('DELETE FROM alert_rules WHERE user_id = $1', [TEST_USER_ID]);
    
    // Seed 1 existing rule for BTCUSDT
    await query(
      `INSERT INTO alert_rules (user_id, asset_symbol, conditions)
       VALUES ($1, 'BTCUSDT', '[]')`,
      [TEST_USER_ID]
    );

    const { req, res, next, getResult } = makeMockExpress({
      assetSymbol: 'BTCUSDT',
      conditions: [{ type: 'RSI', params: {} }]
    });

    await checkTierLimits(req, res, next);
    const result = getResult();

    if (result.status === 403 && result.json?.code === 'STRATEGIST_RULE_LIMIT') {
      console.log('✅ Test 3 Passed: Strategist tier blocked from duplicate asset rules.');
    } else {
      throw new Error(`Test 3 Failed: Expected 403 STRATEGIST_RULE_LIMIT, got status ${result.status}`);
    }
  }

  // TEST 4: MARKET_MAKER tier should bypass all rule limits
  {
    await query("UPDATE users SET tier = 'MARKET_MAKER', subscription_status = 'active' WHERE id = $1", [TEST_USER_ID]);

    const { req, res, next, getResult } = makeMockExpress({
      assetSymbol: 'BTCUSDT',
      conditions: [
        { type: 'RSI', params: {} },
        { type: 'MACD', params: {} },
        { type: 'EMA', params: {} },
        { type: 'CCI', params: {} },
        { type: 'ADX', params: {} },
        { type: 'AO', params: {} } // 6 conditions
      ]
    });

    await checkTierLimits(req, res, next);
    const result = getResult();

    if (result.nextCalled && result.status === 200) {
      console.log('✅ Test 4 Passed: Market Maker successfully bypassed rule condition limits.');
    } else {
      throw new Error(`Test 4 Failed: Expected next() bypass, got status ${result.status}`);
    }
  }

  // Cleanup
  await query('DELETE FROM alert_rules WHERE user_id = $1', [TEST_USER_ID]);
  await query('DELETE FROM users WHERE id = $1', [TEST_USER_ID]);
  console.log('🎉 Subscription Tier Enforcement tests finished successfully.');
}
