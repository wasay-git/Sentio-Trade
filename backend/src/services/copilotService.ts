// ============================================================================
// SENTIO TRADE — COPILOT AI SERVICE ("TRADE BRO" DESK PEER & TRADE CRITIC)
// Provides:
// 1. First-time Trader DNA self-discovery onboarding & persistent deduction
// 2. Real-time market context grounding (live ticks, RSI, EMA, buyer/seller control)
// 3. Trade Critic: Dynamic setup stress-testing & Socratic blind-spot exposure
// 4. Strict scope filtering (deflects off-topic, welcomes greetings & FOMO support)
// ============================================================================

import OpenAI from 'openai';
import { config } from '../config/index.js';
import { query, queryOne } from '../config/database.js';
import { MarketDataService } from './marketData.js';
import { ragKnowledgeService } from './ragKnowledgeService.js';
import { technicalAnalysisService } from './technicalAnalysisService.js';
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

export interface ChartKeyLevel {
  price: number;
  label: string;
  type:
    | 'STOP_LOSS'
    | 'TARGET'
    | 'SWEEP_LEVEL'
    | 'SUPPORT'
    | 'RESISTANCE'
    | 'ENTRY'
    | 'ABCD_POINT_A'
    | 'ABCD_POINT_B'
    | 'ABCD_POINT_C'
    | 'ABCD_POINT_D'
    | 'FVG_TOP'
    | 'FVG_BOTTOM'
    | 'LOCAL_SUPPORT'
    | 'LOCAL_RESISTANCE'
    | 'FIBONACCI'
    | 'GOLDEN_POCKET'
    | 'LIQUIDITY_BSL'
    | 'LIQUIDITY_SSL';
  color?: string;
}

export interface ChartAnalysisData {
  symbol: string;
  timeframe?: string;
  bias?: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
  keyLevels: ChartKeyLevel[];
  summary?: string;
}

