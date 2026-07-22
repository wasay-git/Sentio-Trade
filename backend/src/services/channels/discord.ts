// ============================================================================
// SENTIO TRADE — DISCORD DELIVERY CHANNEL (Webhook)
// ============================================================================

import { config } from '../../config/index.js';
import type { AlertPayload, UserPreferences } from '../../types/index.js';
import type { NotificationChannel } from '../notificationRouter.js';

export class DiscordChannel implements NotificationChannel {
  async send(userId: string, prefs: UserPreferences, payload: AlertPayload): Promise<boolean> {
    if (!prefs.discordWebhookUrl) {
      console.warn('[Discord] No webhook URL configured for user');
      return false;
    }

    const urgencyColor = payload.urgency === 'BREAKING' ? 0xef4444
      : payload.urgency === 'WATCH' ? 0xf59e0b : 0x64748b;

    const embed = {
      embeds: [{
        title: `⚡ ${payload.title}`,
        color: urgencyColor,
        fields: [
          { name: '📍 Price', value: payload.priceState, inline: true },
          { name: '📊 Volume', value: payload.volumeState, inline: true },
          { name: '📈 Technical', value: payload.technicalState, inline: true },
          { name: '📰 News Context', value: payload.newsContext || 'N/A', inline: false },
          { name: '💡 Why It Matters', value: payload.whyItMatters, inline: false },
          ...(payload.historicalPrecedent ? [{ name: '📜 Historical Precedent', value: payload.historicalPrecedent, inline: false }] : []),
          { name: '🎯 Watch Next', value: payload.watchNext, inline: false },
        ],
        footer: { text: 'Sentio Trade Intelligence Engine' },
        timestamp: new Date().toISOString(),
      }],
    };

    try {
      const response = await fetch(prefs.discordWebhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(embed),
      });

      if (!response.ok) {
        console.error('[Discord] Webhook error:', response.status);
        return false;
      }

      console.log(`[Discord] Alert sent via webhook`);
      return true;
    } catch (err: any) {
      console.error('[Discord] Send failed:', err.message);
      return false;
    }
  }
}
