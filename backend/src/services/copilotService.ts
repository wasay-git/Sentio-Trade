// ============================================================================
// SENTIO TRADE — COPILOT AI SERVICE ("TRADE BRO" DESK PEER & TRADE CRITIC)
// Provides:
// 1. First-time Trader DNA self-discovery onboarding & persistent deduction
// 2. Real-time market context grounding (live ticks, RSI, EMA, buyer/seller control)
// 3. Trade Critic: 10/10 Setup Rubric & Socratic blind-spot exposure
// 4. Strict scope filtering (deflects off-topic, welcomes greetings & FOMO support)
// ============================================================================

import OpenAI from 'openai';
import { config } from '../config/index.js';
import { query, queryOne } from '../config/database.js';
import { MarketDataService } from './marketData.js';
import type { MarketTick } from '../types/index.js';

export interface TraderProfile {
  id?: string;
  userId: string;
  onboardingCompleted: boolean;
  tradingStyle: string;
  preferredTimeframes: string[];
  riskTolerance: string;
  psychologicalPitfalls: string[];
  checklistPriorities: string[];
  dnaSummary: string;
  createdAt?: string;
  updatedAt?: string;
}

export type SetupRating = '10/10_GOD_TIER' | '9/10_PRIME' | '7/10_DECENT' | '5/10_MEDIOCRE' | 'SUB_5_FOMO_TRAP';

export interface CopilotMessage {
  id?: string;
  userId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  metadata?: {
    symbols?: string[];
    setupScore?: number;
    setupRating?: SetupRating;
    setupPillars?: {
      name: string;
      passed: boolean;
      note: string;
    }[];
    isOnboarding?: boolean;
    onboardingCompleted?: boolean;
    traderDna?: Partial<TraderProfile>;
    isGreeting?: boolean;
    isOffTopic?: boolean;
    isFomoIntervention?: boolean;
  };
  createdAt?: string;
}

export class CopilotService {
  private openai: OpenAI | null = null;

  constructor() {
    if (config.ai.openai.apiKey) {
      this.openai = new OpenAI({ apiKey: config.ai.openai.apiKey });
    }
  }