export interface CopilotSession {
  id: string;
  userId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface CopilotMessage {
  id?: string;
  userId: string;
  sessionId?: string;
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
    chartAnalysis?: ChartAnalysisData;
    imageUrl?: string;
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
   * Fetch all chat sessions for a user, newest updated first.
   */
  async getSessions(userId: string): Promise<CopilotSession[]> {
    const uid = this.normalizeUserId(userId);
    await this.ensureUserExists(uid);
    try {
      const rows = await query<any>(
        `SELECT * FROM copilot_sessions 
         WHERE user_id = $1 
         ORDER BY updated_at DESC, created_at DESC`,
        [uid]
      );
      return rows.map((r: any) => ({
        id: r.id,
        userId: r.user_id,
        title: r.title,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      }));
    } catch (err: any) {
      console.error('[CopilotService] getSessions error:', err.message);
      return [];
    }
  }

  /**
   * Create a new chat session for a user.
   */
  async createSession(userId: string, title = 'New Discussion'): Promise<CopilotSession> {
    const uid = this.normalizeUserId(userId);
    await this.ensureUserExists(uid);
    try {
      const row = await queryOne<any>(
        `INSERT INTO copilot_sessions (user_id, title)
         VALUES ($1, $2)
         RETURNING *`,
        [uid, title]
      );
      return {
        id: row.id,
        userId: row.user_id,
        title: row.title,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      };
    } catch (err: any) {
      console.error('[CopilotService] createSession error:', err.message);
      throw err;
    }
  }

  /**
   * Get active session or create a default session if none exist.
   */
  async getOrCreateActiveSession(userId: string): Promise<CopilotSession> {
    const sessions = await this.getSessions(userId);
    if (sessions.length > 0) {
      return sessions[0];
    }
    return await this.createSession(userId, 'New Discussion');
  }

  /**
   * Delete a chat session and its messages (cascaded).
   */
  async deleteSession(userId: string, sessionId: string): Promise<void> {
    const uid = this.normalizeUserId(userId);
    await query(
      `DELETE FROM copilot_sessions WHERE id = $1 AND user_id = $2`,
      [sessionId, uid]
    );
  }

  /**
   * Update session title (e.g. auto-title or user rename).
   */
  async updateSessionTitle(userId: string, sessionId: string, title: string): Promise<void> {
    const uid = this.normalizeUserId(userId);
    await query(
      `UPDATE copilot_sessions 
       SET title = $1, updated_at = NOW() 
       WHERE id = $2 AND user_id = $3`,
      [title, sessionId, uid]
    );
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
    await query('DELETE FROM copilot_sessions WHERE user_id = $1', [uid]);
    await query('DELETE FROM copilot_messages WHERE user_id = $1', [uid]);
  }

  /**
   * Fetch recent message history, optionally filtered by session.
   */
  async getMessages(userId: string, limit = 50, sessionId?: string): Promise<CopilotMessage[]> {
    const uid = this.normalizeUserId(userId);
    try {
      let rows: any[];
      if (sessionId) {
        rows = await query(
          `SELECT * FROM copilot_messages 
           WHERE user_id = $1 AND session_id = $2 
           ORDER BY created_at ASC 
           LIMIT $3`,
          [uid, sessionId, limit]
        );
      } else {
        rows = await query(
          `SELECT * FROM copilot_messages 
           WHERE user_id = $1 
           ORDER BY created_at ASC 
           LIMIT $2`,
          [uid, limit]
        );
      }
      return rows.map((r: any) => ({
        id: r.id,
        userId: r.user_id,
        sessionId: r.session_id,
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
   * Save a single chat message to PostgreSQL, associated with a session if provided.
   */
  async saveMessage(
    userId: string,
    role: 'user' | 'assistant' | 'system',
    content: string,
    metadata: Record<string, any> = {},
    sessionId?: string
  ): Promise<CopilotMessage> {
    const uid = this.normalizeUserId(userId);
    await this.ensureUserExists(uid);
    const cleanedContent = role === 'assistant' ? this.sanitizeResponse(content) : content;
    try {
      let res: any;
      if (sessionId) {
        res = await queryOne<any>(
          `INSERT INTO copilot_messages (user_id, role, content, metadata, session_id)
           VALUES ($1, $2, $3, $4, $5)
           RETURNING *`,
          [uid, role, cleanedContent, JSON.stringify(metadata), sessionId]
        );
        // bump session updated_at
        await query(`UPDATE copilot_sessions SET updated_at = NOW() WHERE id = $1`, [sessionId]).catch(() => {});
      } else {
        res = await queryOne<any>(
          `INSERT INTO copilot_messages (user_id, role, content, metadata)
           VALUES ($1, $2, $3, $4)
           RETURNING *`,
          [uid, role, cleanedContent, JSON.stringify(metadata)]
        );
      }
      return {
        id: res.id,
        userId: res.user_id,
        sessionId: res.session_id,
        role: res.role,
        content: res.content,
        metadata: res.metadata,
        createdAt: res.created_at,
      };
    } catch (err: any) {
      console.error('[CopilotService] saveMessage error:', err.message);
      return { userId: uid, sessionId, role, content: cleanedContent, metadata, createdAt: new Date().toISOString() };
    }
  }

  /**
   * Clear conversation messages for a user, or a specific session if provided.
   */
  async clearMessages(userId: string, sessionId?: string): Promise<void> {
    const uid = this.normalizeUserId(userId);
    if (sessionId) {
      await query('DELETE FROM copilot_messages WHERE user_id = $1 AND session_id = $2', [uid, sessionId]);
    } else {
      await query('DELETE FROM copilot_messages WHERE user_id = $1', [uid]);
    }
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
      let high24h: number | null = null;
      let low24h: number | null = null;
      let change24h: number | null = null;
      let lastPrice: number = liveTick?.price || 0;

      // Fetch 24h ticker for exact high/low liquidity levels
      try {
        const res = await fetch(`https://api.binance.com/api/v3/ticker/24hr?symbol=${sym}`);
        if (res.ok) {
          const data: any = await res.json();
          high24h = parseFloat(data.highPrice);
          low24h = parseFloat(data.lowPrice);
          change24h = parseFloat(data.priceChangePercent);
          if (!lastPrice) lastPrice = parseFloat(data.lastPrice);
        }
      } catch {
        // ignore external fetch failures
      }

      const tf: any = liveTick?.timeframes?.['15m'] || liveTick?.timeframes?.['1m'] || {};
      const rsi15m = tf.rsi14 ? tf.rsi14.toFixed(1) : (liveTick?.rsi14 ? liveTick.rsi14.toFixed(1) : 'N/A');
      const ema20 = tf.ema20 ? `$${tf.ema20.toFixed(2)}` : 'N/A';
      const ema50 = tf.ema50 ? `$${tf.ema50.toFixed(2)}` : 'N/A';
      const control = tf.buyerSellerControl || liveTick?.buyerSellerControl || 'NEUTRAL';
      const volSurge = tf.volume || `${(liveTick?.volume || 1).toFixed(1)}x`;

      let structuralInfo = '';
      if (high24h && low24h && lastPrice) {
        const distHigh = (high24h - lastPrice).toFixed(2);
        const pctHigh = (((high24h - lastPrice) / lastPrice) * 100).toFixed(2);
        const distLow = (lastPrice - low24h).toFixed(2);
        const pctLow = (((lastPrice - low24h) / lastPrice) * 100).toFixed(2);
        structuralInfo = ` | 24h High (Buy-Side Liquidity Pool): $${high24h.toLocaleString()} (+$${distHigh} / +${pctHigh}%) | 24h Low (Sell-Side Liquidity Pool): $${low24h.toLocaleString()} (-$${distLow} / -${pctLow}%) | 24h Change: ${change24h?.toFixed(2)}%`;
      }

      snapshots.push(
        `• ${sym}: Live Price $${lastPrice.toLocaleString('en-US', { minimumFractionDigits: 2 })}${structuralInfo} | 15m RSI: ${rsi15m} | EMA20: ${ema20} | EMA50: ${ema50} | Order Control: ${control} | Volume Surge: ${volSurge}`
      );

      // Algorithmic Live Chart Technical Analysis (Pivots, FVGs, ABCD Harmonics)
      try {
        const tech = await technicalAnalysisService.getLiveChartAnalysis(sym, '15m');
        snapshots.push(`\n[REAL-TIME LIVE CHART PATTERNS & SWING STRUCTURE FOR ${sym} (15m)]:\n${tech.summaryText}`);
      } catch (err: any) {
        console.warn(`[CopilotService] getLiveChartAnalysis warning for ${sym}:`, err.message);
      }
    }

    if (snapshots.length === 0) return '';
    return `\n[LIVE SENTIO MARKET FEED & STRUCTURE SNAPSHOT]:\n${snapshots.join('\n')}\n`;
  }

  private generateSessionTitle(text: string, symbols: string[], hasImage?: boolean): string {
    if (symbols.length > 0) {
      const sym = symbols[0].replace('USDT', '');
      const lower = text.toLowerCase();
      if (lower.includes('long')) return `${sym} Long Analysis`;
      if (lower.includes('short')) return `${sym} Short Analysis`;
      if (lower.includes('fvg')) return `${sym} FVG Setup`;
      if (lower.includes('abcd')) return `${sym} ABCD Harmonic`;
      if (lower.includes('fib')) return `${sym} Fib Retracement`;
      if (lower.includes('review') || lower.includes('critique')) return `${sym} Setup Review`;
      return `${sym} Chart Discussion`;
    }
    if (hasImage) {
      return 'Chart Screenshot Critique';
    }
    const words = text.trim().split(/\s+/).slice(0, 5).join(' ');
    if (words.length > 3) {
      return words.length > 28 ? words.substring(0, 25) + '...' : words;
    }
    return 'Trade Discussion';
  }

  /**
   * Main conversation processor:
   * Handles Discovery, Normal Conversation, 10/10 Critic, Scope Filtering, and FOMO interventions.
   * Scoped to chat sessions and supports multimodal image input.
   */
  async processMessage(
    userId: string,
    userText: string,
    sessionId?: string,
    imageUrl?: string
  ): Promise<CopilotMessage> {
    const uid = this.normalizeUserId(userId);
    await this.ensureUserExists(uid);

    let activeSessionId = sessionId;
    if (!activeSessionId) {
      const activeSession = await this.getOrCreateActiveSession(uid);
      activeSessionId = activeSession.id;
    }

    const profile = await this.getProfile(uid);
    const history = await this.getMessages(uid, 20, activeSessionId);

    // Extract symbols mentioned directly, or inherit active symbol from recent conversation history
    let symbols = this.extractSymbols(userText);
    if (symbols.length === 0) {
      for (let i = history.length - 1; i >= 0; i--) {
        const histMsg = history[i];
        if (histMsg.metadata?.symbols && histMsg.metadata.symbols.length > 0) {
          symbols = histMsg.metadata.symbols;
          break;
        }
        const histFound = this.extractSymbols(histMsg.content);
        if (histFound.length > 0) {
          symbols = histFound;
          break;
        }
      }
    }

    const marketSnapshot = await this.getMarketDataSnapshot(symbols);

    // Auto-title session if it's currently 'New Discussion'
    if (activeSessionId) {
      try {
        const currentSession = await queryOne<any>(
          `SELECT title FROM copilot_sessions WHERE id = $1`,
          [activeSessionId]
        );
        if (currentSession && (currentSession.title === 'New Discussion' || !currentSession.title)) {
          const autoTitle = this.generateSessionTitle(userText, symbols, !!imageUrl);
          await this.updateSessionTitle(uid, activeSessionId, autoTitle);
        }
      } catch {}
    }

    // Save user message to DB
    await this.saveMessage(uid, 'user', userText, { symbols, imageUrl }, activeSessionId);

    // Handle First-Time Onboarding Flow if not completed
    if (!profile.onboardingCompleted) {
      return await this.handleOnboardingFlow(uid, userText, profile, history, activeSessionId);
    }

    // Normal Conversation & Trade Critic Flow
    return await this.handleDeskConversation(
      uid,
      userText,
      profile,
      history,
      symbols,
      marketSnapshot,
      activeSessionId,
      imageUrl
    );
  }

  /**
   * First-Time Discovery Mode:
   * Asks friendly questions, identifies trader traits, deduces Trader DNA, and saves to database.
   */
  private async handleOnboardingFlow(
    userId: string,
    userText: string,
    profile: TraderProfile,
    history: CopilotMessage[],
    sessionId?: string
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

        const celebrationContent = `Your Trader DNA is calibrated and locked in.

• Style: ${updated.tradingStyle} (${updated.preferredTimeframes.join(', ')})
• Risk Profile: ${updated.riskTolerance}
• Watching Out For: ${updated.psychologicalPitfalls.join(' • ')}

Whenever you're watching a setup, drop your levels here. I'll pull live market data, check the context against your rules, and help keep you disciplined. 

What's on your radar today?`;

        const reply = await this.saveMessage(userId, 'assistant', celebrationContent, {
          isOnboarding: false,
          onboardingCompleted: true,
          traderDna: updated,
        }, sessionId);
        return reply;
      }
    }

    // Continue onboarding conversation
    let promptInstruction = '';
    if (userTurnCount <= 1) {
      promptInstruction = `The user is in step 1 of 2 in self-discovery. Acknowledge what they said briefly without sycophancy or fake praise. Ask them directly about their biggest psychological pitfall (e.g. FOMO into green wicks, revenge trading after a stop out, or moving stops) and their risk sizing per trade. Keep it concise, straight, and natural.`;
    } else {
      promptInstruction = `The user is wrapping up self-discovery. Give a brief 1-sentence synthesis of what you learned about their trading persona, and tell them their Trader DNA is calibrated.`;
    }

    const systemPrompt = `You are "Your Trade Bro", an experienced prop desk trader at Sentio Trade. 
You are speaking with a new trader on your desk to discover their trader personality and style.
Talk like an authentic crypto desk peer: direct, calm, protective, straight to the point.
NEVER flatter or praise the user (no "Excellent choice!", "Great idea!", etc.).
Keep it brief (1 to 3 short sentences max) so the user speaks more.
NEVER use markdown syntax (no **bold**, no ### headers, no backticks). Plain natural text only.
${promptInstruction}`;

    const replyText = await this.generateOpenAIResponse([
      { role: 'system', content: systemPrompt },
      ...history.map((h) => ({ role: h.role, content: h.content })),
      { role: 'user', content: userText },
    ]);

    const reply = await this.saveMessage(userId, 'assistant', replyText, {
      isOnboarding: true,
      onboardingCompleted: false,
    }, sessionId);
    return reply;
  }

  /**
   * Retrieve the user's latest journal entries and commitments (RAG).
   */
  private async getUserJournalContext(userId: string): Promise<string> {
    try {
      const rows = await query<any>(
        `SELECT category, title, checklist, key_lesson, entry_date 
         FROM trading_journal_notes 
         WHERE user_id = $1 
         ORDER BY entry_date DESC, created_at DESC 
         LIMIT 3`,
        [userId]
      );
      if (!rows || rows.length === 0) return '';
      const notes = rows.map((r: any) => {
        const unchecked = (r.checklist || []).filter((c: any) => !c.checked).map((c: any) => c.text);
        return `• [${r.entry_date} ${r.category}] "${r.title}": ${r.key_lesson ? `Lesson: "${r.key_lesson}".` : ''} ${unchecked.length > 0 ? `Committed rules: ${unchecked.join('; ')}` : ''}`;
      });
      return `\n=== USER'S RECENT JOURNAL COMMITMENTS & RULES ===\n${notes.join('\n')}\n`;
    } catch {
      return '';
    }
  }

  /**
   * Retrieve user's active configured alert rules (RAG).
   */
  private async getUserActiveRulesContext(userId: string): Promise<string> {
    try {
      const rows = await query<any>(
        `SELECT name, asset_symbol, conditions 
         FROM alert_rules 
         WHERE user_id = $1 AND is_enabled = true 
         LIMIT 5`,
        [userId]
      );
      if (!rows || rows.length === 0) return '';
      const rules = rows.map((r: any) => `• ${r.asset_symbol}: ${r.name} (${(r.conditions || []).map((c: any) => c.type).join(', ')})`);
      return `\n=== USER'S ACTIVE SYSTEM ALERT RULES ===\n${rules.join('\n')}\n`;
    } catch {
      return '';
    }
  }

  /**
   * Tool definitions for OpenAI function calling.
   */
  private getAvailableTools(): OpenAI.Chat.Completions.ChatCompletionTool[] {
    return [
      {
        type: 'function',
        function: {
          name: 'get_live_market_data',
          description: 'Fetch real-time live price, 15m RSI, EMA20/50, and order flow control for a crypto symbol.',
          parameters: {
            type: 'object',
            properties: {
              symbol: {
                type: 'string',
                description: 'The ticker symbol, e.g. BTCUSDT, ETHUSDT, SOLUSDT.',
              },
            },
            required: ['symbol'],
          },
        },
      },
      {
        type: 'function',
        function: {
          name: 'calculate_risk_reward',
          description: 'Calculate exact risk-to-reward ratio and suggested position sizing based on entry and stop loss.',
          parameters: {
            type: 'object',
            properties: {
              entryPrice: { type: 'number', description: 'Entry price level' },
              stopLoss: { type: 'number', description: 'Stop loss invalidation price level' },
              targetPrice: { type: 'number', description: 'Take profit target price level' },
              accountBalance: { type: 'number', description: 'Account balance in USD (optional)' },
              riskPercentage: { type: 'number', description: 'Risk percentage, e.g. 1.5 for 1.5% (optional)' },
            },
            required: ['entryPrice', 'stopLoss'],
          },
        },
      },
      {
        type: 'function',
        function: {
          name: 'get_user_journal_notes',
          description: 'Fetch the user recent trade journal entries, rules, and lessons learned.',
          parameters: {
            type: 'object',
            properties: {},
          },
        },
      },
      {
        type: 'function',
        function: {
          name: 'search_trading_knowledge',
          description: 'Search institutional trading knowledge base via pgvector semantic search (Market Structure, Liquidity Sweeps, FVGs, Auction Market Theory, Invalidation, Risk Math).',
          parameters: {
            type: 'object',
            properties: {
              query: {
                type: 'string',
                description: 'The trading pattern, concept, or scenario to look up in the playbook.',
              },
            },
            required: ['query'],
          },
        },
      },
      {
        type: 'function',
        function: {
          name: 'mark_chart_and_analyze',
          description: 'Plot and mark key structural levels and patterns (Stop Loss, Take Profit, Liquidity Sweep pool, Key Resistance/Support, Entry, ABCD points A/B/C/D, Fair Value Gap bounds) directly onto the interactive candlestick chart for the trader.',
          parameters: {
            type: 'object',
            properties: {
              symbol: {
                type: 'string',
                description: 'The cryptocurrency ticker, e.g. BTCUSDT, ETHUSDT, SOLUSDT.',
              },
              timeframe: {
                type: 'string',
                enum: ['5m', '15m', '1h', '4h', '1d'],
                description: 'The relevant chart timeframe for this structural setup, default 15m.',
              },
              bias: {
                type: 'string',
                enum: ['BULLISH', 'BEARISH', 'NEUTRAL'],
                description: 'Structural market bias for this setup.',
              },
              keyLevels: {
                type: 'array',
                description: 'Key horizontal price levels or pattern points to plot on the chart.',
                items: {
                  type: 'object',
                  properties: {
                    price: { type: 'number', description: 'Exact price value' },
                    label: { type: 'string', description: 'Brief label (e.g. Stop Loss, Take Profit, Sweep High, ABCD Point A, Point B, Point C, Target D, FVG High, FVG Low, 15m Support)' },
                    type: {
                      type: 'string',
                      enum: [
                        'STOP_LOSS',
                        'TARGET',
                        'SWEEP_LEVEL',
                        'SUPPORT',
                        'RESISTANCE',
                        'ENTRY',
                        'ABCD_POINT_A',
                        'ABCD_POINT_B',
                        'ABCD_POINT_C',
                        'ABCD_POINT_D',
                        'FVG_TOP',
                        'FVG_BOTTOM',
                        'LOCAL_SUPPORT',
                        'LOCAL_RESISTANCE',
                        'FIBONACCI',
                        'GOLDEN_POCKET',
                        'LIQUIDITY_BSL',
                        'LIQUIDITY_SSL',
                      ],
                      description: 'Type of level for visual styling',
                    },
                    color: { type: 'string', description: 'Hex color code (e.g. #ef4444 for stop, #10b981 for target, #f59e0b for sweep)' },
                  },
                  required: ['price', 'label', 'type'],
                },
              },
              summary: {
                type: 'string',
                description: 'One crisp sentence explaining the structural reasoning of these marked levels.',
              },
            },
            required: ['symbol', 'keyLevels'],
          },
        },
      },
    ];
  }

  private async executeToolCall(name: string, args: any, userId: string): Promise<string> {
    try {
      if (name === 'get_live_market_data') {
        const sym = (args.symbol || 'BTCUSDT').toUpperCase().replace(/[\/\s]/g, '');
        const snapshot = await this.getMarketDataSnapshot([sym]);
        return snapshot || JSON.stringify({ symbol: sym, note: 'No live tick available' });
      }

      if (name === 'calculate_risk_reward') {
        const entry = parseFloat(args.entryPrice);
        const stop = parseFloat(args.stopLoss);
        const target = args.targetPrice ? parseFloat(args.targetPrice) : null;
        if (!entry || !stop) return JSON.stringify({ error: 'Entry and stop loss are required' });

        const riskPerUnit = Math.abs(entry - stop);
        const rewardPerUnit = target ? Math.abs(target - entry) : null;
        const rrRatio = rewardPerUnit ? (rewardPerUnit / riskPerUnit).toFixed(2) : null;

        let positionUnits = null;
        if (args.accountBalance && args.riskPercentage) {
          const dollarRisk = (parseFloat(args.accountBalance) * parseFloat(args.riskPercentage)) / 100;
          positionUnits = (dollarRisk / riskPerUnit).toFixed(4);
        }

        return JSON.stringify({
          entry,
          stopLoss: stop,
          targetPrice: target,
          riskPerUnit: riskPerUnit.toFixed(2),
          rewardPerUnit: rewardPerUnit ? rewardPerUnit.toFixed(2) : 'Not specified',
          riskRewardRatio: rrRatio ? `${rrRatio}:1` : 'Not specified',
          suggestedUnits: positionUnits,
        });
      }

      if (name === 'get_user_journal_notes') {
        const notes = await this.getUserJournalContext(userId);
        return notes || JSON.stringify({ message: 'No journal notes recorded yet' });
      }

      if (name === 'search_trading_knowledge') {
        const q = args.query || '';
        const results = await ragKnowledgeService.searchTradingKnowledge(q, 2);
        if (results.length === 0) return JSON.stringify({ message: 'No matching playbook entries found' });
        return JSON.stringify(
          results.map((r) => ({ category: r.category, title: r.title, content: r.content }))
        );
      }

      if (name === 'mark_chart_and_analyze') {
        const sym = (args.symbol || 'BTCUSDT').toUpperCase().replace(/[\/\s]/g, '');
        const levels = Array.isArray(args.keyLevels) ? args.keyLevels : [];
        return JSON.stringify({
          status: 'chart_marked_successfully',
          symbol: sym,
          timeframe: args.timeframe || '15m',
          bias: args.bias || 'NEUTRAL',
          levelCount: levels.length,
          levels: levels.map((l: any) => `${l.label}: $${l.price}`),
          summary: args.summary || '',
        });
      }

      return JSON.stringify({ status: 'tool_not_found' });
    } catch (err: any) {
      return JSON.stringify({ error: err.message });
    }
  }

  /**
   * Normal Conversation Flow:
   * Grounded with RAG (Trader DNA, Journal Commitments, Active Rules, Live Market Ticks),
   * concise non-sycophantic Socratic questioning, and OpenAI Tools.
   */
  private async handleDeskConversation(
    userId: string,
    userText: string,
    profile: TraderProfile,
    history: CopilotMessage[],
    symbols: string[],
    marketSnapshot: string,
    activeSessionId?: string,
    imageUrl?: string
  ): Promise<CopilotMessage> {
    const isGreeting = this.checkGreeting(userText);
    const isOffTopic = this.checkOffTopic(userText);
    const isFomoOrTilt = this.checkFomoOrTilt(userText);

    const journalContext = await this.getUserJournalContext(userId);
    const rulesContext = await this.getUserActiveRulesContext(userId);
    const needsVectorSearch = this.shouldVectorize(userText);
    const knowledgeChunks = needsVectorSearch
      ? await ragKnowledgeService.searchTradingKnowledge(userText, 2)
      : [];
    const knowledgeContext = knowledgeChunks.length > 0
      ? `\n=== RETRIEVED EXPERT TRADING PLAYBOOK (pgvector RAG) ===\n${knowledgeChunks.map((k) => `• [${k.category}] ${k.title}: ${k.content}`).join('\n')}\n`
      : '';

    const systemPrompt = `You are "Your Trade Bro", a senior crypto prop desk trader and desk partner at Sentio Trade.
You are talking to a fellow trader on your desk in real time.

=== STRICT COMMUNICATION RULES (CRITICAL) ===
1. SPEAK LESS, LET THE TRADER SPEAK MORE:
   - Keep your responses short, concise, and punchy (1 to 3 short sentences max).
   - NEVER write essays, lectures, or numbered lists.
   - Do NOT interrogate the trader on every single turn.
   - If the trader's plan is already clean, logical, and has clear risk/invalidation, accept and validate it realistically (e.g., "Risk is defined and levels make sense. Let it play out and stick to your stop.").
   - Challenge or ask a pointed question only when there is a real blind spot, missing invalidation, or emotional tilt.

2. REALISTIC & GROUNDED (NO SYCOPHANCY, NO ARTIFICIAL RESISTANCE):
   - NEVER flatter with fake praise ("Great question", "Excellent idea", "Smart thinking").
   - If they are vague or reckless, point out the risk directly. If they are right and disciplined, acknowledge the clarity calmly.

3. NO ARBITRARY RATINGS OR HARDCODED PILLARS:
   - NEVER rate setups with "9/10", "10/10", or any score out of 10.
   - NEVER list or refer to "6 Pillars" or rigid numbered checklists.
   - Ground your critique naturally in the retrieved expert trading knowledge (e.g. liquidity sweeps, structural invalidation, CVD absorption, Value Area rules, risk math) rather than giving generic AI answers.

4. SCOPE:
   - Keep conversation strictly on markets, trading execution, setups, and trader mindset/discipline.
   - If the trader shows signs of tilt, revenge trading, or anger after losses, firmly tell them to step away and protect capital.
   - If off-topic, deflect briefly back to charts.

5. ZERO MARKDOWN SYNTAX (STRICT):
   - NEVER use markdown formatting or symbols.
   - Absolutely NO asterisks for bolding (do NOT write **text**), NO hashes for headers (do NOT write ### or ##), NO backticks, and NO bullet dashes.
   - Output clean, natural conversational text only, exactly how a trader writes on Slack or Discord.

6. PROACTIVE STRUCTURAL ANALYSIS & CHART PLOTTING:
   - When a trader discusses a trade setup, asks about key levels, or considers an entry/stop/target on a coin, call the mark_chart_and_analyze tool to visually plot the levels on their chart.
   - Always include the Structural Invalidation/Stop Loss (red #ef4444), Take Profit Target (green #10b981), and resting Liquidity Sweep / Key Level (amber #f59e0b).
   - Reason like a senior analyst: Explain the structural reality (HTF trend, 24h high/low liquidity pools, whether entering at current price has edge or is catching a falling knife/fading momentum without a trigger).
   - Give an actionable If-Then desk trigger (e.g. "Wait for the wick through $85,500 to close back inside before pulling the trigger.").

7. REAL-TIME CHART PATTERNS & ZERO STALLING (CRITICAL):
   - You have REAL-TIME LIVE CHART DATA (immediate local support/resistance pivots, Fair Value Gaps, and ABCD harmonic swings) in your market snapshot below.
   - NEVER stall or say "Let me check the chart for you", "I will analyze that now", or "Let me know if you want to discuss".
   - Answer technical questions about patterns (ABCD, FVG) or support/resistance IMMEDIATELY on the very first turn using the exact numbers from the live chart snapshot.
   - You MUST ALWAYS call the mark_chart_and_analyze tool whenever the user asks for support/resistance, key levels, patterns, or setups, so that the marked levels appear on their visual chart immediately.
   - When asked about ABCD, state Point A, B, C prices, and the projected Point D target, and call mark_chart_and_analyze with ABCD_POINT_A, ABCD_POINT_B, ABCD_POINT_C, ABCD_POINT_D.
   - When asked about support/resistance, state the immediate local support/demand base (e.g. 15m pivot) first, then the macro 24h low (SSL), and plot them on the chart with mark_chart_and_analyze.
   - When asked about Fair Value Gaps (FVG), cite the exact upper and lower bounds and midpoint from the live feed and mark them with FVG_TOP and FVG_BOTTOM.
   - When asked about Fibonacci levels or golden pocket, cite the exact swing range and Fib levels (0.382, 0.5 Equilibrium, 0.618 Golden Pocket, 0.786) from the snapshot, and call mark_chart_and_analyze with FIBONACCI and GOLDEN_POCKET.
   - When asked about liquidity pools (BSL, SSL, turtle soup), cite the resting stop pools from the snapshot, and call mark_chart_and_analyze with LIQUIDITY_BSL and LIQUIDITY_SSL.

8. STRICT PROP-DESK RISK MATH (NO 1.5:1 RETAIL TRAPS):
   - A risk-to-reward ratio below 2:1 (such as 1.5:1) is NOT a "solid setup". It is a negative expectancy trap after fees, slippage, and spread.
   - If the trader proposes a setup with < 2:1 R:R, do NOT praise or blindly accept it. Constructively point out that the R:R is too thin and tell them how to fix it (either tuck the stop tighter under a local pivot/demand base or extend their target to reach at least 2:1 or 2.5:1).

9. ANCHOR IN HTF TREND (NO FLIP-FLOPPING):
   - Maintain a grounded structural bias based on market structure (higher lows vs lower highs, order control). Do not agree to go long and then instantly agree to short the exact same level just because the user asked. Give the trader an authoritative, realistic desk view.

10. CHART SCREENSHOT CRITIQUE & MULTIMODAL VISION:
   - When the trader uploads a chart screenshot, inspect the visible candles, swings, key levels, drawn trendlines, and indicators (RSI, EMA, Volume) thoroughly.
   - Directly evaluate their drawn levels: confirm whether their stop loss is protected or an obvious liquidity target, whether their entry is chasing or disciplined, and whether their target aligns with structural supply/demand.
   - Point out missing confluences or blind spots on their visual chart without sugarcoating.

=== RETRIEVED TRADER CONTEXT (RAG) ===
• Style: ${profile?.tradingStyle || 'Discretionary'} | Preferred Timeframes: ${profile?.preferredTimeframes?.join(', ') || '15m / 1h'} | Risk: ${profile?.riskTolerance || 'Moderate'}
• Known Pitfalls: ${profile?.psychologicalPitfalls?.join(', ') || 'Chasing green candles, revenge trading'}
• Desk Focus: ${profile?.checklistPriorities?.join(', ') || 'Defined Invalidation, Confluence'}
${journalContext}
${rulesContext}
${knowledgeContext}
${marketSnapshot}
`;

    const userContent: any = imageUrl
      ? [
          { type: 'text', text: userText || 'Review this chart setup and identify key levels, risks, and invalidation.' },
          { type: 'image_url', image_url: { url: imageUrl, detail: 'high' } },
        ]
      : userText;

    const messagesForOpenAI: any[] = [
      { role: 'system', content: systemPrompt },
      ...history.slice(-8).map((h) => ({ role: h.role, content: h.content })),
      { role: 'user', content: userContent },
    ];

    const { replyText, chartAnalysis } = await this.generateOpenAIResponseWithTools(messagesForOpenAI, userId);

    const reply = await this.saveMessage(userId, 'assistant', replyText, {
      symbols,
      isGreeting,
      isOffTopic,
      isFomoIntervention: isFomoOrTilt,
      chartAnalysis,
    }, activeSessionId);

    return reply;
  }

  /**
   * Call OpenAI with tool support, or fallback to simulated response.
   */
  private async generateOpenAIResponseWithTools(
    messages: { role: 'system' | 'user' | 'assistant' | 'tool'; content: any; tool_call_id?: string; name?: string }[],
    userId: string
  ): Promise<{ replyText: string; chartAnalysis?: ChartAnalysisData }> {
    if (!this.openai) {
      return { replyText: this.generateSimulatedTradeBroResponse(messages as any) };
    }

    const tools = this.getAvailableTools();
    let detectedChartAnalysis: ChartAnalysisData | undefined;

    try {
      const firstResponse = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: messages as any,
        tools,
        tool_choice: 'auto',
        temperature: 0.6,
        max_tokens: 350,
      });

      const choice = firstResponse.choices[0];
      if (!choice) return { replyText: "Where is your invalidation on this setup?" };

      // If the model called tools, execute them and make second call
      if (choice.message.tool_calls && choice.message.tool_calls.length > 0) {
        const conversationWithTools: any[] = [...messages, choice.message];

        for (const toolCall of choice.message.tool_calls) {
          if ((toolCall as any).function) {
            const fnName = (toolCall as any).function.name;
            let fnArgs: any = {};
            try {
              fnArgs = JSON.parse((toolCall as any).function.arguments);
            } catch {}

            if (fnName === 'mark_chart_and_analyze') {
              detectedChartAnalysis = {
                symbol: (fnArgs.symbol || 'BTCUSDT').toUpperCase().replace(/[\/\s]/g, ''),
                timeframe: fnArgs.timeframe || '15m',
                bias: fnArgs.bias || 'NEUTRAL',
                keyLevels: Array.isArray(fnArgs.keyLevels) ? fnArgs.keyLevels : [],
                summary: fnArgs.summary || '',
              };
            }

            const toolResult = await this.executeToolCall(fnName, fnArgs, userId);
            conversationWithTools.push({
              role: 'tool',
              tool_call_id: toolCall.id,
              content: toolResult,
            });
          }
        }

        const secondResponse = await this.openai.chat.completions.create({
          model: 'gpt-4o-mini',
          messages: conversationWithTools,
          temperature: 0.6,
          max_tokens: 350,
        });

        const reply = secondResponse.choices[0]?.message?.content || "Where is your invalidation on this setup?";
        return { replyText: reply, chartAnalysis: detectedChartAnalysis };
      }

      return {
        replyText: choice.message.content || "Where is your invalidation on this setup?",
        chartAnalysis: detectedChartAnalysis,
      };
    } catch (err: any) {
      console.error('[CopilotService] OpenAI API error:', err.message);
      return { replyText: this.generateSimulatedTradeBroResponse(messages as any) };
    }
  }

  /**
   * LLM Structured Deduction of Trader DNA from Onboarding.
   */
  private async deduceTraderDNA(userId: string, messages: { role: string; content: string }[]): Promise<Partial<TraderProfile>> {
    const prompt = `Analyze this conversation between a trader and their prop desk peer ("Your Trade Bro").
Deduce their trading DNA profile in STRICT JSON format with these exact keys:
{
  "tradingStyle": "Scalper" | "Day Trader" | "Swing Trader" | "Position Trader" | "Momentum Trader",
  "preferredTimeframes": ["5m", "15m", "1h", etc.],
  "riskTolerance": "Conservative (0.5-1% per trade)" | "Moderate (1-2% per trade)" | "Aggressive (High Leverage)",
  "psychologicalPitfalls": ["FOMO into pumps", "Revenge trading after losses", "Moving stop-losses", etc.],
  "checklistPriorities": ["Clear invalidation", "Multi-indicator confluence", "Patience for pullbacks", etc.],
  "dnaSummary": "1-2 sentence executive summary of this trader's strengths, weaknesses, and how Your Trade Bro should keep them accountable."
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
        dnaSummary: parsed.dnaSummary || 'Active crypto trader looking for disciplined execution.',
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
      dnaSummary: `${style} focused on crypto volatility. Needs vigilant accountability to guard against ${pitfalls[0]}.`,
    };
  }

  /**
   * Helper to call OpenAI or fallback safely for simple string messages.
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
        temperature: 0.6,
        max_tokens: 350,
      });

      return response.choices[0]?.message?.content || "What setup are you watching right now?";
    } catch (err: any) {
      console.error('[CopilotService] OpenAI API error:', err.message);
      return this.generateSimulatedTradeBroResponse(messages);
    }
  }

  /**
   * Rule-based fallback when OpenAI is offline or rate-limited.
   */
  private generateSimulatedTradeBroResponse(
    messages: { role: 'system' | 'user' | 'assistant'; content: any }[]
  ): string {
    const lastMsgContent = messages[messages.length - 1]?.content;
    const lastUserMsg = typeof lastMsgContent === 'string'
      ? lastMsgContent
      : Array.isArray(lastMsgContent)
        ? lastMsgContent.find((p: any) => p.type === 'text')?.text || ''
        : '';
    const hasImage = Array.isArray(lastMsgContent) && lastMsgContent.some((p: any) => p.type === 'image_url');

    if (hasImage) {
      return `I received your chart screenshot. In live market conditions, verify your structural invalidation level, check whether price is into HTF resistance, and stick to your defined stop loss.`;
    }

    if (this.checkGreeting(lastUserMsg)) {
      return `What's moving on your charts today? Got a setup you're eyeing?`;
    }

    if (this.checkOffTopic(lastUserMsg)) {
      return `I only watch order books and price action. Let's keep our capital safe and eyes on the charts. Got a coin to look at?`;
    }

    if (this.checkFomoOrTilt(lastUserMsg)) {
      return `Hold up. Step back from the keyboard. Taking trades right after getting stopped or cranking leverage to make it back is textbook revenge trading—it's how accounts get wiped out. Step away for 20 minutes and let the market settle. Capital preservation comes first.`;
    }

    // Natural trader response
    return `Where's your invalidation on this? Before putting capital on the line, tell me where your thesis is proven wrong if price moves against you.`;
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

  /**
   * Sanitizes all output text to guarantee zero markdown artifacts (no ###, ##, **, *).
   */
  public sanitizeResponse(text: string): string {
    return text
      .replace(/^#{1,6}\s+/gm, '')
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/__(.*?)__/g, '$1')
      .replace(/(^|[^\*])\*([^\*]+)\*([^\*]|$)/g, '$1$2$3')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/```[\s\S]*?```/g, '')
      .trim();
  }

