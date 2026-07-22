// ============================================================================
// SENTIO TRADE — EMAIL / GMAIL DELIVERY CHANNEL
// ============================================================================

import nodemailer from 'nodemailer';
import { config } from '../../config/index.js';
import type { AlertPayload, UserPreferences } from '../../types/index.js';
import type { NotificationChannel } from '../notificationRouter.js';

export class EmailChannel implements NotificationChannel {
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: config.channels.email.host,
      port: config.channels.email.port,
      secure: false,
      auth: {
        user: config.channels.email.user,
        pass: config.channels.email.password,
      },
    });
  }

  async send(userId: string, prefs: UserPreferences, payload: AlertPayload): Promise<boolean> {
    if (!prefs.emailAddress) {
      console.warn('[Email] No email address configured for user');
      return false;
    }

    const urgencyColor = payload.urgency === 'BREAKING' ? '#ef4444'
      : payload.urgency === 'WATCH' ? '#f59e0b' : '#64748b';

    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; background: #0a0e18; color: #e2e8f0; padding: 24px; border-radius: 12px;">
        <div style="text-align: center; margin-bottom: 20px;">
          <span style="font-size: 24px; font-weight: 800; background: linear-gradient(to right, #6366f1, #06b6d4); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">⚡ Sentio Trade</span>
        </div>

        <div style="background: ${urgencyColor}22; border-left: 4px solid ${urgencyColor}; padding: 16px; border-radius: 8px; margin-bottom: 16px;">
          <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: ${urgencyColor}; margin-bottom: 4px;">${payload.urgency} CONFLUENCE ALERT</div>
          <div style="font-size: 16px; font-weight: 700; color: #ffffff;">${payload.title}</div>
        </div>

        <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px;">
          <tr>
            <td style="padding: 8px 0; color: #94a3b8; font-size: 12px; width: 100px;">Price</td>
            <td style="padding: 8px 0; color: #10b981; font-weight: 700;">${payload.priceState}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #94a3b8; font-size: 12px;">Volume</td>
            <td style="padding: 8px 0; color: #06b6d4; font-weight: 700;">${payload.volumeState}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #94a3b8; font-size: 12px;">Technical</td>
            <td style="padding: 8px 0; color: #f8fafc; font-weight: 700;">${payload.technicalState}</td>
          </tr>
        </table>

        ${payload.newsContext ? `
          <div style="background: rgba(255,255,255,0.05); padding: 12px; border-radius: 8px; margin-bottom: 16px;">
            <div style="font-size: 11px; color: #94a3b8; font-weight: 700; margin-bottom: 4px;">📰 NEWS CONTEXT</div>
            <div style="font-size: 14px; color: #e2e8f0;">${payload.newsContext}</div>
          </div>
        ` : ''}

        <div style="font-size: 13px; color: #94a3b8; margin-bottom: 16px;">
          <strong>Why It Matters:</strong> ${payload.whyItMatters}
        </div>

        ${payload.historicalPrecedent ? `
          <div style="background: rgba(16,185,129,0.1); padding: 12px; border-radius: 8px; margin-bottom: 16px; border: 1px solid rgba(16,185,129,0.3);">
            <div style="font-size: 11px; color: #10b981; font-weight: 700; margin-bottom: 4px;">📜 HISTORICAL PRECEDENT</div>
            <div style="font-size: 13px; color: #10b981;">${payload.historicalPrecedent}</div>
          </div>
        ` : ''}

        <div style="font-size: 12px; color: #64748b; text-align: center; margin-top: 24px; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 16px;">
          Sentio Trade Intelligence Engine — Market data only, not financial advice.
        </div>
      </div>
    `;

    try {
      await this.transporter.sendMail({
        from: `"Sentio Trade Alerts" <${config.channels.email.from}>`,
        to: prefs.emailAddress,
        subject: `[${payload.urgency}] ${payload.title}`,
        html,
      });

      console.log(`[Email] Alert sent to ${prefs.emailAddress}`);
      return true;
    } catch (err: any) {
      console.error('[Email] Send failed:', err.message);
      return false;
    }
  }
}
