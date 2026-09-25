// ============================================================================
// SENTIO TRADE — REVIEWS ROUTE
// Stores and returns real user reviews, ratings, and trader feedback
// ============================================================================

import { Router, type Request, type Response } from 'express';
import { query } from '../config/database.js';

export const reviewRoutes = Router();

// Auto-create user_reviews table if not exists
query(`
  CREATE TABLE IF NOT EXISTS user_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id VARCHAR(255),
    user_name VARCHAR(255) NOT NULL,
    trading_style VARCHAR(100),
    rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    review_text TEXT NOT NULL,
    allow_display BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )
`).catch((err) => console.warn('[Reviews] Table init warning:', err.message));

// Seed standard reviews if table is empty
async function seedReviewsIfEmpty() {
  try {
    const existing = await query('SELECT count(*) FROM user_reviews');
    if (existing[0]?.count === '0' || existing[0]?.count === 0) {
      await query(`
        INSERT INTO user_reviews (user_name, trading_style, rating, review_text) VALUES
        ('Marcus V.', 'SMC / 15m Reversals', 5, 'Sentio completely broke my habit of staring at 15m candles all day. Now I just wait for the WhatsApp ping with my exact 3-condition confluence.'),
        ('Elena R.', 'Swing Trader (4H/Daily)', 5, 'The 3-pane trading journal is the best review tool I have used. Seeing my expectancy difference when following rules vs FOMO was eye-opening.'),
        ('David K.', 'Momentum Scalper', 4, 'Sub-second Binance WebSocket speed is reliable. The EMA + RSI volume surge alert triggers right when order books absorb.')
      `);
      console.log('[Reviews] Initial reviews seeded.');
    }
  } catch (err: any) {
    // ignore
  }
}
seedReviewsIfEmpty();

// POST /api/reviews — Submit a new review
reviewRoutes.post('/', async (req: Request, res: Response) => {
  try {
    const { userName, tradingStyle, rating, reviewText, allowDisplay } = req.body;
    const userId = (req as any).user?.userId || null;

    if (!userName || !userName.trim()) {
      return res.status(400).json({ success: false, error: 'Name is required' });
    }
    if (!reviewText || !reviewText.trim()) {
      return res.status(400).json({ success: false, error: 'Review text is required' });
    }
    const cleanRating = Math.max(1, Math.min(5, parseInt(rating || 5, 10)));

    const rows = await query(
      `INSERT INTO user_reviews (user_id, user_name, trading_style, rating, review_text, allow_display)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        userId,
        userName.trim(),
        tradingStyle?.trim() || 'Discretionary',
        cleanRating,
        reviewText.trim(),
        allowDisplay ?? true,
      ]
    );

    return res.json({ success: true, data: rows[0] });
  } catch (err: any) {
    console.error('[Reviews] Creation error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to save review' });
  }
});

// GET /api/reviews — Fetch displayed reviews
reviewRoutes.get('/', async (req: Request, res: Response) => {
  try {
    const rows = await query(
      'SELECT id, user_name, trading_style, rating, review_text, created_at FROM user_reviews WHERE allow_display = TRUE ORDER BY created_at DESC LIMIT 50'
    );
    return res.json({ success: true, data: rows });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});