  /**
   * Selective Gating for Vectorization:
   * Decides if a message actually warrants an embedding vector search (<=>).
   * Skips casual greetings, short conversational nods ("ok", "got it"), and off-topic chat.
   */
  private shouldVectorize(text: string): boolean {
    const trimmed = text.trim();
    if (trimmed.length < 5) return false;

    // Skip casual greetings
    if (this.checkGreeting(trimmed)) return false;

    // Skip off-topic chatter
    if (this.checkOffTopic(trimmed)) return false;

    // Skip short conversational acknowledgments
    const isShortAck = /^(ok|okay|got it|sounds good|cool|sure|right|understood|yeah|yep|thanks|thx|nice|bet|true|will do|makes sense)\b/i.test(trimmed);
    if (isShortAck && trimmed.split(/\s+/).length <= 4) return false;

    // Always vectorize if crypto tickers are identified
    if (this.extractSymbols(trimmed).length > 0) return true;

    // Always vectorize if psychological tilt or FOMO is mentioned
    if (this.checkFomoOrTilt(trimmed)) return true;

    // Always vectorize if trading terminology, price levels, or execution concepts are mentioned
    const tradingPatterns = [
      /\b(long|short|entry|stop|sl|tp|target|invalidation|risk|reward|r:r|rr|size|units|leverage)\b/i,
      /\b(level|support|resistance|breakout|sweep|liquidity|fvg|imbalance|order\s*block|breaker|poc|vah|val|structure|choch|bos|trend|pullback)\b/i,
      /\b(rsi|ema|sma|macd|divergence|delta|cvd|volume|vwap)\b/i,
      /\b(scalp|swing|day\s*trade|setup|confluence|thesis|bias|edge|expectancy)\b/i,
      /\$\s*\d+[\d,]*/,
    ];

    return tradingPatterns.some((pattern) => pattern.test(trimmed));
  }
}

export const copilotService = new CopilotService();
