// ============================================================================
// SENTIO TRADE — COPILOT ("TRADE BRO") ROUTES
// REST endpoints for chat interaction, onboarding discovery, and Trader DNA memory
// ============================================================================

import { Router, type Request, type Response } from 'express';
import { copilotService } from '../services/copilotService.js';

const router = Router();

function getUserId(req: Request): string {
  const user = (req as any).user;
  return user?.userId || (req.query.userId as string) || (req.body?.userId as string) || 'demo-user';
}

/**
 * GET /api/copilot/profile
 * Get current trader's DNA profile and onboarding status
 */
router.get('/profile', async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    const profile = await copilotService.getProfile(userId);
    res.json({ success: true, data: profile });
  } catch (err: any) {
    console.error('[CopilotRoute] getProfile error:', err);
    res.status(500).json({ error: err.message || 'Failed to fetch trader profile' });
  }
});

/**
 * PUT /api/copilot/profile
 * Manually update/calibrate trader DNA
 */
router.put('/profile', async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    const updated = await copilotService.updateProfile(userId, req.body);
    res.json({ success: true, data: updated });
  } catch (err: any) {
    console.error('[CopilotRoute] updateProfile error:', err);
    res.status(500).json({ error: err.message || 'Failed to update trader profile' });
  }
});

/**
 * GET /api/copilot/sessions
 * Fetch all chat sessions for the user
 */
router.get('/sessions', async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    const sessions = await copilotService.getSessions(userId);
    res.json({ success: true, data: sessions });
  } catch (err: any) {
    console.error('[CopilotRoute] getSessions error:', err);
    res.status(500).json({ error: err.message || 'Failed to fetch chat sessions' });
  }
});

/**
 * POST /api/copilot/sessions
 * Create a new chat session thread
 */
router.post('/sessions', async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    const title = req.body?.title || 'New Discussion';
    const session = await copilotService.createSession(userId, title);
    res.json({ success: true, data: session });
  } catch (err: any) {
    console.error('[CopilotRoute] createSession error:', err);
    res.status(500).json({ error: err.message || 'Failed to create chat session' });
  }
});

/**
 * DELETE /api/copilot/sessions/:sessionId
 * Delete a specific chat session and all its messages
 */
router.delete('/sessions/:sessionId', async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    const sessionId = req.params.sessionId as string;
    await copilotService.deleteSession(userId, sessionId);
    res.json({ success: true, message: 'Chat session deleted successfully' });
  } catch (err: any) {
    console.error('[CopilotRoute] deleteSession error:', err);
    res.status(500).json({ error: err.message || 'Failed to delete chat session' });
  }
});

/**
 * GET /api/copilot/history
 * Fetch recent chat history, optionally filtered by session
 */
router.get('/history', async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    const limit = parseInt(req.query.limit as string) || 50;
    const sessionId = req.query.sessionId as string | undefined;
    const messages = await copilotService.getMessages(userId, limit, sessionId);
    res.json({ success: true, data: messages });
  } catch (err: any) {
    console.error('[CopilotRoute] getHistory error:', err);
    res.status(500).json({ error: err.message || 'Failed to fetch messages' });
  }
});

/**
 * POST /api/copilot/message
 * Send a message or chart screenshot to Trade Bro Copilot
 */
router.post('/message', async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    const { message, sessionId, imageUrl } = req.body;

    if ((!message || typeof message !== 'string' || message.trim().length === 0) && !imageUrl) {
      res.status(400).json({ error: 'Message content or image is required' });
      return;
    }

    const responseMessage = await copilotService.processMessage(
      userId,
      (message || '').trim(),
      sessionId,
      imageUrl
    );
    res.json({ success: true, data: responseMessage });
  } catch (err: any) {
    console.error('[CopilotRoute] processMessage error:', err);
    res.status(500).json({ error: err.message || 'Failed to process message' });
  }
});

/**
 * POST /api/copilot/reset
 * Reset onboarding discovery and wipe chat history
 */
router.post('/reset', async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    await copilotService.resetProfile(userId);
    res.json({ success: true, message: 'Trader DNA and copilot history reset successfully' });
  } catch (err: any) {
    console.error('[CopilotRoute] reset error:', err);
    res.status(500).json({ error: err.message || 'Failed to reset profile' });
  }
});

/**
 * DELETE /api/copilot/history
 * Clear chat history only (or for a specific session)
 */
router.delete('/history', async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    const sessionId = req.query.sessionId as string | undefined;
    await copilotService.clearMessages(userId, sessionId);
    res.json({ success: true, message: 'Chat history cleared successfully' });
  } catch (err: any) {
    console.error('[CopilotRoute] clearHistory error:', err);
    res.status(500).json({ error: err.message || 'Failed to clear history' });
  }
});

/**
 * GET /api/copilot/klines
 * Fetch historical candlestick data for lightweight-charts rendering
 */
router.get('/klines', async (req: Request, res: Response) => {
  try {
    const symbol = ((req.query.symbol as string) || 'BTCUSDT').toUpperCase().replace(/[\/\s]/g, '');
    const interval = (req.query.interval as string) || '15m';
    const limit = Math.min(parseInt(req.query.limit as string) || 100, 300);

    const isFutures = symbol.endsWith('_PERP');
    const base = isFutures ? symbol.replace(/_PERP/i, '') : symbol;
    const url = isFutures
      ? `https://fapi.binance.com/fapi/v1/klines?symbol=${base}&interval=${interval}&limit=${limit}`
      : `https://api.binance.com/api/v3/klines?symbol=${base}&interval=${interval}&limit=${limit}`;

    const fetchRes = await fetch(url);
    if (!fetchRes.ok) {
      const fallbackCandles = generateFallbackCandles(symbol, limit);
      res.json({ success: true, data: fallbackCandles });
      return;
    }

    const rawData = (await fetchRes.json()) as any[];
    const candles = rawData.map((c) => ({
      time: Math.floor(c[0] / 1000), // UNIX timestamp in seconds
      open: parseFloat(c[1]),
      high: parseFloat(c[2]),
      low: parseFloat(c[3]),
      close: parseFloat(c[4]),
      volume: parseFloat(c[5]),
    }));

    res.json({ success: true, data: candles });
  } catch (err: any) {
    console.warn('[CopilotRoute] klines fetch fallback:', err.message);
    const symbol = ((req.query.symbol as string) || 'BTCUSDT').toUpperCase();
    res.json({ success: true, data: generateFallbackCandles(symbol, 80) });
  }
});

function generateFallbackCandles(symbol: string, count = 80) {
  let basePrice = symbol.includes('ETH') ? 2700 : symbol.includes('SOL') ? 140 : 85000;
  const now = Math.floor(Date.now() / 1000);
  const intervalSeconds = 900; // 15m
  const candles = [];

  for (let i = count; i >= 0; i--) {
    const time = now - i * intervalSeconds;
    const change = (Math.random() - 0.49) * (basePrice * 0.004);
    const open = basePrice;
    const close = basePrice + change;
    const high = Math.max(open, close) + Math.random() * (basePrice * 0.002);
    const low = Math.min(open, close) - Math.random() * (basePrice * 0.002);
    const volume = Math.floor(Math.random() * 500) + 100;
    basePrice = close;

    candles.push({
      time,
      open: parseFloat(open.toFixed(2)),
      high: parseFloat(high.toFixed(2)),
      low: parseFloat(low.toFixed(2)),
      close: parseFloat(close.toFixed(2)),
      volume,
    });
  }
  return candles;
}

export default router;
