// ============================================================================
// SENTIO TRADE — TRADING JOURNAL ROUTES & PERFORMANCE ENGINE
// Endpoints for trade logging, auto P&L/R-multiple computation, and discipline metrics
// ============================================================================

import { Router, type Request, type Response } from 'express';
import { query, queryOne } from '../config/database.js';

const router = Router();

const DEMO_USER_ID = '00000000-0000-0000-0000-000000000000';

function normalizeUserId(userId?: string): string {
  if (!userId) return DEMO_USER_ID;
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId);
  return isUuid ? userId : DEMO_USER_ID;
}

function getUserId(req: Request): string {
  const user = (req as any).user;
  const raw = user?.userId || (req.query.userId as string) || (req.body?.userId as string);
  return normalizeUserId(raw);
}

async function ensureUserExists(userId: string): Promise<void> {
  if (userId === DEMO_USER_ID) {
    try {
      await query(
        `INSERT INTO users (id, email, password_hash, tier)
         VALUES ($1, 'demo@sentio.trade', 'demo_hash', 'STRATEGIST')
         ON CONFLICT (id) DO NOTHING`,
        [userId]
      );
    } catch {}
  }
}

/**
 * GET /api/journal
 * List journal entries with optional filters
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    await ensureUserExists(userId);

    const { symbol, outcome, limit = '100', offset = '0' } = req.query;

    let sql = `SELECT * FROM trading_journal_entries WHERE user_id = $1`;
    const params: any[] = [userId];

    if (symbol && typeof symbol === 'string' && symbol.trim()) {
      params.push(symbol.toUpperCase().trim());
      sql += ` AND symbol = $${params.length}`;
    }

    if (outcome && typeof outcome === 'string' && outcome.trim()) {
      params.push(outcome.toUpperCase().trim());
      sql += ` AND outcome = $${params.length}`;
    }

    sql += ` ORDER BY entered_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(parseInt(limit as string, 10) || 100, parseInt(offset as string, 10) || 0);

    const rows = await query(sql, params);

    res.json({
      success: true,
      data: rows.map(formatJournalRow),
    });
  } catch (err: any) {
    console.error('[JournalRoute] GET error:', err);
    res.status(500).json({ error: err.message || 'Failed to fetch journal entries' });
  }
});

/**
 * GET /api/journal/stats
 * Aggregate key performance metrics and psychological discipline index
 */
