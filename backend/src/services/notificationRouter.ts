// ============================================================================
// SENTIO TRADE — MULTI-CHANNEL NOTIFICATION ROUTER
// Routes triggered alerts to user-preferred channels:
// Telegram, WhatsApp, Email/Gmail, Discord, In-App WebSocket Push
// ============================================================================

import { config } from '../config/index.js';
import type { AlertPayload, AlertRule, ChannelType, UserPreferences } from '../types/index.js';
import { WhatsAppChannel } from './channels/whatsapp.js';
import { EmailChannel } from './channels/email.js';

export interface NotificationChannel {
  send(userId: string, preferences: UserPreferences, payload: AlertPayload): Promise<boolean>;
}

export class NotificationRouter {
  private channels: Map<ChannelType, NotificationChannel> = new Map();

  constructor() {
    this.channels.set('WHATSAPP', new WhatsAppChannel());
    this.channels.set('EMAIL', new EmailChannel());
  }

  /**
   * Route an alert payload to all channels specified in the rule,
   * filtered by user preferences and enabled status.
   */
  async dispatch(
    rule: AlertRule,
    preferences: UserPreferences,
    payload: AlertPayload
  ): Promise<{ sent: ChannelType[]; failed: ChannelType[] }> {
    const sent: ChannelType[] = [];
    const failed: ChannelType[] = [];

    for (const channelType of rule.channels) {
      // Check if user has this channel enabled
      if (!this.isChannelEnabled(channelType, preferences)) {
        continue;
      }

      const channel = this.channels.get(channelType);
      if (!channel) continue;

      // Exponential-backoff delivery retries (up to 3 attempts) for network resilience
      let delivered = false;
      const MAX_RETRIES = 3;
      const RETRY_DELAYS = [0, 1000, 2500];

      for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
        if (attempt > 1) {
          await new Promise((resolve) => setTimeout(resolve, RETRY_DELAYS[attempt - 1]));
        }

        try {
          const success = await channel.send(preferences.userId, preferences, payload);
          if (success) {
            delivered = true;
            sent.push(channelType);
            break;
          }
        } catch (err: any) {
          console.warn(`[Notify] ${channelType} delivery attempt ${attempt}/${MAX_RETRIES} failed:`, err.message);
        }
      }

      if (!delivered) {
        console.error(`[Notify] ${channelType} delivery failed after ${MAX_RETRIES} attempts.`);
        failed.push(channelType);
      }
    }

    console.log(`[Notify] Alert for $${payload.symbol} dispatched to ${sent.length} channels`);
    return { sent, failed };
  }

  private isChannelEnabled(channel: ChannelType, prefs: UserPreferences): boolean {
    switch (channel) {
      case 'TELEGRAM': return prefs.telegramEnabled && !!prefs.telegramChatId;
      case 'WHATSAPP': return prefs.whatsappEnabled && !!prefs.whatsappNumber;
      case 'EMAIL': return prefs.emailEnabled && !!prefs.emailAddress;
      case 'DISCORD': return prefs.discordEnabled && !!prefs.discordWebhookUrl;
      case 'IN_APP': return prefs.pushEnabled;
      default: return false;
    }
  }
}

/**
 * Format a standardized alert message for text-based channels.
 */
export function formatAlertMessage(payload: AlertPayload): string {
  const urgencyEmoji = payload.urgency === 'BREAKING' ? '🚨' : payload.urgency === 'WATCH' ? '⚡' : 'ℹ️';

  return [
    `${urgencyEmoji} SENTIO TRADE CONFLUENCE ALERT`,
    ``,
    `Asset: $${payload.symbol}`,
    `Title: ${payload.title}`,
    ``,
    `📍 What Happened:`,
    payload.newsContext,
    ``,
    `📊 Confluence Metrics:`,
    `• Price: ${payload.priceState}`,
    `• Volume: ${payload.volumeState}`,
    `• Technical: ${payload.technicalState}`,
    ``,
    `💡 Why It Matters:`,
    payload.whyItMatters,
    payload.historicalPrecedent ? `\n📜 Historical Precedent:\n${payload.historicalPrecedent}` : '',
    ``,
    `🎯 Watch Next: ${payload.watchNext}`,
    ``,
    `— Sentio Trade Intelligence Engine`,
  ].filter(Boolean).join('\n');
}
