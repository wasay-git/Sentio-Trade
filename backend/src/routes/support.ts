// ============================================================================
// SENTIO TRADE — SUPPORT TICKETS ROUTE
// Stores and manages user inquiries, bug reports, and indicator requests
// ============================================================================

import { Router, type Request, type Response } from 'express';
import { query } from '../config/database.js';

export const supportRoutes = Router();

// Auto-create support_tickets table if not exists
query(`
  CREATE TABLE IF NOT EXISTS support_tickets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id VARCHAR(255),
    email VARCHAR(255),
    category VARCHAR(50) NOT NULL,
    message TEXT NOT NULL,
    status VARCHAR(50) DEFAULT 'OPEN',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )
`).catch((err) => console.warn('[Support] Table init warning:', err.message));

// POST /api/support — Submit a new support ticket
supportRoutes.post('/', async (req: Request, res: Response) => {
  try {
    const { category, message, email } = req.body;
    const userId = (req as any).user?.userId || null;

    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, error: 'Message cannot be empty' });
    }

    const rows = await query(
      `INSERT INTO support_tickets (user_id, email, category, message, status)
       VALUES ($1, $2, $3, $4, 'OPEN')
       RETURNING *`,
      [userId, email || null, category || 'QUESTION', message.trim()]
    );

    console.log(`[Support] New ticket received: [${category}] from ${email || userId || 'guest'}`);
    return res.json({ success: true, data: rows[0] });
  } catch (err: any) {
    console.error('[Support] Ticket creation error:', err.message);
    return res.status(500).json({ success: false, error: 'Failed to record support ticket' });
  }
});

// GET /api/support — List recent tickets
supportRoutes.get('/', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.userId;
    const rows = userId
      ? await query('SELECT * FROM support_tickets WHERE user_id = $1 ORDER BY created_at DESC LIMIT 20', [userId])
      : await query('SELECT * FROM support_tickets ORDER BY created_at DESC LIMIT 20');

    return res.json({ success: true, data: rows });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message });
  }
});