router.get('/stats', async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    await ensureUserExists(userId);

    const rows = await query(
      `SELECT * FROM trading_journal_entries WHERE user_id = $1 ORDER BY entered_at ASC`,
      [userId]
    );

    const entries = rows.map(formatJournalRow);
    const closed = entries.filter((e) => e.outcome !== 'OPEN');

    const totalTrades = closed.length;
    const wins = closed.filter((e) => e.outcome === 'WIN');
    const losses = closed.filter((e) => e.outcome === 'LOSS');
    const breakevens = closed.filter((e) => e.outcome === 'BREAKEVEN');

    const winRate = totalTrades > 0 ? (wins.length / totalTrades) * 100 : 0;

    const totalPnl = closed.reduce((acc, cur) => acc + (cur.pnl || 0), 0);
    const totalRMultiple = closed.reduce((acc, cur) => acc + (cur.rMultiple || 0), 0);
    const avgRMultiple = totalTrades > 0 ? totalRMultiple / totalTrades : 0;
    const avgPnl = totalTrades > 0 ? totalPnl / totalTrades : 0;

    const grossProfit = wins.reduce((acc, cur) => acc + (cur.pnl || 0), 0);
    const grossLoss = Math.abs(losses.reduce((acc, cur) => acc + (cur.pnl || 0), 0));
    const profitFactor = grossLoss > 0 ? grossProfit / grossLoss : (grossProfit > 0 ? 999 : 0);

    const avgWin = wins.length > 0 ? grossProfit / wins.length : 0;
    const avgLoss = losses.length > 0 ? grossLoss / losses.length : 0;
    const payoffRatio = avgLoss > 0 ? avgWin / avgLoss : (avgWin > 0 ? avgWin : 0);

    const bestTradePnl = closed.length > 0 ? Math.max(...closed.map((e) => e.pnl || 0)) : 0;
    const worstTradePnl = closed.length > 0 ? Math.min(...closed.map((e) => e.pnl || 0)) : 0;

    // Discipline Score: % of trades executed without FOMO or Revenge tags
    const disciplinedTrades = closed.filter(
      (e) => !e.emotionalState?.includes('FOMO') && !e.emotionalState?.includes('Revenge')
    );
    const disciplineScore = totalTrades > 0 ? (disciplinedTrades.length / totalTrades) * 100 : 100;

    // Emotion Breakdown
    const emotionMap = new Map<string, { count: number; wins: number; totalPnl: number }>();
    closed.forEach((e) => {
      const state = e.emotionalState || 'Calm / Neutral';
      const existing = emotionMap.get(state) || { count: 0, wins: 0, totalPnl: 0 };
      existing.count += 1;
      if (e.outcome === 'WIN') existing.wins += 1;
      existing.totalPnl += e.pnl || 0;
      emotionMap.set(state, existing);
    });

    const emotionBreakdown = Array.from(emotionMap.entries()).map(([emotion, data]) => ({
      emotion,
      count: data.count,
      winRate: data.count > 0 ? (data.wins / data.count) * 100 : 0,
      avgPnl: data.count > 0 ? data.totalPnl / data.count : 0,
    }));

    res.json({
      success: true,
      data: {
        totalTrades,
        winningTrades: wins.length,
        losingTrades: losses.length,
        breakevenTrades: breakevens.length,
        winRate: parseFloat(winRate.toFixed(1)),
        totalPnl: parseFloat(totalPnl.toFixed(2)),
        avgPnl: parseFloat(avgPnl.toFixed(2)),
        totalRMultiple: parseFloat(totalRMultiple.toFixed(2)),
        avgRMultiple: parseFloat(avgRMultiple.toFixed(2)),
        profitFactor: parseFloat(profitFactor.toFixed(2)),
        avgWin: parseFloat(avgWin.toFixed(2)),
        avgLoss: parseFloat(avgLoss.toFixed(2)),
        payoffRatio: parseFloat(payoffRatio.toFixed(2)),
        bestTradePnl: parseFloat(bestTradePnl.toFixed(2)),
        worstTradePnl: parseFloat(worstTradePnl.toFixed(2)),
        disciplineScore: parseFloat(disciplineScore.toFixed(1)),
        emotionBreakdown,
      },
    });
  } catch (err: any) {
    console.error('[JournalRoute] Stats error:', err);
    res.status(500).json({ error: err.message || 'Failed to compute journal stats' });
  }
});

