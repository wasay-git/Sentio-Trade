// ============================================================================
// SENTIO TRADE — JOURNAL NOTES & DIARY UNIT TESTS
// ============================================================================

import { pool } from '../config/database.js';

export async function runJournalNotesTests() {
  console.log('\n🏃 Running Trader\'s Diary & Journal Notes Tests...');

  const testUserId = '00000000-0000-0000-0000-0000000a0002';

  try {
    // Ensure table exists
    await pool.query(`
      CREATE TABLE IF NOT EXISTS trading_journal_notes (
        id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        title            VARCHAR(255) NOT NULL,
        category         VARCHAR(50) NOT NULL DEFAULT 'DAILY_PREP',
        mood             VARCHAR(50) DEFAULT 'FOCUSED',
        session          VARCHAR(50) DEFAULT 'NEW_YORK',
        tags             TEXT[] DEFAULT '{}',
        content          TEXT NOT NULL,
        checklist        JSONB DEFAULT '[]',
        chart_url        TEXT,
        key_lesson       TEXT,
        rating           INTEGER DEFAULT 8 CHECK (rating >= 1 AND rating <= 10),
        is_pinned        BOOLEAN DEFAULT FALSE,
        entry_date       DATE NOT NULL DEFAULT CURRENT_DATE,
        created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    // Ensure test user exists
    await pool.query(
      `INSERT INTO users (id, email, password_hash, tier)
       VALUES ($1, 'journal_notes_test@sentio.trade', 'hash123', 'STRATEGIST')
       ON CONFLICT (id) DO NOTHING`,
      [testUserId]
    );

    // Clean prior test notes
    await pool.query('DELETE FROM trading_journal_notes WHERE user_id = $1', [testUserId]);

    // Test 1: Insert Pre-Market Note
    const note1 = await pool.query(
      `INSERT INTO trading_journal_notes (
        user_id, title, category, mood, session, tags, content, checklist,
        chart_url, key_lesson, rating, is_pinned, entry_date
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING *`,
      [
        testUserId,
        'Pre-Market Gameplan: BTC 64K Liquidity Sweep',
        'DAILY_PREP',
        'FOCUSED',
        'NEW_YORK',
        ['BTC', 'KeyLevel', 'Patience'],
        'Watching for Monday low sweep before considering any longs. If 63.8k fails to hold, wait for daily close.',
        JSON.stringify([
          { text: 'Wait for 15m candle close confirmation', checked: true },
          { text: 'Max 2% risk on the trade', checked: true },
          { text: 'No revenge trades if stopped', checked: false },
        ]),
        'https://tradingview.com/x/example123',
        'Never short into major HTF support without confirmed breakdown.',
        9,
        true,
        '2026-09-19',
      ]
    );

    if (note1.rowCount !== 1 || note1.rows[0].title !== 'Pre-Market Gameplan: BTC 64K Liquidity Sweep') {
      throw new Error('Failed to create pre-market journal note');
    }
    console.log('✅ Test 1 Passed: Pre-market journal note created with checklist and key lesson.');

    const noteId = note1.rows[0].id;

    // Test 2: Insert Tilt / Psychology Note
    await pool.query(
      `INSERT INTO trading_journal_notes (
        user_id, title, category, mood, session, tags, content, checklist,
        chart_url, key_lesson, rating, is_pinned, entry_date
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
      [
        testUserId,
        'Mid-Day Tilt Check: Caught myself getting bored',
        'PSYCHOLOGY',
        'FOMO',
        'NEW_YORK',
        ['Tilt', 'Discipline'],
        'Market was chopping between 64.2k and 64.5k. Almost clicked market buy on 1m chart. Closed terminal and went for a 15-minute walk.',
        JSON.stringify([
          { text: 'Recognize boredom before clicking order button', checked: true },
          { text: 'Step away from screen for 15 mins', checked: true },
        ]),
        null,
        'Boredom is the #1 account killer. If the setup is not on the 1H/4H, do not invent it on the 1m.',
        7,
        false,
        '2026-09-19',
      ]
    );
    console.log('✅ Test 2 Passed: Psychology / tilt intervention note recorded.');

    // Test 3: Query with pinned ordering
    const listRes = await pool.query(
      `SELECT * FROM trading_journal_notes WHERE user_id = $1 ORDER BY is_pinned DESC, entry_date DESC, created_at DESC`,
      [testUserId]
    );

    if (listRes.rows.length !== 2 || !listRes.rows[0].is_pinned) {
      throw new Error('Pinned notes should appear first in timeline');
    }
    console.log('✅ Test 3 Passed: Timeline query ordered pinned entries to the top.');

    // Test 4: Update note
    await pool.query(
      `UPDATE trading_journal_notes SET rating = 10, content = 'Updated debrief content.' WHERE id = $1`,
      [noteId]
    );
    const updated = await pool.query('SELECT * FROM trading_journal_notes WHERE id = $1', [noteId]);
    if (updated.rows[0].rating !== 10) {
      throw new Error('Failed to update journal note');
    }
    console.log('✅ Test 4 Passed: Journal note updated successfully.');

    // Test 5: Lessons bank extraction
    const lessonsRes = await pool.query(
      `SELECT id, title, key_lesson FROM trading_journal_notes 
       WHERE user_id = $1 AND key_lesson IS NOT NULL AND TRIM(key_lesson) != ''`,
      [testUserId]
    );
    if (lessonsRes.rows.length !== 2) {
      throw new Error(`Expected 2 lessons, got ${lessonsRes.rows.length}`);
    }
    console.log('✅ Test 5 Passed: Lessons bank aggregated key insights across entries.');

    // Test 6: Delete note
    await pool.query('DELETE FROM trading_journal_notes WHERE id = $1', [noteId]);
    const remaining = await pool.query('SELECT COUNT(*) FROM trading_journal_notes WHERE user_id = $1', [testUserId]);
    if (parseInt(remaining.rows[0].count, 10) !== 1) {
      throw new Error('Failed to delete journal note');
    }
    console.log('✅ Test 6 Passed: Journal note deleted cleanly.');

    // Cleanup
    await pool.query('DELETE FROM trading_journal_notes WHERE user_id = $1', [testUserId]);
    console.log('🎉 Trader\'s Diary & Journal Notes tests finished successfully.');
  } catch (err: any) {
    console.error('❌ Journal Notes test failure:', err.message);
    throw err;
  }
}
