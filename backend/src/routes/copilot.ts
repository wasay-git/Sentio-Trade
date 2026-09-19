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
 * GET /api/copilot/history
 * Fetch recent chat history
 */
router.get('/history', async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    const limit = parseInt(req.query.limit as string) || 50;
    const messages = await copilotService.getMessages(userId, limit);
    res.json({ success: true, data: messages });
  } catch (err: any) {
    console.error('[CopilotRoute] getHistory error:', err);
    res.status(500).json({ error: err.message || 'Failed to fetch messages' });
  }
});

/**
 * POST /api/copilot/message
 * Send a message to Trade Bro Copilot
 */
router.post('/message', async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    const { message } = req.body;

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      res.status(400).json({ error: 'Message content is required' });
      return;
    }

    const responseMessage = await copilotService.processMessage(userId, message.trim());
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
 * Clear chat history only
 */
router.delete('/history', async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    await copilotService.clearMessages(userId);
    res.json({ success: true, message: 'Chat history cleared successfully' });
  } catch (err: any) {
    console.error('[CopilotRoute] clearHistory error:', err);
    res.status(500).json({ error: err.message || 'Failed to clear history' });
  }
});

export default router;