/**
 * POST /api/journal
 * Create a new trade entry with auto-calculated P&L, percentage, and R-multiple
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    await ensureUserExists(userId);

    const {
      symbol,
      direction = 'LONG',
      entryPrice,
      exitPrice,
      stopLoss,
      takeProfit,
      positionSize,
      pnl: manualPnl,
      pnlPercentage: manualPnlPct,
      rMultiple: manualR,
      outcome: manualOutcome,
      setupConfluence = [],
      emotionalState,
      rating = 8,
      notes = '',
      lessonsLearned = '',
      enteredAt = new Date().toISOString(),
      exitedAt,
    } = req.body;

    if (!symbol || !entryPrice) {
      res.status(400).json({ error: 'Symbol and entry price are required' });
      return;
    }

    const entry = parseFloat(entryPrice);
    const exit = exitPrice !== undefined && exitPrice !== null ? parseFloat(exitPrice) : null;
    const sl = stopLoss !== undefined && stopLoss !== null ? parseFloat(stopLoss) : null;
    const tp = takeProfit !== undefined && takeProfit !== null ? parseFloat(takeProfit) : null;
    const size = positionSize !== undefined && positionSize !== null ? parseFloat(positionSize) : 1000;

    let computedPnlPct = manualPnlPct !== undefined ? parseFloat(manualPnlPct) : 0;
    let computedPnl = manualPnl !== undefined ? parseFloat(manualPnl) : 0;
    let computedR = manualR !== undefined ? parseFloat(manualR) : 0;
    let computedOutcome = manualOutcome || 'OPEN';

    if (exit !== null && !isNaN(exit)) {
      // Calculate return %
      if (direction === 'LONG') {
        computedPnlPct = ((exit - entry) / entry) * 100;
      } else {
        computedPnlPct = ((entry - exit) / entry) * 100;
      }

      // Calculate Dollar P&L
      computedPnl = (computedPnlPct / 100) * size;

      // Calculate R-multiple if stopLoss exists
      if (sl !== null && !isNaN(sl)) {
        const risk = Math.abs(entry - sl);
        const reward = direction === 'LONG' ? exit - entry : entry - exit;
        computedR = risk > 0 ? reward / risk : 0;
      }

      // Determine outcome
      if (!manualOutcome) {
        if (computedPnl > 0.01) computedOutcome = 'WIN';
        else if (computedPnl < -0.01) computedOutcome = 'LOSS';
        else computedOutcome = 'BREAKEVEN';
      }
    }

    const inserted = await queryOne<any>(
      `INSERT INTO trading_journal_entries (
        user_id, symbol, direction, entry_price, exit_price, stop_loss, take_profit,
        position_size, pnl, pnl_percentage, r_multiple, outcome, setup_confluence,
        emotional_state, rating, notes, lessons_learned, entered_at, exited_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
      RETURNING *`,
      [
        userId,
        symbol.toUpperCase().trim(),
        direction.toUpperCase(),
        entry,
        exit,
        sl,
        tp,
        size,
        parseFloat(computedPnl.toFixed(2)),
        parseFloat(computedPnlPct.toFixed(2)),
        parseFloat(computedR.toFixed(2)),
        computedOutcome,
        Array.isArray(setupConfluence) ? setupConfluence : [],
        emotionalState || 'Disciplined',
        parseInt(rating, 10) || 8,
        notes,
        lessonsLearned,
        enteredAt,
        exitedAt || (exit !== null ? new Date().toISOString() : null),
      ]
    );

    res.status(201).json({
      success: true,
      data: formatJournalRow(inserted),
    });
  } catch (err: any) {
    console.error('[JournalRoute] POST error:', err);
    res.status(500).json({ error: err.message || 'Failed to create journal entry' });
  }
});

/**
 * PUT /api/journal/:id
 * Update an existing journal entry
 */
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;

    const existing = await queryOne<any>(
      `SELECT * FROM trading_journal_entries WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );

    if (!existing) {
      res.status(404).json({ error: 'Journal entry not found' });
      return;
    }

    const body = req.body;
    const direction = body.direction || existing.direction;
    const entry = body.entryPrice !== undefined ? parseFloat(body.entryPrice) : parseFloat(existing.entry_price);
    const exit = body.exitPrice !== undefined ? parseFloat(body.exitPrice) : (existing.exit_price ? parseFloat(existing.exit_price) : null);
    const sl = body.stopLoss !== undefined ? parseFloat(body.stopLoss) : (existing.stop_loss ? parseFloat(existing.stop_loss) : null);
    const tp = body.takeProfit !== undefined ? parseFloat(body.takeProfit) : (existing.take_profit ? parseFloat(existing.take_profit) : null);
    const size = body.positionSize !== undefined ? parseFloat(body.positionSize) : parseFloat(existing.position_size || '1000');

    let pnl = existing.pnl ? parseFloat(existing.pnl) : 0;
    let pnlPct = existing.pnl_percentage ? parseFloat(existing.pnl_percentage) : 0;
    let rMult = existing.r_multiple ? parseFloat(existing.r_multiple) : 0;
    let outcome = body.outcome || existing.outcome;

    if (exit !== null && !isNaN(exit)) {
      pnlPct = direction === 'LONG' ? ((exit - entry) / entry) * 100 : ((entry - exit) / entry) * 100;
      pnl = (pnlPct / 100) * size;

      if (sl !== null && !isNaN(sl)) {
        const risk = Math.abs(entry - sl);
        const reward = direction === 'LONG' ? exit - entry : entry - exit;
        rMult = risk > 0 ? reward / risk : 0;
      }

      if (!body.outcome) {
        outcome = pnl > 0.01 ? 'WIN' : (pnl < -0.01 ? 'LOSS' : 'BREAKEVEN');
      }
    }

    const updated = await queryOne<any>(
      `UPDATE trading_journal_entries SET
        symbol = COALESCE($1, symbol),
        direction = $2,
        entry_price = $3,
        exit_price = $4,
        stop_loss = $5,
        take_profit = $6,
        position_size = $7,
        pnl = $8,
        pnl_percentage = $9,
        r_multiple = $10,
        outcome = $11,
        setup_confluence = COALESCE($12, setup_confluence),
        emotional_state = COALESCE($13, emotional_state),
        rating = COALESCE($14, rating),
        notes = COALESCE($15, notes),
        lessons_learned = COALESCE($16, lessons_learned),
        exited_at = COALESCE($17, exited_at),
        updated_at = NOW()
      WHERE id = $18 AND user_id = $19
      RETURNING *`,
      [
        body.symbol ? body.symbol.toUpperCase().trim() : null,
        direction,
        entry,
        exit,
        sl,
        tp,
        size,
        parseFloat(pnl.toFixed(2)),
        parseFloat(pnlPct.toFixed(2)),
        parseFloat(rMult.toFixed(2)),
        outcome,
        body.setupConfluence,
        body.emotionalState,
        body.rating,
        body.notes,
        body.lessonsLearned,
        body.exitedAt,
        id,
        userId,
      ]
    );

    res.json({ success: true, data: formatJournalRow(updated) });
  } catch (err: any) {
    console.error('[JournalRoute] PUT error:', err);
    res.status(500).json({ error: err.message || 'Failed to update journal entry' });
  }
});

/**
 * DELETE /api/journal/:id
 * Delete a journal entry
 */
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;

    await query(`DELETE FROM trading_journal_entries WHERE id = $1 AND user_id = $2`, [id, userId]);
    res.json({ success: true, message: 'Trade entry deleted successfully' });
  } catch (err: any) {
    console.error('[JournalRoute] DELETE error:', err);
    res.status(500).json({ error: err.message || 'Failed to delete journal entry' });
  }
});

function formatJournalRow(r: any) {
  return {
    id: r.id,
    userId: r.user_id,
    symbol: r.symbol,
    direction: r.direction as 'LONG' | 'SHORT',
    entryPrice: parseFloat(r.entry_price),
    exitPrice: r.exit_price ? parseFloat(r.exit_price) : null,
    stopLoss: r.stop_loss ? parseFloat(r.stop_loss) : null,
    takeProfit: r.take_profit ? parseFloat(r.take_profit) : null,
    positionSize: parseFloat(r.position_size || '1000'),
    pnl: r.pnl !== null && r.pnl !== undefined ? parseFloat(r.pnl) : null,
    pnlPercentage: r.pnl_percentage !== null && r.pnl_percentage !== undefined ? parseFloat(r.pnl_percentage) : null,
    rMultiple: r.r_multiple !== null && r.r_multiple !== undefined ? parseFloat(r.r_multiple) : null,
    outcome: r.outcome as 'WIN' | 'LOSS' | 'BREAKEVEN' | 'OPEN',
    setupConfluence: r.setup_confluence || [],
    emotionalState: r.emotional_state || 'Disciplined',
    rating: r.rating || 8,
    notes: r.notes || '',
    lessonsLearned: r.lessons_learned || '',
    enteredAt: r.entered_at,
    exitedAt: r.exited_at,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

/**
 * GET /api/journal/notes
 * List diary/journal notes with optional filters (category, search, mood)
 */
router.get('/notes', async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    await ensureUserExists(userId);

    const { category, search, mood, limit = '100', offset = '0' } = req.query;

    let sql = `SELECT * FROM trading_journal_notes WHERE user_id = $1`;
    const params: any[] = [userId];

    if (category && typeof category === 'string' && category.trim() && category !== 'ALL') {
      params.push(category.trim());
      sql += ` AND category = $${params.length}`;
    }

    if (mood && typeof mood === 'string' && mood.trim() && mood !== 'ALL') {
      params.push(mood.trim());
      sql += ` AND mood = $${params.length}`;
    }

    if (search && typeof search === 'string' && search.trim()) {
      params.push(`%${search.trim().toLowerCase()}%`);
      sql += ` AND (LOWER(title) LIKE $${params.length} OR LOWER(content) LIKE $${params.length} OR LOWER(COALESCE(key_lesson, '')) LIKE $${params.length})`;
    }

    sql += ` ORDER BY is_pinned DESC, entry_date DESC, created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(parseInt(limit as string, 10) || 100, parseInt(offset as string, 10) || 0);

    const rows = await query(sql, params);
    res.json({
      success: true,
      data: rows.map(formatJournalNoteRow),
    });
  } catch (err: any) {
    console.error('[JournalNotesRoute] GET error:', err);
    res.status(500).json({ error: err.message || 'Failed to fetch journal notes' });
  }
});

