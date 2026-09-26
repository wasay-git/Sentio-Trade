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

// Clean up any previously seeded dummy reviews if present
query(`
  DELETE FROM user_reviews 
  WHERE user_name IN ('Marcus V.', 'Elena R.', 'David K.')
     OR review_text LIKE '%Sentio completely broke my habit%'
     OR review_text LIKE '%The 3-pane trading journal%'
     OR review_text LIKE '%Sub-second Binance WebSocket%'
`).catch(() => {});

// Ensure review_text is nullable if table already created
query(`
  ALTER TABLE user_reviews ALTER COLUMN review_text DROP NOT NULL;
`).catch(() => {});

// In-memory fallback if Postgres is offline in local development
const inMemoryReviews: Array<{
  id: string;
  user_name: string;
  trading_style?: string;
  rating: number;
  review_text: string;
  allow_display: boolean;
  created_at: string;
}> = [];

// POST /api/reviews — Submit a new review
reviewRoutes.post('/', async (req: Request, res: Response) => {
  try {
    const { userName, tradingStyle, rating, reviewText, allowDisplay } = req.body;
    const userId = (req as any).user?.userId || null;

    if (!userName || !userName.trim()) {
      return res.status(400).json({ success: false, error: 'Name is required' });
    }
    
    // Review text is now optional (traders may submit only star ratings)
    const cleanText = (reviewText || '').trim();
    const cleanRating = Math.max(1, Math.min(5, parseInt(rating || 5, 10)));
    const cleanStyle = tradingStyle?.trim() || null;
    const shouldDisplay = allowDisplay !== undefined ? Boolean(allowDisplay) : true;

    try {
      const rows = await query(
        `INSERT INTO user_reviews (user_id, user_name, trading_style, rating, review_text, allow_display)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [
          userId,
          userName.trim(),
          cleanStyle,
          cleanRating,
          cleanText,
          shouldDisplay,
        ]
      );
      return res.json({ success: true, data: rows[0] });
    } catch (dbErr: any) {
      console.warn('[Reviews] DB unavailable, saving to in-memory store:', dbErr.message);
      const newReview = {
        id: `rev-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        user_name: userName.trim(),
        trading_style: cleanStyle || undefined,
        rating: cleanRating,
        review_text: cleanText,
        allow_display: shouldDisplay,
        created_at: new Date().toISOString(),
      };
      inMemoryReviews.unshift(newReview);
      return res.json({ success: true, data: newReview });
    }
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
  } catch (dbErr: any) {
    const visible = inMemoryReviews.filter((r) => r.allow_display);
    return res.json({ success: true, data: visible });
  }
});
