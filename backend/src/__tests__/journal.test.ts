import { pool } from '../config/database.js';

export async function runJournalTests() {
  console.log('\n🏃 Running Trading Journal & Performance Analytics Tests...');

  const testUserId = '00000000-0000-0000-0000-0000000a0001';

  try {
    // Ensure test user exists
    await pool.query(
      `INSERT INTO users (id, email, password_hash, tier)
       VALUES ($1, 'journal_test@sentio.trade', 'hash123', 'STRATEGIST')
       ON CONFLICT (id) DO NOTHING`,
      [testUserId]
    );

    // Clear any prior test entries
    await pool.query('DELETE FROM trading_journal_entries WHERE user_id = $1', [testUserId]);

    // Test 1: Insert winning trade (Long BTC: Entry 60000, Exit 63000, Stop 59000, Size 1000)
    // Gain: +5% -> PnL: +$50. Risk: 1000, Reward: 3000 -> 3.0R
    const winInsert = await pool.query(
      `INSERT INTO trading_journal_entries (
        user_id, symbol, direction, entry_price, exit_price, stop_loss, position_size,
        pnl, pnl_percentage, r_multiple, outcome, emotional_state, notes
      ) VALUES ($1, 'BTCUSDT', 'LONG', 60000, 63000, 59000, 1000, 50, 5, 3.0, 'WIN', 'Disciplined', 'Clean 4H support bounce')
      RETURNING *`,
      [testUserId]
    );
    const winEntry = winInsert.rows[0];
    if (!winEntry || winEntry.outcome !== 'WIN' || parseFloat(winEntry.pnl) !== 50) {
      throw new Error('Test 1 Failed: Winning trade not inserted properly');
    }
    console.log('✅ Test 1 Passed: Winning trade recorded with positive P&L and R-multiple.');

    // Test 2: Insert losing trade (Short ETH: Entry 2000, Exit 2050, Stop 2050, Size 1000)
    // Loss: -2.5% -> PnL: -$25. Risk: 50, Reward: -50 -> -1.0R
    const lossInsert = await pool.query(
      `INSERT INTO trading_journal_entries (
        user_id, symbol, direction, entry_price, exit_price, stop_loss, position_size,
        pnl, pnl_percentage, r_multiple, outcome, emotional_state, notes
      ) VALUES ($1, 'ETHUSDT', 'SHORT', 2000, 2050, 2050, 1000, -25, -2.5, -1.0, 'LOSS', 'FOMO', 'Chased breakdown without retest')
      RETURNING *`,
      [testUserId]
    );
    const lossEntry = lossInsert.rows[0];
    if (!lossEntry || lossEntry.outcome !== 'LOSS' || parseFloat(lossEntry.pnl) !== -25) {
      throw new Error('Test 2 Failed: Losing trade not inserted properly');
    }
    console.log('✅ Test 2 Passed: Losing trade recorded with negative P&L and FOMO tag.');

    // Test 3: Query stats computation
    const statsQuery = await pool.query(
      `SELECT 
        COUNT(*) as total_trades,
        COUNT(*) FILTER (WHERE outcome = 'WIN') as wins,
        COUNT(*) FILTER (WHERE outcome = 'LOSS') as losses,
        SUM(pnl) as net_pnl,
        SUM(r_multiple) as total_r
       FROM trading_journal_entries WHERE user_id = $1`,
      [testUserId]
    );
    const stats = statsQuery.rows[0];
    const totalTrades = parseInt(stats.total_trades, 10);
    const wins = parseInt(stats.wins, 10);
    const netPnl = parseFloat(stats.net_pnl);
    const winRate = (wins / totalTrades) * 100;

    if (totalTrades !== 2 || wins !== 1 || netPnl !== 25 || winRate !== 50) {
      throw new Error(`Test 3 Failed: Unexpected stats (total: ${totalTrades}, wins: ${wins}, net: ${netPnl}, winRate: ${winRate})`);
    }
    console.log('✅ Test 3 Passed: Journal performance metrics (Win Rate 50%, Net P&L +$25) calculated accurately.');

    // Test 4: Update trade entry
    await pool.query(
      `UPDATE trading_journal_entries SET notes = 'Updated lessons learned' WHERE id = $1`,
      [winEntry.id]
    );
    const updated = await pool.query('SELECT notes FROM trading_journal_entries WHERE id = $1', [winEntry.id]);
    if (updated.rows[0].notes !== 'Updated lessons learned') {
      throw new Error('Test 4 Failed: Trade note update failed');
    }
    console.log('✅ Test 4 Passed: Trade entry updated successfully.');

    // Test 5: Delete trade entry
    await pool.query('DELETE FROM trading_journal_entries WHERE id = $1', [lossEntry.id]);
    const afterDelete = await pool.query('SELECT COUNT(*) FROM trading_journal_entries WHERE user_id = $1', [testUserId]);
    if (parseInt(afterDelete.rows[0].count, 10) !== 1) {
      throw new Error('Test 5 Failed: Trade deletion failed');
    }
    console.log('✅ Test 5 Passed: Trade entry deleted successfully.');

    // Cleanup test user and entries
    await pool.query('DELETE FROM trading_journal_entries WHERE user_id = $1', [testUserId]);
    await pool.query('DELETE FROM users WHERE id = $1', [testUserId]);
    console.log('🎉 Trading Journal tests finished successfully.');
  } catch (err: any) {
    await pool.query('DELETE FROM trading_journal_entries WHERE user_id = $1', [testUserId]).catch(() => {});
    await pool.query('DELETE FROM users WHERE id = $1', [testUserId]).catch(() => {});
    throw err;
  }
}
