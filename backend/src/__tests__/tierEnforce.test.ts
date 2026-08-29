// ============================================================================
// SENTIO TRADE — TIER ENFORCEMENT UNIT TESTS (2-TIER SYSTEM)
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
    await query(`ALTER TABLE users ADD CONSTRAINT users_tier_check CHECK (tier IN ('OBSERVER', 'STRATEGIST'))`);
  } catch (err) {}

  // Setup: Clean up any existing test user rules and the user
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

  // TEST 1: OBSERVER tier should be allowed to create their first rule
  {
    await query("UPDATE users SET tier = 'OBSERVER', subscription_status = 'inactive' WHERE id = $1", [TEST_USER_ID]);
    await query('DELETE FROM alert_rules WHERE user_id = $1', [TEST_USER_ID]);

    const { req, res, next, getResult } = makeMockExpress({
      assetSymbol: 'BTCUSDT',
      conditions: [{ type: 'RSI', params: { value: 30 } }]
    });

    await checkTierLimits(req, res, next);
    const result = getResult();

    if (result.nextCalled && result.status === 200) {
      console.log('✅ Test 1 Passed: Observer tier permitted to configure first rule successfully.');
    } else {
      throw new Error(`Test 1 Failed: Expected next() bypass, got status ${result.status}`);
    }
  }

  // TEST 2: OBSERVER tier should be blocked from creating a second rule
  {
    // Seed 1 active rule for this user
    await query(
      `INSERT INTO alert_rules (id, user_id, asset_symbol, conditions)
       VALUES ('11111111-1111-1111-1111-111111111111', $1, 'BTCUSDT', '[]')`,
      [TEST_USER_ID]
    );

    const { req, res, next, getResult } = makeMockExpress({
      assetSymbol: 'ETHUSDT',
      conditions: [{ type: 'RSI', params: { value: 30 } }]
    });

    await checkTierLimits(req, res, next);
    const result = getResult();

    if (result.status === 403 && result.json?.code === 'OBSERVER_RULE_LIMIT') {
      console.log('✅ Test 2 Passed: Observer tier blocked from 2nd rule configuration correctly.');
    } else {
      throw new Error(`Test 2 Failed: Expected 403 OBSERVER_RULE_LIMIT, got status ${result.status}`);
    }
  }

  // TEST 3: STRATEGIST tier should bypass condition and asset duplicate limits
  {
    await query("UPDATE users SET tier = 'STRATEGIST', subscription_status = 'active' WHERE id = $1", [TEST_USER_ID]);
    
    // Seed a rule for BTCUSDT
    await query('DELETE FROM alert_rules WHERE user_id = $1', [TEST_USER_ID]);
    await query(
      `INSERT INTO alert_rules (id, user_id, asset_symbol, conditions)
       VALUES ('22222222-2222-2222-2222-222222222222', $1, 'BTCUSDT', '[]')`,
      [TEST_USER_ID]
    );

    // Try setting a 2nd rule for the same asset with > 5 conditions (6 total)
    const { req, res, next, getResult } = makeMockExpress({
      assetSymbol: 'BTCUSDT',
      conditions: [
        { type: 'RSI', params: {} },
        { type: 'MACD', params: {} },
        { type: 'EMA', params: {} },
        { type: 'CCI', params: {} },
        { type: 'ADX', params: {} },
        { type: 'AO', params: {} }
      ]
    });

    await checkTierLimits(req, res, next);
    const result = getResult();

    if (result.nextCalled && result.status === 200) {
      console.log('✅ Test 3 Passed: Paid Strategist tier bypassed all rule and condition limits.');
    } else {
      throw new Error(`Test 3 Failed: Expected next() bypass, got status ${result.status}`);
    }
  }

  // TEST 4: STRATEGIST with canceling status should still bypass OBSERVER limits
  {
    await query("UPDATE users SET tier = 'STRATEGIST', subscription_status = 'canceling' WHERE id = $1", [TEST_USER_ID]);

    // Seed a rule for BTCUSDT
    await query('DELETE FROM alert_rules WHERE user_id = $1', [TEST_USER_ID]);
    await query(
      `INSERT INTO alert_rules (id, user_id, asset_symbol, conditions)
       VALUES ('33333333-3333-3333-3333-333333333333', $1, 'BTCUSDT', '[]')`,
      [TEST_USER_ID]
    );

    // Try setting a 2nd rule for ETHUSDT
    const { req, res, next, getResult } = makeMockExpress({
      assetSymbol: 'ETHUSDT',
      conditions: [{ type: 'RSI', params: {} }]
    });

    await checkTierLimits(req, res, next);
    const result = getResult();

    if (result.nextCalled && result.status === 200) {
      console.log('✅ Test 4 Passed: Paid Strategist with canceling status retained rule limits bypass.');
    } else {
      throw new Error(`Test 4 Failed: Expected next() bypass for canceling status, got status ${result.status}`);
    }
  }

  // Cleanup
  await query('DELETE FROM alert_rules WHERE user_id = $1', [TEST_USER_ID]);
  await query('DELETE FROM users WHERE id = $1', [TEST_USER_ID]);
  console.log('🎉 Subscription Tier Enforcement tests finished successfully.');
}