/**
 * GET /api/journal/notes/:id
 * Get single journal note
 */
router.get('/notes/:id', async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;

    const row = await queryOne(
      `SELECT * FROM trading_journal_notes WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );

    if (!row) {
      res.status(404).json({ error: 'Journal note not found' });
      return;
    }

    res.json({ success: true, data: formatJournalNoteRow(row) });
  } catch (err: any) {
    console.error('[JournalNotesRoute] GET by ID error:', err);
    res.status(500).json({ error: err.message || 'Failed to fetch journal note' });
  }
});

/**
 * POST /api/journal/notes
 * Create new journal note
 */
router.post('/notes', async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    await ensureUserExists(userId);

    const {
      title,
      category = 'DAILY_PREP',
      mood = 'FOCUSED',
      session = 'NEW_YORK',
      tags = [],
      content = '',
      checklist = [],
      chartUrl,
      keyLesson,
      rating = 8,
      isPinned = false,
      entryDate = new Date().toISOString().split('T')[0],
    } = req.body;

    if (!title || !title.trim()) {
      res.status(400).json({ error: 'Title is required' });
      return;
    }

    const inserted = await queryOne(
      `INSERT INTO trading_journal_notes (
        user_id, title, category, mood, session, tags, content, checklist,
        chart_url, key_lesson, rating, is_pinned, entry_date
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
      RETURNING *`,
      [
        userId,
        title.trim(),
        category,
        mood,
        session,
        tags,
        content || '',
        JSON.stringify(checklist),
        chartUrl || null,
        keyLesson ? keyLesson.trim() : null,
        parseInt(rating, 10) || 8,
        Boolean(isPinned),
        entryDate,
      ]
    );

    res.status(201).json({ success: true, data: formatJournalNoteRow(inserted) });
  } catch (err: any) {
    console.error('[JournalNotesRoute] POST error:', err);
    res.status(500).json({ error: err.message || 'Failed to create journal note' });
  }
});

/**
 * PUT /api/journal/notes/:id
 * Update existing journal note
 */
router.put('/notes/:id', async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;

    const existing = await queryOne(
      `SELECT * FROM trading_journal_notes WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );

    if (!existing) {
      res.status(404).json({ error: 'Journal note not found' });
      return;
    }

    const {
      title = existing.title,
      category = existing.category,
      mood = existing.mood,
      session = existing.session,
      tags = existing.tags,
      content = existing.content,
      checklist = existing.checklist,
      chartUrl = existing.chart_url,
      keyLesson = existing.key_lesson,
      rating = existing.rating,
      isPinned = existing.is_pinned,
      entryDate = existing.entry_date,
    } = req.body;

    const updated = await queryOne(
      `UPDATE trading_journal_notes SET
        title = $1, category = $2, mood = $3, session = $4, tags = $5,
        content = $6, checklist = $7, chart_url = $8, key_lesson = $9,
        rating = $10, is_pinned = $11, entry_date = $12, updated_at = NOW()
       WHERE id = $13 AND user_id = $14
       RETURNING *`,
      [
        title.trim(),
        category,
        mood,
        session,
        tags,
        content,
        typeof checklist === 'string' ? checklist : JSON.stringify(checklist),
        chartUrl || null,
        keyLesson ? keyLesson.trim() : null,
        parseInt(rating, 10) || 8,
        Boolean(isPinned),
        entryDate,
        id,
        userId,
      ]
    );

    res.json({ success: true, data: formatJournalNoteRow(updated) });
  } catch (err: any) {
    console.error('[JournalNotesRoute] PUT error:', err);
    res.status(500).json({ error: err.message || 'Failed to update journal note' });
  }
});

