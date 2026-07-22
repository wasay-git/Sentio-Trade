// ============================================================================
// SENTIO TRADE — WHATSAPP DELIVERY CHANNEL (Twilio)
// ============================================================================

import { config } from '../../config/index.js';
import type { AlertPayload, UserPreferences } from '../../types/index.js';
import { formatAlertMessage, type NotificationChannel } from '../notificationRouter.js';

export class WhatsAppChannel implements NotificationChannel {
  async send(userId: string, prefs: UserPreferences, payload: AlertPayload): Promise<boolean> {
    const { accountSid, authToken, fromNumber } = config.channels.whatsapp;

    if (!accountSid || !authToken || !prefs.whatsappNumber) {
      console.warn('[WhatsApp] Twilio credentials or user number not configured');
      return false;
    }

    const message = formatAlertMessage(payload);
    const url = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': 'Basic ' + Buffer.from(`${accountSid}:${authToken}`).toString('base64'),
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          From: `whatsapp:${fromNumber}`,
          To: `whatsapp:${prefs.whatsappNumber}`,
          Body: message,
        }).toString(),
      });

      if (!response.ok) {
        const err = await response.text();
        console.error('[WhatsApp] Twilio error:', err);
        return false;
      }

      console.log(`[WhatsApp] Alert sent to ${prefs.whatsappNumber}`);
      return true;
    } catch (err: any) {
      console.error('[WhatsApp] Send failed:', err.message);
      return false;
    }
  }
}
