// ============================================================================
// SENTIO TRADE — TRADING KNOWLEDGE RAG SERVICE (pgvector + Embeddings)
// Provides:
// 1. Institutional-grade trading knowledge base across 7 core disciplines:
//    - Market Structure & Liquidity (BOS, CHoCH, Liquidity Sweeps, EQH/EQL)
//    - Order Flow & Imbalances (FVG, Order Blocks, Breakers, Delta Divergence)
//    - Auction Market Theory (POC, Value Area, 80% Rule, Acceptance/Rejection)
//    - Multi-Timeframe Alignment (HTF bias vs LTF execution, structural invalidation)
//    - Risk Management & Asymmetry (Expectancy, fractional risk, position sizing)
//    - Psychological Pitfalls & Tilt Diagnostics (FOMO, revenge, moving stops)
//    - Execution & Invalidation Rules (FTA, trailing stops, confirmation entry)
// 2. Vectorization via OpenAI text-embedding-3-small (1536 dimensions)
// 3. Vector Similarity Search via PostgreSQL pgvector (HNSW index, cosine distance)
// ============================================================================

import OpenAI from 'openai';
import { config } from '../config/index.js';
import { query, queryOne } from '../config/database.js';

export interface TradingKnowledgeChunk {
  id?: string;
  category:
    | 'MARKET_STRUCTURE'
    | 'LIQUIDITY_ORDERFLOW'
    | 'AUCTION_MARKET_THEORY'
    | 'MULTI_TIMEFRAME'
    | 'RISK_MANAGEMENT'
    | 'PSYCHOLOGY_TILT'
    | 'SETUP_EXECUTION';
  title: string;
  content: string;
  similarity?: number;
  metadata?: Record<string, any>;
}

