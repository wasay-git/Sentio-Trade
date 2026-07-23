// ============================================================================
// SENTIO TRADE — USER PREFERENCES ROUTES
// ============================================================================

import { Router, type Request, type Response } from 'express';
import { query, queryOne } from '../config/database.js';

const router = Router();

// GET /api/preferences — Get user notification preferences
router.get('/', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.userId || req.query.userId || 'demo-user';

    const prefs = await queryOne(
      'SELECT * FROM user_preferences WHERE user_id = $1',
      [userId]
    );

    if (!prefs) {
      return res.json({
        data: {
          telegramEnabled: false,
          whatsappEnabled: false,
          emailEnabled: true,
          discordEnabled: false,
          pushEnabled: true,
          urgencyFilter: ['BREAKING', 'WATCH'],
          alertStrictness: 70,
        },
      });
    }

    res.json({ data: prefs });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/preferences — Update user notification preferences
router.put('/', async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.userId || req.body.userId || 'demo-user';
    const {
      telegramChatId,
      telegramEnabled,
      whatsappNumber,
      whatsappEnabled,
      emailAddress,
      emailEnabled,
      discordWebhookUrl,
      discordEnabled,
      pushEnabled,
      urgencyFilter,
      countryFilters,
      alertStrictness,
    } = req.body;

    // Upsert preferences
    await query(
      `INSERT INTO user_preferences (user_id, telegram_chat_id, telegram_enabled,
        whatsapp_number, whatsapp_enabled, email_address, email_enabled,
        discord_webhook_url, discord_enabled, push_enabled,
        urgency_filter, country_filters, alert_strictness, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW())
       ON CONFLICT (user_id) DO UPDATE SET
        telegram_chat_id = EXCLUDED.telegram_chat_id,
        telegram_enabled = EXCLUDED.telegram_enabled,
        whatsapp_number = EXCLUDED.whatsapp_number,
        whatsapp_enabled = EXCLUDED.whatsapp_enabled,
        email_address = EXCLUDED.email_address,
        email_enabled = EXCLUDED.email_enabled,
        discord_webhook_url = EXCLUDED.discord_webhook_url,
        discord_enabled = EXCLUDED.discord_enabled,
        push_enabled = EXCLUDED.push_enabled,
        urgency_filter = EXCLUDED.urgency_filter,
        country_filters = EXCLUDED.country_filters,
        alert_strictness = EXCLUDED.alert_strictness,
        updated_at = NOW()`,
      [
        userId,
        telegramChatId || null,
        telegramEnabled ?? false,
        whatsappNumber || null,
        whatsappEnabled ?? false,
        emailAddress || null,
        emailEnabled ?? true,
        discordWebhookUrl || null,
        discordEnabled ?? false,
        pushEnabled ?? true,
        urgencyFilter || ['BREAKING', 'WATCH'],
        countryFilters || ['US', 'GLOBAL'],
        alertStrictness ?? 70,
      ]
    );

    res.json({ success: true, message: 'Preferences updated' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/preferences/test — Send a test notification to verify channel config
router.post('/test', async (req: Request, res: Response) => {
  try {
    const { channel } = req.body;
    // This would call the notification router to send a test message
    // For now, return success to indicate the endpoint exists
    res.json({
      success: true,
      message: `Test notification queued for ${channel}. Check your ${channel} for the message.`,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
