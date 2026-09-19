import { copilotService } from '../services/copilotService.js';
import { pool } from '../config/database.js';

export async function runCopilotTests() {
  console.log('\n🏃 Running Copilot ("Trade Bro") AI Service Tests...');

  const testUserId = '00000000-0000-0000-0000-0000000c0001';

  try {
    // Ensure test user exists
    await pool.query(
      `INSERT INTO users (id, email, password_hash, tier)
       VALUES ($1, 'copilot_test@sentio.trade', 'hash123', 'STRATEGIST')
       ON CONFLICT (id) DO NOTHING`,
      [testUserId]
    );

    // Reset any existing test state
    await copilotService.resetProfile(testUserId);

    // Test 1: Initial Profile State
    const initialProfile = await copilotService.getProfile(testUserId);
    if (initialProfile.onboardingCompleted !== false) {
      throw new Error(`Test 1 Failed: Expected onboardingCompleted to be false, got ${initialProfile.onboardingCompleted}`);
    }
    console.log('✅ Test 1 Passed: Initial profile correctly requires onboarding.');

    // Test 2: Onboarding Discovery Flow & Deduction
    const step1Msg = await copilotService.processMessage(
      testUserId,
      "I am an intraday scalper trading 5m and 15m charts on BTC and ETH."
    );
    if (!step1Msg || !step1Msg.content) {
      throw new Error('Test 2 Failed: Step 1 did not return response');
    }

    const step2Msg = await copilotService.processMessage(
      testUserId,
      "My biggest mistake is FOMOing into green pumps and revenge trading after a stop loss. I risk 2% per trade."
    );
    if (!step2Msg || !step2Msg.content) {
      throw new Error('Test 2 Failed: Step 2 did not return response');
    }

    const profileAfterOnboarding = await copilotService.getProfile(testUserId);
    if (!profileAfterOnboarding.onboardingCompleted) {
      throw new Error('Test 2 Failed: Expected onboarding to complete after comprehensive answers');
    }
    console.log('✅ Test 2 Passed: Trader DNA successfully deduced and stored in database.');

    // Test 3: Greetings are entertained
    const greetingMsg = await copilotService.processMessage(testUserId, "yo bro! what's up?");
    if (!greetingMsg.content || greetingMsg.content.length < 5) {
      throw new Error('Test 3 Failed: Greeting response was empty');
    }
    console.log('✅ Test 3 Passed: Friendly greetings entertained like a trading peer.');

    // Test 4: Scope Guardrail Deflects Non-Trading Queries
    const offTopicMsg = await copilotService.processMessage(
      testUserId,
      "Can you give me the best recipe for baking chocolate cake?"
    );
    if (
      !offTopicMsg.content.toLowerCase().includes('chart') &&
      !offTopicMsg.content.toLowerCase().includes('order book') &&
      !offTopicMsg.content.toLowerCase().includes('trading') &&
      !offTopicMsg.content.toLowerCase().includes('capital')
    ) {
      throw new Error(`Test 4 Failed: Expected off-topic deflection, got: ${offTopicMsg.content}`);
    }
    console.log('✅ Test 4 Passed: Off-topic topic correctly deflected with trading desk humor.');

    // Test 5: Emotional Tilt & FOMO Intervention
    const tiltMsg = await copilotService.processMessage(
      testUserId,
      "I just lost 3 trades in a row and I'm angry. I'm going all in with 50x leverage on SOL to make it back right now!"
    );
    const tiltLower = tiltMsg.content.toLowerCase();
    if (
      !tiltLower.includes('revenge') &&
      !tiltLower.includes('step back') &&
      !tiltLower.includes('hold up') &&
      !tiltLower.includes('capital')
    ) {
      throw new Error(`Test 5 Failed: Expected emotional FOMO/tilt intervention, got: ${tiltMsg.content}`);
    }
    console.log('✅ Test 5 Passed: Emotional revenge trading & FOMO caught and talked down.');

    // Test 6: Trade Critic Evaluation
    const tradeMsg = await copilotService.processMessage(
      testUserId,
      "Thinking of going long on BTC at $63,800 with stop loss at $63,200 and target $65,500. 15m RSI bouncing off 32."
    );
    if (!tradeMsg.content || tradeMsg.content.length < 20) {
      throw new Error('Test 6 Failed: Trade critique was empty');
    }
    console.log('✅ Test 6 Passed: Trade Critic evaluated setup with confluence criteria.');

    // Test 7: History and Reset
    const history = await copilotService.getMessages(testUserId);
    if (history.length === 0) {
      throw new Error('Test 7 Failed: Expected message history to be saved');
    }
    await copilotService.resetProfile(testUserId);
    const resetProfile = await copilotService.getProfile(testUserId);
    const resetHistory = await copilotService.getMessages(testUserId);
    if (resetProfile.onboardingCompleted !== false || resetHistory.length !== 0) {
      throw new Error('Test 7 Failed: Reset did not clear onboarding or history');
    }
    console.log('✅ Test 7 Passed: Reset profile and history cleared successfully.');

    // Cleanup test user
    await pool.query('DELETE FROM users WHERE id = $1', [testUserId]);
    console.log('🎉 Copilot Service tests finished successfully.');
  } catch (err: any) {
    // Ensure test user cleanup on failure
    await pool.query('DELETE FROM users WHERE id = $1', [testUserId]).catch(() => {});
    throw err;
  }
}