export const INSTITUTIONAL_KNOWLEDGE_CORPUS: Omit<TradingKnowledgeChunk, 'id' | 'similarity'>[] = [
  // ── 1. MARKET STRUCTURE & LIQUIDITY ──────────────────────────────────────
  {
    category: 'MARKET_STRUCTURE',
    title: 'Market Structure: BOS vs CHoCH and Structural Shifts',
    content:
      'Market structure defines directional momentum. A Break of Structure (BOS) occurs when price breaks and closes beyond a previous swing high in an uptrend or swing low in a downtrend, confirming trend continuation. A Change of Character (CHoCH) is the earliest signal of a potential trend reversal, occurring when price violates the counter-trend swing point with impulsive candle body displacement. Never trade against HTF structure based purely on lower-timeframe chop. A wick beyond a level is liquidity capture; only a strong candle body close confirms true structural break.',
    metadata: { tags: ['bos', 'choch', 'structure', 'trend', 'reversal'] },
  },
  {
    category: 'MARKET_STRUCTURE',
    title: 'Liquidity Pools: Buy-Side (BSL), Sell-Side (SSL) & Turtle Soup Sweeps',
    content:
      'Liquidity resides where retail stops cluster: above Equal Highs (EQH), Previous Day High (PDH), and below Equal Lows (EQL), Previous Day Low (PDL). Institutions cannot enter large positions without counterparties. They engineer sweeps into these stop pools to fill orders. A Turtle Soup or liquidity sweep occurs when price penetrates a key high/low to trigger stops, immediately prints an aggressive wick rejection with high volume, and closes back inside the range. A genuine setup enters on the retest following the sweep, targeting internal liquidity on the opposite side.',
    metadata: { tags: ['liquidity', 'bsl', 'ssl', 'sweep', 'turtle_soup', 'stop_hunt'] },
  },
  {
    category: 'MARKET_STRUCTURE',
    title: 'Range Trading: Deviations, Failed Auctions & POC Rotation',
    content:
      'During range-bound markets, price tests boundaries repeatedly. A range deviation occurs when price expands outside Range High (RH) or Range Low (RL), induces breakout traders, and promptly closes back inside the range. This constitutes a failed auction. The high-probability trade is to enter on the range reclaim, placing the stop loss strictly outside the deviation wick, targeting first the Point of Control (POC) and ultimately the opposite range boundary.',
    metadata: { tags: ['range', 'deviation', 'failed_auction', 'poc', 'mean_reversion'] },
  },

  // ── 2. ORDER FLOW & IMBALANCES ───────────────────────────────────────────
  {
    category: 'LIQUIDITY_ORDERFLOW',
    title: 'Fair Value Gaps (FVG) and Market Inefficiency Rebalancing',
    content:
      'A Fair Value Gap (FVG) is a 3-candle price imbalance created by aggressive displacement where candle 1 wick and candle 3 wick do not overlap. Bullish FVGs (BISI) leave unfilled buy-side inefficiency; Bearish FVGs (SIBI) leave sell-side inefficiency. Price functions as an auction and acts like a magnet to rebalance these voids. High-probability entries wait for price to retrace into the FVG (often 50% Consequent Encroachment) in the direction of HTF trend, invalidating if the body closes through the opposite end of the gap.',
    metadata: { tags: ['fvg', 'imbalance', 'displacement', 'fair_value_gap', 'consequent_encroachment'] },
  },
  {
    category: 'LIQUIDITY_ORDERFLOW',
    title: 'Order Blocks & Breaker Blocks Polarity Shifts',
    content:
      'A Bullish Order Block is the last down-close candle prior to an impulsive upward displacement that breaks structure (BOS). It represents institutional accumulation. A Breaker Block occurs when an order block fails to hold and price slices through it impulsively. The failed order block flips polarity: former support becomes major dynamic resistance (or vice versa). When price retests the breaker block with decreasing volume, it offers an asymmetric entry with clear structural invalidation.',
    metadata: { tags: ['order_block', 'breaker_block', 'ob', 'mitigation', 'retest'] },
  },
  {
    category: 'LIQUIDITY_ORDERFLOW',
    title: 'Cumulative Volume Delta (CVD) Divergences & Absorption',
    content:
      'Cumulative Volume Delta (CVD) measures the net aggressive buying vs selling volume. CVD divergence reveals institutional absorption. When price makes a lower low but CVD makes a higher low, aggressive market sellers are hitting the bid, but passive institutional limit orders are absorbing all selling pressure. This signals an impending violent short squeeze. Conversely, higher highs in price with declining CVD signals aggressive buying exhaustion into passive limit asks.',
    metadata: { tags: ['cvd', 'delta', 'order_flow', 'absorption', 'divergence', 'volume'] },
  },

  // ── 3. AUCTION MARKET THEORY ─────────────────────────────────────────────
  {
    category: 'AUCTION_MARKET_THEORY',
    title: 'Auction Market Theory: Value Area (VAH/VAL) & The 80% Rule',
    content:
      'Markets exist to facilitate trade between buyers and sellers. Value Area encapsulates the price range where 70% of volume transpired. Value Area High (VAH) is upper fair value; Value Area Low (VAL) is lower fair value; Point of Control (POC) is maximum volume agreement. Under the 80% Rule: if price opens or moves outside the Value Area and then re-enters and accepts for two consecutive periods (e.g. two 30m closes), there is an 80% statistical probability of rotating completely through the Value Area to the opposite boundary.',
    metadata: { tags: ['auction_market_theory', 'vah', 'val', 'poc', '80_percent_rule', 'volume_profile'] },
  },

  // ── 4. MULTI-TIMEFRAME ALIGNMENT & INVALIDATION ───────────────────────────
  {
    category: 'MULTI_TIMEFRAME',
    title: 'Multi-Timeframe Top-Down Protocol & Execution Precision',
    content:
      'Trading without multi-timeframe alignment is gambling. 1. Higher Timeframe (Daily/4H): Establishes macro directional bias, major liquidity pools, and key supply/demand. 2. Intermediate Timeframe (1H/15m): Identifies local market structure shifts (CHoCH), range deviations, and key order blocks. 3. Lower Timeframe (5m/1m): Entry trigger only. Look for a liquidity sweep followed by immediate lower timeframe displacement and FVG formation. Never buy HTF resistance or sell HTF support regardless of lower-timeframe bullishness.',
    metadata: { tags: ['multi_timeframe', 'mtf', 'htf_bias', 'ltf_execution', 'alignment'] },
  },
  {
    category: 'MULTI_TIMEFRAME',
    title: 'Structural Invalidation: Non-Negotiable Mathematical Stop Placement',
    content:
      'Invalidation is the exact price level where your trade thesis is proven mathematically and structurally wrong. It must NEVER be an arbitrary dollar loss or fixed percentage (e.g., "-2% stop"). In a long trade, invalidation sits strictly below the swing low that initiated the displacement or beneath the swept liquidity level. If price breaches that level, the thesis is invalidated and the trade must be closed immediately without hope or hesitation. If the distance to structural invalidation is too wide for your risk tolerance, reduce position size—do NOT tighten stop to an arbitrary level.',
    metadata: { tags: ['invalidation', 'stop_loss', 'risk', 'structural_stop', 'thesis'] },
  },

  // ── 5. RISK MANAGEMENT & ASYMMETRIC EDGE ─────────────────────────────────
  {
    category: 'RISK_MANAGEMENT',
    title: 'Asymmetric Risk-to-Reward and Mathematical Expectancy',
    content:
      'Edge is determined by mathematical expectancy: E = (Win_Rate * Avg_Win) - (Loss_Rate * Avg_Loss). A 40% win-rate system with a 3:1 reward-to-risk ratio has high profitability (E = 0.40 * 3 - 0.60 * 1 = +0.6R per trade). Never enter trades offering less than 2:1 R:R. Position size must always be determined by risk capital divided by distance to invalidation: Position_Units = (Account_Equity * Risk_Percentage) / |Entry - Invalidation|. Invariant rule: Never risk more than 1-2% of total trading equity on any single idea.',
    metadata: { tags: ['risk_reward', 'expectancy', 'position_sizing', 'asymmetry', 'capital_preservation'] },
  },
  {
    category: 'SETUP_EXECUTION',
    title: 'Trade Management: First Trouble Area (FTA) & Breakeven Discipline',
    content:
      'Execution does not end at entry. Always identify the First Trouble Area (FTA)—the nearest untested order block, opposing liquidity pool, or POC where counter-trend orders will defend. Take 30% to 50% off the table at FTA to guarantee a winning trade and finance your risk. Only trail stop loss to breakeven AFTER price has formed a new structural pivot in your trade direction. Moving stop to breakeven prematurely causes stop-outs on routine retests before the expansion move occurs.',
    metadata: { tags: ['fta', 'trade_management', 'partials', 'breakeven', 'scaling'] },
  },

  // ── 6. PSYCHOLOGY & TILT DIAGNOSTICS ─────────────────────────────────────
  {
    category: 'PSYCHOLOGY_TILT',
    title: 'FOMO Intervention: The Trap of Chasing Green Candles',
    content:
      'Chasing an asset after a massive green impulse candle is the most common retail failure mode. When price has already extended 3+ standard deviations from its 20 EMA or VWAP, risk-to-reward is fundamentally inverted: upside is exhausted while downside risk to mean reversion is massive. Retail market buys provide the exit liquidity for smart money taking profits. The discipline rule: If you missed the entry at structural invalidation, the trade is gone. Wait for the pullback, consolidation, and new confirmation.',
    metadata: { tags: ['fomo', 'chasing', 'psychology', 'overextended', 'greed'] },
  },
  {
    category: 'PSYCHOLOGY_TILT',
    title: 'Revenge Trading & Cortisol Tilt Prevention',
    content:
      'Taking a loss activates the brain\'s threat-response system, releasing cortisol and adrenaline that impairs the prefrontal cortex (rational decision-making). Revenge trading—immediately re-entering the market or sizing up leverage to "win back" lost money—is the primary cause of blown accounts. Discipline protocol: After 2 consecutive stop-outs or any emotionally jarring loss, enforce an immediate mandatory 20-minute walkaway from all screens. The market will be here tomorrow; your capital will not if you trade tilted.',
    metadata: { tags: ['revenge_trading', 'tilt', 'cortisol', 'psychology', 'discipline', 'losses'] },
  },
  {
    category: 'PSYCHOLOGY_TILT',
    title: 'The Mortal Sin: Moving or Canceling Stop-Losses Mid-Trade',
    content:
      'Moving a stop-loss further away when price approaches it is the single most destructive psychological habit in trading. It converts a calculated, controlled 1R business expense into an existential catastrophe. A stop-loss hit is not a failure; it is neutral market feedback that the specific thesis was invalid. Accepting small, planned losses allows you to stay solvent long enough to capture massive asymmetric expansions. Never alter an invalidation level mid-trade unless trailing it in profit.',
    metadata: { tags: ['moving_stops', 'stop_loss', 'discipline', 'catastrophe', 'psychology'] },
  },
];

