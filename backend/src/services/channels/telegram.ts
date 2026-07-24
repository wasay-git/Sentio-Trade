// ============================================================================
// SENTIO TRADE — TELEGRAM DELIVERY CHANNEL
// ============================================================================

import { config } from '../../config/index.js';
import type { AlertPayload, UserPreferences } from '../../types/index.js';
import { formatAlertMessage, type NotificationChannel } from '../notificationRouter.js';

export class TelegramChannel implements NotificationChannel {
  private botToken: string;
  private apiBase: string;

  constructor() {
    this.botToken = config.channels.telegram.botToken;
    this.apiBase = `https://api.telegram.org/bot${this.botToken}`;
  }

  async send(userId: string, prefs: UserPreferences, payload: AlertPayload): Promise<boolean> {
    if (!this.botToken || !prefs.telegramChatId) {
      console.warn('[Telegram] Bot token or chat ID not configured');
      return false;
    }

    const message = formatAlertMessage(payload);

    try {
      const response = await fetch(`${this.apiBase}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: prefs.telegramChatId,
          text: message,
          parse_mode: 'Markdown',
          disable_web_page_preview: true,
        }),
      });

      const result = await response.json() as any;
      if (!result.ok) {
        console.error('[Telegram] API error:', result.description);
        return false;
      }

      console.log(`[Telegram] Alert sent to chat ${prefs.telegramChatId}`);
      return true;
    } catch (err: any) {
      console.error('[Telegram] Send failed:', err.message);
      return false;
    }
  }
}