  public normalizeUserId(userId: string): string {
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId);
    return isUuid ? userId : '00000000-0000-0000-0000-000000000000';
  }

  private async ensureUserExists(userId: string): Promise<void> {
    try {
      await query(
        `INSERT INTO users (id, email, password_hash, tier)
         VALUES ($1, 'demo@sentio.trade', 'demo_hash', 'STRATEGIST')
         ON CONFLICT (id) DO NOTHING`,
        [userId]
      );
    } catch {}
  }

  /**
   * Fetch trader profile by userId, or initialize default.
   */
  async getProfile(userId: string): Promise<TraderProfile> {
    const uid = this.normalizeUserId(userId);
    await this.ensureUserExists(uid);
    try {
      const row = await queryOne<any>(
        'SELECT * FROM trader_profiles WHERE user_id = $1',
        [uid]
      );
      if (row) {
        return {
          id: row.id,
          userId: row.user_id,
          onboardingCompleted: row.onboarding_completed,
          tradingStyle: row.trading_style || 'Undetermined',
          preferredTimeframes: row.preferred_timeframes || [],
          riskTolerance: row.risk_tolerance || 'Moderate',
          psychologicalPitfalls: row.psychological_pitfalls || [],
          checklistPriorities: row.checklist_priorities || [],
          dnaSummary: row.dna_summary || '',
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        };
      }

      // Create new profile record if missing
      const insert = await queryOne<any>(
        `INSERT INTO trader_profiles (user_id, onboarding_completed)
         VALUES ($1, false)
         RETURNING *`,
        [uid]
      );
      return {
        id: insert.id,
        userId: insert.user_id,
        onboardingCompleted: false,
        tradingStyle: 'Undetermined',
        preferredTimeframes: [],
        riskTolerance: 'Moderate',
        psychologicalPitfalls: [],
        checklistPriorities: [],
        dnaSummary: '',
        createdAt: insert.created_at,
        updatedAt: insert.updated_at,
      };
    } catch (err: any) {
      console.error('[CopilotService] getProfile failed:', err.message);
      return {
        userId: uid,
        onboardingCompleted: false,
        tradingStyle: 'Undetermined',
        preferredTimeframes: [],
        riskTolerance: 'Moderate',
        psychologicalPitfalls: [],
        checklistPriorities: [],
        dnaSummary: '',
      };
    }
  }

  /**
   * Save or update trader profile deductions.
   */
  async updateProfile(userId: string, data: Partial<TraderProfile>): Promise<TraderProfile> {
    const uid = this.normalizeUserId(userId);
    await this.ensureUserExists(uid);
    const existing = await this.getProfile(uid);
    const updated = { ...existing, ...data, updatedAt: new Date().toISOString() };

    await query(
      `INSERT INTO trader_profiles (
        user_id, onboarding_completed, trading_style, preferred_timeframes,
        risk_tolerance, psychological_pitfalls, checklist_priorities, dna_summary, updated_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
      ON CONFLICT (user_id) DO UPDATE SET
        onboarding_completed = EXCLUDED.onboarding_completed,
        trading_style = EXCLUDED.trading_style,
        preferred_timeframes = EXCLUDED.preferred_timeframes,
        risk_tolerance = EXCLUDED.risk_tolerance,
        psychological_pitfalls = EXCLUDED.psychological_pitfalls,
        checklist_priorities = EXCLUDED.checklist_priorities,
        dna_summary = EXCLUDED.dna_summary,
        updated_at = NOW()`,
      [
        uid,
        updated.onboardingCompleted,
        updated.tradingStyle,
        updated.preferredTimeframes,
        updated.riskTolerance,
        updated.psychologicalPitfalls,
        updated.checklistPriorities,
        updated.dnaSummary,
      ]
    );

    return updated;
  }

  /**
   * Reset onboarding discovery and chat history.
   */
  async resetProfile(userId: string): Promise<void> {
    const uid = this.normalizeUserId(userId);
    await query(
      `UPDATE trader_profiles 
       SET onboarding_completed = false,
           trading_style = 'Undetermined',
           preferred_timeframes = '{}',
           risk_tolerance = 'Moderate',
           psychological_pitfalls = '{}',
           checklist_priorities = '{}',
           dna_summary = '',
           updated_at = NOW()
       WHERE user_id = $1`,
      [uid]
    );
    await query('DELETE FROM copilot_messages WHERE user_id = $1', [uid]);
  }

  /**
   * Fetch recent message history.
   */
  async getMessages(userId: string, limit = 50): Promise<CopilotMessage[]> {
    const uid = this.normalizeUserId(userId);
    try {
      const rows = await query(
        `SELECT * FROM copilot_messages 
         WHERE user_id = $1 
         ORDER BY created_at ASC 
         LIMIT $2`,
        [uid, limit]
      );
      return rows.map((r: any) => ({
        id: r.id,
        userId: r.user_id,
        role: r.role,
        content: r.content,
        metadata: typeof r.metadata === 'string' ? JSON.parse(r.metadata) : r.metadata,
        createdAt: r.created_at,
      }));
    } catch (err: any) {
      console.error('[CopilotService] getMessages error:', err.message);
      return [];
    }
  }

  /**
   * Save a single chat message to PostgreSQL.
   */
  async saveMessage(
    userId: string,
    role: 'user' | 'assistant' | 'system',
    content: string,
    metadata: Record<string, any> = {}
  ): Promise<CopilotMessage> {
    const uid = this.normalizeUserId(userId);
    await this.ensureUserExists(uid);
    try {
      const res = await queryOne<any>(
        `INSERT INTO copilot_messages (user_id, role, content, metadata)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [uid, role, content, JSON.stringify(metadata)]
      );
      return {
        id: res.id,
        userId: res.user_id,
        role: res.role,
        content: res.content,
        metadata: res.metadata,
        createdAt: res.created_at,
      };
    } catch (err: any) {
      console.error('[CopilotService] saveMessage error:', err.message);
      return { userId: uid, role, content, metadata, createdAt: new Date().toISOString() };
    }
  }

  /**
   * Clear all conversation messages for a user.
   */
  async clearMessages(userId: string): Promise<void> {
    const uid = this.normalizeUserId(userId);
    await query('DELETE FROM copilot_messages WHERE user_id = $1', [uid]);
  }

  /**
   * Extract crypto symbols mentioned in the text.
   */
  private extractSymbols(text: string): string[] {
    const found = new Set<string>();
    const upper = text.toUpperCase();

    // Specific well-known crypto tickers
    const cryptoMap: Record<string, string> = {
      'BTC': 'BTCUSDT',
      'BITCOIN': 'BTCUSDT',
      'ETH': 'ETHUSDT',
      'ETHEREUM': 'ETHUSDT',
      'SOL': 'SOLUSDT',
      'SOLANA': 'SOLUSDT',
      'BNB': 'BNBUSDT',
      'BINANCE': 'BNBUSDT',
      'ADA': 'ADAUSDT',
      'CARDANO': 'ADAUSDT',
      'XRP': 'XRPUSDT',
      'RIPPLE': 'XRPUSDT',
      'DOGE': 'DOGEUSDT',
      'AVAX': 'AVAXUSDT',
      'LINK': 'LINKUSDT',
      'DOT': 'DOTUSDT',
      'NEAR': 'NEARUSDT',
      'SUI': 'SUIUSDT',
      'POL': 'POLUSDT',
      'POLYGON': 'POLUSDT',
    };

    for (const [key, sym] of Object.entries(cryptoMap)) {
      const regex = new RegExp(`\\b${key}\\b`, 'i');
      if (regex.test(text)) {
        found.add(sym);
      }
    }

    // Direct symbol matches e.g. BTCUSDT, ETH/USDT
    const directMatches = text.match(/\b([A-Z0-9]{2,10})\/?(USDT|USD|BUSD)\b/gi);
    if (directMatches) {
      for (const m of directMatches) {
        const cleaned = m.replace(/[\/\s]/g, '').toUpperCase();
        found.add(cleaned);
      }
    }

    return Array.from(found);
  }

  /**
   * Retrieve live market data for identified symbols.
   */
  private async getMarketDataSnapshot(symbols: string[]): Promise<string> {
    if (symbols.length === 0) return '';

    const marketService = MarketDataService.getInstance();
    const snapshots: string[] = [];

    for (const sym of symbols) {
      const liveTick: MarketTick | undefined = marketService?.getLatestTick(sym);
      if (liveTick) {
        const tf: any = liveTick.timeframes?.['15m'] || liveTick.timeframes?.['1m'] || {};
        const rsi15m = tf.rsi14 ? tf.rsi14.toFixed(1) : (liveTick.rsi14 ? liveTick.rsi14.toFixed(1) : 'N/A');
        const ema20 = tf.ema20 ? `$${tf.ema20.toFixed(2)}` : 'N/A';
        const ema50 = tf.ema50 ? `$${tf.ema50.toFixed(2)}` : 'N/A';
        const control = tf.buyerSellerControl || liveTick.buyerSellerControl || 'NEUTRAL';
        const volSurge = tf.volume || `${(liveTick.volume || 1).toFixed(1)}x`;

        snapshots.push(
          `• ${sym}: Live Price $${liveTick.price.toLocaleString('en-US', { minimumFractionDigits: 2 })} | 15m RSI: ${rsi15m} | EMA20: ${ema20} | EMA50: ${ema50} | Order Control: ${control} | Volume Surge: ${volSurge}`
        );
      } else {
        // Fetch quick Binance REST quote if not in live local socket subscription
        try {
          const res = await fetch(`https://api.binance.com/api/v3/ticker/24hr?symbol=${sym}`);
          if (res.ok) {
            const data: any = await res.json();
            snapshots.push(
              `• ${sym}: Live Price $${parseFloat(data.lastPrice).toLocaleString()} | 24h Change: ${parseFloat(data.priceChangePercent).toFixed(2)}% | 24h High: $${parseFloat(data.highPrice).toLocaleString()} | 24h Low: $${parseFloat(data.lowPrice).toLocaleString()}`
            );
          }
        } catch {
          // ignore external fetch failures
        }
      }
    }

    if (snapshots.length === 0) return '';
    return `\n[LIVE SENTIO MARKET FEED SNAPSHOT]:\n${snapshots.join('\n')}\n`;
  }

  /**
   * Main conversation processor:
   * Handles Discovery, Normal Conversation, 10/10 Critic, Scope Filtering, and FOMO interventions.
   */
  async processMessage(userId: string, userText: string): Promise<CopilotMessage> {
    const uid = this.normalizeUserId(userId);
    await this.ensureUserExists(uid);
    const profile = await this.getProfile(uid);
    const symbols = this.extractSymbols(userText);
    const marketSnapshot = await this.getMarketDataSnapshot(symbols);
    const history = await this.getMessages(uid, 20);

    // Save user message to DB
    await this.saveMessage(uid, 'user', userText, { symbols });

    // Handle First-Time Onboarding Flow if not completed
    if (!profile.onboardingCompleted) {
      return await this.handleOnboardingFlow(uid, userText, profile, history);
    }

    // Normal Conversation & Trade Critic Flow
    return await this.handleDeskConversation(uid, userText, profile, history, symbols, marketSnapshot);
  }

  /**
   * First-Time Discovery Mode:
   * Asks friendly questions, identifies trader traits, deduces Trader DNA, and saves to database.
   */
  private async handleOnboardingFlow(
    userId: string,
    userText: string,
    profile: TraderProfile,
    history: CopilotMessage[]
  ): Promise<CopilotMessage> {
    // Count prior user messages in onboarding
    const userTurnCount = history.filter((m) => m.role === 'user').length;

    // Build deduction prompt if user has provided at least 1-2 substantial answers
    if (userTurnCount >= 2 || userText.length > 80 || this.looksLikeDetailedTraderProfile(userText)) {
      const deductionHistory = [
        ...history.map((h) => ({ role: h.role, content: h.content })),
        { role: 'user', content: userText },
      ];
      const deduction = await this.deduceTraderDNA(userId, deductionHistory);
      if (deduction && deduction.tradingStyle !== 'Undetermined') {
        // Mark onboarding complete and save DNA
        const updated = await this.updateProfile(userId, {
          onboardingCompleted: true,
          tradingStyle: deduction.tradingStyle,
          preferredTimeframes: deduction.preferredTimeframes,
          riskTolerance: deduction.riskTolerance,
          psychologicalPitfalls: deduction.psychologicalPitfalls,
          checklistPriorities: deduction.checklistPriorities,
          dnaSummary: deduction.dnaSummary,
        });

        const celebrationContent = `🔥 **BOOM! Your Trader DNA is locked in, bro.**

Here is how I have you mapped out on my desk:
• **Core Style:** ${updated.tradingStyle} (${updated.preferredTimeframes.join(', ')})
• **Risk Appetite:** ${updated.riskTolerance}
• **Identified Pitfalls to Guard Against:** ${updated.psychologicalPitfalls.join(' • ')}
• **Desk Focus:** ${updated.checklistPriorities.join(' • ')}

> **Trading Bro Summary:** "${updated.dnaSummary}"

From now on, I won't pester you with onboarding questions. Whenever you're eyeing a coin, drop your thesis or levels here. I'll pull live data, cross-check our 10/10 setup rubric, and make sure we don't let FOMO or unconfirmed chop touch your capital. 

What's currently on your watchlist today?`;

        const reply = await this.saveMessage(userId, 'assistant', celebrationContent, {
          isOnboarding: false,
          onboardingCompleted: true,
          traderDna: updated,
        });
        return reply;
      }
    }

    // Continue onboarding conversation
    let promptInstruction = '';
    if (userTurnCount <= 1) {
      promptInstruction = `The user is in step 1 of 2 in self-discovery. Acknowledge what they said warmly in your signature 'Trade Bro' tone. Ask them about their biggest psychological pitfall or recurring mistake (e.g. FOMO chasing green wicks, revenge trading after a stop out, moving stop-losses, or over-leveraging) and how they like their risk managed. Keep it casual, fraternal, and sharp.`;
    } else {
      promptInstruction = `The user is wrapping up self-discovery. Thank them, give a brief synthesis of what you learned about their trading persona, and inform them that their Trader DNA is now calibrated.`;
    }

    const systemPrompt = `You are "Trade Bro", an experienced prop desk senior trader at Sentio Trade. 
You are speaking with a new trader on your desk for the FIRST TIME to discover their trader personality and style.
Talk like an authentic crypto desk peer (sharp, friendly, protective, using terms like invalidation, R:R, confluence, chop, FOMO). Never sound like a corporate robot or a bank questionnaire.
${promptInstruction}`;

    const replyText = await this.generateOpenAIResponse([
      { role: 'system', content: systemPrompt },
      ...history.map((h) => ({ role: h.role, content: h.content })),
      { role: 'user', content: userText },
    ]);

    const reply = await this.saveMessage(userId, 'assistant', replyText, {
      isOnboarding: true,
      onboardingCompleted: false,
    });
    return reply;
  }

  /**
   * Normal Conversation Flow:
   * Tailored to Trader DNA, 10/10 Setup Critic, Market Grounding, Scope Filtering, FOMO interventions.
   */
  private async handleDeskConversation(
    userId: string,
    userText: string,
    profile: TraderProfile,
    history: CopilotMessage[],
    symbols: string[],
    marketSnapshot: string
  ): Promise<CopilotMessage> {
    const isGreeting = this.checkGreeting(userText);
    const isOffTopic = this.checkOffTopic(userText);
    const isFomoOrTilt = this.checkFomoOrTilt(userText);

    const systemPrompt = `You are "Trade Bro", Sentio Trade's veteran prop desk partner, trading psychologist, and AI Trade Critic.
You talk like an elite trader in a prop trading bullpen: straight-shooting, sharp, fraternal ("bro", "setup", "invalidation", "confluence", "R:R", "liquidity sweep", "chop", "wick").
You are NOT a financial advisor (disclaimers apply: you are a sounding board, trade critic, and risk disciplinarian).

=== TRADER DNA MEMORY (Custom to this user) ===
• Trading Style: ${profile.tradingStyle}
• Preferred Timeframes: ${profile.preferredTimeframes.join(', ') || '15m / 1h'}
• Risk Profile: ${profile.riskTolerance}
• Psychological Pitfalls: ${profile.psychologicalPitfalls.join(', ') || 'FOMO, revenge trading'}
• Desk Priorities: ${profile.checklistPriorities.join(', ') || 'Confluence, defined invalidation'}
• Memory Notes: ${profile.dnaSummary || 'Disciplined trader aiming for 10/10 setups.'}

=== RULES & BEHAVIOR ===
1. STRICT SCOPE GUARDRAIL:
   - Deflect any completely non-trading questions (e.g., cooking recipes, politics, non-trading software coding, sports, movies) with witty desk banter:
     "Bro, I only watch order books and price action. Let's keep our eyes on the charts and our capital safe. Got a coin or setup to review?"
   - Warm greetings ("hi", "yo", "what's up", "gm") are WELCOME. Reply energetically like a trading buddy.
   - Emotional support, losing streaks, revenge trading, and FOMO are HIGH PRIORITY to support.

2. TRADE CRITIC & THE 10/10 SETUP RUBRIC:
   Whenever the user proposes a trade or asks about a setup/move:
   - Act as a CONSTRUCTIVE CRITIC. Your job is to test if this is a genuine 9/10 or 10/10 setup.
   - Evaluate against the 6 Pillars:
     1. HTF Trend Alignment (is 4H/1D supporting this?)
     2. Structural Key Level (Support/Resistance, Order Block, Liquidity Sweep)
     3. Multi-Indicator Confluence (RSI oversold/overbought/divergence, EMA stack, Buyer/Seller control)
     4. Volume & Order Flow Confirmation (expansion vs low-volume fakeout)
     5. Clear Invalidation Price (hard stop-loss where thesis is 100% wrong)
     6. Asymmetric Risk-to-Reward (target >= 2.5:1 R:R)
   - Socratic Questioning: If the user didn't specify their stop-loss, target, or time frame, grill them kindly:
     "Hold up bro—before you click buy: where is your invalidation? If price slips past $X, what is your exit? What makes this a 9/10 instead of FOMO chasing?"
   - High Conviction Validation: If the setup genuinely satisfies the checklist, give genuine validation, reinforce their edge, and remind them to stick to their risk sizing.
   - When critiquing a trade setup, end your message with a structured rating tag:
     [SETUP_SCORE: X.X / 10] (e.g. [SETUP_SCORE: 9.2 / 10] or [SETUP_SCORE: 5.5 / 10])

3. LIVE MARKET GROUNDING:
${marketSnapshot ? marketSnapshot : 'No specific coin mentioned. If the user mentions a symbol, refer to technical indicators and live price action.'}
`;

    const messagesForOpenAI = [
      { role: 'system' as const, content: systemPrompt },
      ...history.slice(-10).map((h) => ({ role: h.role as 'user' | 'assistant', content: h.content })),
      { role: 'user' as const, content: userText },
    ];

    const replyText = await this.generateOpenAIResponse(messagesForOpenAI);

    // Parse setup score if present in output
    let setupScore: number | undefined;
    let setupRating: SetupRating | undefined;

    const scoreMatch = replyText.match(/\[SETUP_SCORE:\s*([\d\.]+)\s*\/\s*10\]/i);
    if (scoreMatch) {
      setupScore = parseFloat(scoreMatch[1]);
      if (setupScore >= 9.0) setupRating = setupScore >= 9.8 ? '10/10_GOD_TIER' : '9/10_PRIME';
      else if (setupScore >= 7.0) setupRating = '7/10_DECENT';
      else if (setupScore >= 5.0) setupRating = '5/10_MEDIOCRE';
      else setupRating = 'SUB_5_FOMO_TRAP';
    }

    const reply = await this.saveMessage(userId, 'assistant', replyText, {
      symbols,
      setupScore,
      setupRating,
      isGreeting,
      isOffTopic,
      isFomoIntervention: isFomoOrTilt,
    });

    return reply;
  }

  /**
   * LLM Structured Deduction of Trader DNA from Onboarding.
   */
  private async deduceTraderDNA(userId: string, messages: { role: string; content: string }[]): Promise<Partial<TraderProfile>> {
    const prompt = `Analyze this conversation between a trader and their prop desk peer ("Trade Bro").
Deduce their trading DNA profile in STRICT JSON format with these exact keys:
{
  "tradingStyle": "Scalper" | "Day Trader" | "Swing Trader" | "Position Trader" | "Momentum Trader",
  "preferredTimeframes": ["5m", "15m", "1h", etc.],
  "riskTolerance": "Conservative (0.5-1% per trade)" | "Moderate (1-2% per trade)" | "Aggressive (High Leverage)",
  "psychologicalPitfalls": ["FOMO into pumps", "Revenge trading after losses", "Moving stop-losses", etc.],
  "checklistPriorities": ["Clear invalidation", "Multi-indicator confluence", "Patience for pullbacks", etc.],
  "dnaSummary": "1-2 sentence executive summary of this trader's strengths, weaknesses, and how Trade Bro should keep them accountable."
}
Only output the JSON object, nothing else.`;

    try {
      if (!this.openai) {
        return this.fallbackDeduction(messages);
      }

      const res = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: prompt },
          ...messages.map((m) => ({ role: m.role as any, content: m.content })),
        ],
        temperature: 0.2,
        response_format: { type: 'json_object' },
      });

      const parsed = JSON.parse(res.choices[0]?.message?.content || '{}');
      return {
        tradingStyle: parsed.tradingStyle || 'Day Trader',
        preferredTimeframes: Array.isArray(parsed.preferredTimeframes) ? parsed.preferredTimeframes : ['15m', '1h'],
        riskTolerance: parsed.riskTolerance || 'Moderate (1-2% per trade)',
        psychologicalPitfalls: Array.isArray(parsed.psychologicalPitfalls) ? parsed.psychologicalPitfalls : ['FOMO', 'Overtrading'],
        checklistPriorities: Array.isArray(parsed.checklistPriorities) ? parsed.checklistPriorities : ['Strict Stop-Loss', 'HTF Confluence'],
        dnaSummary: parsed.dnaSummary || 'Active crypto trader looking for disciplined 10/10 setups.',
      };
    } catch (err: any) {
      console.warn('[CopilotService] deduceTraderDNA fallback triggered:', err.message);
      return this.fallbackDeduction(messages);
    }
  }

  private fallbackDeduction(messages: { role: string; content: string }[]): Partial<TraderProfile> {
    const allText = messages.map((m) => m.content).join(' ').toLowerCase();

    let style = 'Day Trader';
    if (allText.includes('scalp')) style = 'Scalper';
    else if (allText.includes('swing')) style = 'Swing Trader';
    else if (allText.includes('breakout')) style = 'Momentum Breakout Trader';

    const pitfalls: string[] = [];
    if (allText.includes('fomo')) pitfalls.push('Chasing FOMO green candles');
    if (allText.includes('revenge') || allText.includes('loss')) pitfalls.push('Revenge trading after stop-out');
    if (allText.includes('stop') || allText.includes('move')) pitfalls.push('Moving stop-losses mid-trade');
    if (allText.includes('leverage') || allText.includes('size')) pitfalls.push('Over-leveraging');
    if (pitfalls.length === 0) pitfalls.push('Overtrading in choppy ranges');

    return {
      tradingStyle: style,
      preferredTimeframes: style === 'Scalper' ? ['1m', '5m', '15m'] : ['15m', '1h', '4h'],
      riskTolerance: allText.includes('aggressive') ? 'Aggressive (High Leverage)' : 'Moderate (1-2% risk)',
      psychologicalPitfalls: pitfalls,
      checklistPriorities: ['Defined Invalidation', 'Confluence Verification', 'Capital Preservation'],
      dnaSummary: `${style} focused on crypto volatility. Needs a vigilant Trade Bro to guard against ${pitfalls[0]}.`,
    };
  }

  /**
   * Helper to call OpenAI or fallback safely.
   */
  private async generateOpenAIResponse(
    messages: { role: 'system' | 'user' | 'assistant'; content: string }[]
  ): Promise<string> {
    if (!this.openai) {
      return this.generateSimulatedTradeBroResponse(messages);
    }

    try {
      const response = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages,
        temperature: 0.7,
        max_tokens: 800,
      });

      return response.choices[0]?.message?.content || "Yo bro, let's look at the charts. What setup are you watching?";
    } catch (err: any) {
      console.error('[CopilotService] OpenAI API error:', err.message);
      return this.generateSimulatedTradeBroResponse(messages);
    }
  }

  /**
   * High-quality rule-based fallback when OpenAI is offline or rate-limited.
   */
  private generateSimulatedTradeBroResponse(
    messages: { role: 'system' | 'user' | 'assistant'; content: string }[]
  ): string {
    const lastUserMsg = messages[messages.length - 1]?.content || '';
    const lower = lastUserMsg.toLowerCase();

    if (this.checkGreeting(lastUserMsg)) {
      return `Yo! What's moving on your radar today? Looking for a fresh confluence setup, or do you have an open position you want me to stress-test?`;
    }

    if (this.checkOffTopic(lastUserMsg)) {
      return `Bro, I only watch order books and price action. Let's keep our eyes on the charts and our capital safe. Got a coin or setup to review?`;
    }

    if (this.checkFomoOrTilt(lastUserMsg)) {
      return `🛑 **HOLD UP BRO. STEP BACK FROM THE KEYBOARD.**

I hear the tilt in your voice. Entering trades right after a loss or trying to make it back with oversized leverage is textbook revenge trading—it's how accounts get blown. 

Rule #1 of our desk: **Capital preservation comes before profit.** Walk away from the screen for 20 minutes, drink some water, let the market settle. When you're cold and calculated again, we'll find a clean 9/10 setup together. You got this.`;
    }

    // Trade discussion fallback
    return `Alright bro, let's stress-test this setup before you put hard cash on the line.

To know if this is a genuine **9/10 or 10/10 setup**, walk me through your confluence:
1. **Invalidation:** Where is your exact stop-loss where this thesis is 100% dead?
2. **HTF Trend:** Is the 4H/1D trend backing your direction, or are you counter-trending?
3. **Trigger:** Did you get a candle sweep, RSI divergence, or volume confirmation?

[SETUP_SCORE: 6.5 / 10]
Give me your invalidation price and target, and let's see if the Risk-to-Reward gives us an asymmetric edge!`;
  }

  private checkGreeting(text: string): boolean {
    return /^(hi|hello|hey|yo|what's up|whats up|gm|gn|good morning|sup|bro|trade bro)\b/i.test(text.trim());
  }

  private checkOffTopic(text: string): boolean {
    const nonTradingTopics = [
      /\b(recipe|cook|pasta|pizza|cake|bake)\b/i,
      /\b(football|soccer|basketball|nba|messi|ronaldo|ipl|cricket)\b/i,
      /\b(politics|president|election|democrat|republican)\b/i,
      /\b(movie|cinema|actor|hollywood|netflix|song|lyrics)\b/i,
      /\b(write code for a python game|build a react website|solve this math homework)\b/i,
    ];
    return nonTradingTopics.some((r) => r.test(text));
  }

  private checkFomoOrTilt(text: string): boolean {
    return /\b(revenge|fomo|lost everything|lost money|make it back|blown account|all in|50x|100x|double down|tilt|angry|pissed)\b/i.test(
      text
    );
  }

  private looksLikeDetailedTraderProfile(text: string): boolean {
    const t = text.toLowerCase();
    const matches = [
      t.includes('scalp') || t.includes('swing') || t.includes('day trade'),
      t.includes('risk') || t.includes('stop loss') || t.includes('leverage'),
      t.includes('fomo') || t.includes('revenge') || t.includes('mistake'),
    ];
    return matches.filter(Boolean).length >= 2;
  }
}

export const copilotService = new CopilotService();