/**
 * PATCH /api/journal/notes/:id/pin
 * Toggle pinned status of journal note
 */
router.patch('/notes/:id/pin', async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;

    const updated = await queryOne(
      `UPDATE trading_journal_notes 
       SET is_pinned = NOT is_pinned, updated_at = NOW()
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [id, userId]
    );

    if (!updated) {
      res.status(404).json({ error: 'Journal note not found' });
      return;
    }

    res.json({ success: true, data: formatJournalNoteRow(updated) });
  } catch (err: any) {
    console.error('[JournalNotesRoute] PIN error:', err);
    res.status(500).json({ error: err.message || 'Failed to toggle pin' });
  }
});

/**
 * DELETE /api/journal/notes/:id
 * Delete journal note
 */
router.delete('/notes/:id', async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    const { id } = req.params;

    await query(
      `DELETE FROM trading_journal_notes WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );

    res.json({ success: true, message: 'Journal note deleted successfully' });
  } catch (err: any) {
    console.error('[JournalNotesRoute] DELETE error:', err);
    res.status(500).json({ error: err.message || 'Failed to delete journal note' });
  }
});

/**
 * GET /api/journal/lessons
 * Extract all key lessons and pinned rules for the Trader's Wisdom bank
 */
router.get('/lessons', async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    await ensureUserExists(userId);

    const rows = await query(
      `SELECT id, title, key_lesson, category, mood, entry_date, is_pinned, rating
       FROM trading_journal_notes
       WHERE user_id = $1 AND key_lesson IS NOT NULL AND TRIM(key_lesson) != ''
       ORDER BY is_pinned DESC, entry_date DESC`,
      [userId]
    );

    res.json({
      success: true,
      data: rows.map((r: any) => ({
        id: r.id,
        title: r.title,
        keyLesson: r.key_lesson,
        category: r.category,
        mood: r.mood,
        isPinned: Boolean(r.is_pinned),
        rating: r.rating,
        entryDate: r.entry_date ? String(r.entry_date).split('T')[0] : '',
      })),
    });
  } catch (err: any) {
    console.error('[JournalLessonsRoute] GET error:', err);
    res.status(500).json({ error: err.message || 'Failed to fetch lessons bank' });
  }
});

function formatJournalNoteRow(r: any) {
  return {
    id: r.id,
    userId: r.user_id,
    title: r.title,
    category: r.category,
    mood: r.mood,
    session: r.session,
    tags: r.tags || [],
    content: r.content || '',
    checklist: Array.isArray(r.checklist) ? r.checklist : (typeof r.checklist === 'string' ? JSON.parse(r.checklist) : []),
    chartUrl: r.chart_url,
    keyLesson: r.key_lesson,
    rating: r.rating !== null && r.rating !== undefined ? parseInt(r.rating, 10) : 8,
    isPinned: Boolean(r.is_pinned),
    entryDate: r.entry_date ? (r.entry_date instanceof Date ? r.entry_date.toISOString().split('T')[0] : String(r.entry_date).split('T')[0]) : new Date().toISOString().split('T')[0],
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export default router;