export class RagKnowledgeService {
  private openai: OpenAI | null = null;
  private isInitialized = false;

  constructor() {
    if (config.ai.openai.apiKey) {
      this.openai = new OpenAI({ apiKey: config.ai.openai.apiKey });
    }
  }

  /**
   * Generates a 1536-dimensional vector embedding for a text chunk using text-embedding-3-small.
   */
  async generateEmbedding(text: string): Promise<number[] | null> {
    if (!this.openai) return null;
    try {
      const response = await this.openai.embeddings.create({
        model: 'text-embedding-3-small',
        input: text.replace(/\n+/g, ' ').trim(),
        dimensions: 1536,
      });
      return response.data[0]?.embedding || null;
    } catch (err: any) {
      console.warn('[RagKnowledgeService] generateEmbedding warning:', err.message);
      return null;
    }
  }

  /**
   * Initializes the trading knowledge base:
   * Ensures the table exists and embeds the knowledge corpus into PostgreSQL via pgvector.
   */
  async initializeKnowledgeBase(): Promise<void> {
    if (this.isInitialized) return;

    try {
      // 1. Ensure table and index exist
      await query(`
        CREATE TABLE IF NOT EXISTS trading_knowledge_chunks (
          id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          category VARCHAR(50) NOT NULL,
          title VARCHAR(255) NOT NULL,
          content TEXT NOT NULL,
          embedding vector(1536),
          metadata JSONB DEFAULT '{}',
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);

      await query(`
        CREATE INDEX IF NOT EXISTS idx_knowledge_category ON trading_knowledge_chunks(category);
      `);

      try {
        await query(`
          CREATE INDEX IF NOT EXISTS idx_knowledge_embedding 
          ON trading_knowledge_chunks USING hnsw (embedding vector_cosine_ops);
        `);
      } catch {}

      // 2. Check if already seeded
      const countRes = await queryOne<{ count: string }>(
        'SELECT COUNT(*) as count FROM trading_knowledge_chunks'
      );
      const count = parseInt(countRes?.count || '0', 10);

      if (count < INSTITUTIONAL_KNOWLEDGE_CORPUS.length) {
        console.log(`[RagKnowledgeService] Seeding ${INSTITUTIONAL_KNOWLEDGE_CORPUS.length} trading knowledge chunks with pgvector...`);

        for (const item of INSTITUTIONAL_KNOWLEDGE_CORPUS) {
          // Check if already exists by title
          const existing = await queryOne<any>(
            'SELECT id FROM trading_knowledge_chunks WHERE title = $1',
            [item.title]
          );

          if (!existing) {
            const textToEmbed = `${item.title}: ${item.content}`;
            const embedding = await this.generateEmbedding(textToEmbed);

            if (embedding && embedding.length === 1536) {
              const vectorString = `[${embedding.join(',')}]`;
              await query(
                `INSERT INTO trading_knowledge_chunks (category, title, content, embedding, metadata)
                 VALUES ($1, $2, $3, $4::vector, $5)`,
                [item.category, item.title, item.content, vectorString, JSON.stringify(item.metadata || {})]
              );
            } else {
              // Insert without embedding if OpenAI key is not provided
              await query(
                `INSERT INTO trading_knowledge_chunks (category, title, content, metadata)
                 VALUES ($1, $2, $3, $4)`,
                [item.category, item.title, item.content, JSON.stringify(item.metadata || {})]
              );
            }
          }
        }
        console.log('[RagKnowledgeService] ✅ Trading knowledge corpus seeded successfully.');
      }

      this.isInitialized = true;
    } catch (err: any) {
      console.error('[RagKnowledgeService] initializeKnowledgeBase error:', err.message);
    }
  }

  /**
   * Vector Similarity Search using PostgreSQL pgvector cosine distance (<=>).
   * Finds the most conceptually relevant institutional trading principles for any user setup or question.
   */
  async searchTradingKnowledge(queryText: string, limit = 2): Promise<TradingKnowledgeChunk[]> {
    await this.initializeKnowledgeBase();

    try {
      const queryEmbedding = await this.generateEmbedding(queryText);

      // 1. If vector embedding generated, perform real pgvector cosine similarity search
      if (queryEmbedding && queryEmbedding.length === 1536) {
        const vectorString = `[${queryEmbedding.join(',')}]`;
        const rows = await query<any>(
          `SELECT id, category, title, content, metadata,
                  1 - (embedding <=> $1::vector) AS similarity
           FROM trading_knowledge_chunks
           WHERE embedding IS NOT NULL
           ORDER BY embedding <=> $1::vector ASC
           LIMIT $2`,
          [vectorString, limit]
        );

        if (rows && rows.length > 0) {
          return rows.map((r) => ({
            id: r.id,
            category: r.category,
            title: r.title,
            content: r.content,
            similarity: parseFloat(r.similarity || '0'),
            metadata: typeof r.metadata === 'string' ? JSON.parse(r.metadata) : r.metadata,
          }));
        }
      }

      // 2. Lexical / Keyword fallback if embeddings are unavailable or offline
      return this.lexicalSearchFallback(queryText, limit);
    } catch (err: any) {
      console.warn('[RagKnowledgeService] searchTradingKnowledge fallback triggered:', err.message);
      return this.lexicalSearchFallback(queryText, limit);
    }
  }

  /**
   * Fast BM25-style keyword fallback to guarantee 100% system availability.
   */
  private lexicalSearchFallback(queryText: string, limit = 2): TradingKnowledgeChunk[] {
    const tokens = queryText.toLowerCase().split(/\W+/).filter((t) => t.length > 2);
    if (tokens.length === 0) return [];

    const scored = INSTITUTIONAL_KNOWLEDGE_CORPUS.map((chunk) => {
      const text = `${chunk.title} ${chunk.content} ${(chunk.metadata?.tags || []).join(' ')}`.toLowerCase();
      let score = 0;
      for (const token of tokens) {
        if (text.includes(token)) score += 1;
      }
      return { ...chunk, similarity: score / Math.max(tokens.length, 1) };
    });

    return scored
      .filter((s) => (s.similarity || 0) > 0)
      .sort((a, b) => (b.similarity || 0) - (a.similarity || 0))
      .slice(0, limit);
  }
}

export const ragKnowledgeService = new RagKnowledgeService();
