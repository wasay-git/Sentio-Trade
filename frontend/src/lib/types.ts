// ============================================================================
// SENTIO TRADE — SHARED TYPES (Frontend)
// ============================================================================

export type AssetClass = 'EQUITY' | 'CRYPTO' | 'FOREX' | 'COMMODITY';
export type Urgency = 'BREAKING' | 'WATCH' | 'LOW';
export type ChannelType = 'TELEGRAM' | 'WHATSAPP' | 'EMAIL' | 'DISCORD' | 'IN_APP';
export type ConditionType =
  | 'PRICE_ABOVE' | 'PRICE_BELOW' | 'PRICE_ZONE'
  | 'VOLUME_SPIKE' | 'RSI_THRESHOLD' | 'EMA_CROSSOVER'
  | 'PERCENTAGE_MOVE' | 'NEWS_SENTIMENT' | 'BREAKOUT'
  | 'MACD_CROSSOVER' | 'BOLLINGER_BAND_BREAKOUT'
  | 'STOCHASTIC_THRESHOLD'
  | 'CCI_THRESHOLD'
  | 'ADX_THRESHOLD'
  | 'AWESOME_OSCILLATOR_CROSSOVER'
  | 'MOMENTUM_THRESHOLD'
  | 'STOCH_RSI_THRESHOLD'
  | 'WILLIAMS_R_THRESHOLD'
  | 'ULTIMATE_OSCILLATOR_THRESHOLD'
  | 'ICHIMOKU_CROSSOVER'
  | 'VWMA_CROSSOVER'
  | 'HMA_CROSSOVER'
  | 'SMA_CROSSOVER';

export interface Asset {
  id: string;
  symbol: string;
  name: string;
  assetClass: AssetClass;
  country: string;
}

export interface LiveAssetState extends Asset {
  price: number;
  change: number;
  volume: string;
  rsi: number;
  sentiment: number;
  zone: string;
  buyerSellerControl?: 'BUYERS' | 'SELLERS' | 'NEUTRAL';
  timeframes?: Record<string, {
    rsi14: number | null;
    ema20: number | null;
    ema50: number | null;
    smaVolume20: number | null;
    volume: string;
    buyerSellerControl: 'BUYERS' | 'SELLERS' | 'NEUTRAL';
    macd?: { macd: number; signal: number; histogram: number } | null;
    bb?: { upper: number; middle: number; lower: number } | null;
    stoch?: { k: number; d: number } | null;
    cci?: number | null;
    adx?: number | null;
    ao?: number | null;
    momentum?: number | null;
    stochRsi?: { k: number; d: number } | null;
    williamsR?: number | null;
    ultimateOscillator?: number | null;
    ichimoku?: { conversion: number; base: number; spanA: number; spanB: number } | null;
    vwma?: number | null;
    hma?: number | null;
    sma?: { [period: number]: number } | null;
    ema?: { [period: number]: number } | null;
  }>;
}

export interface NewsCluster {
  id: string;
  masterHeadline: string;
  sentimentScore: number;
  urgency: Urgency;
  affectedAssets: string[];
  aiSummary: string | null;
  articleCount: number;
  sourceHeadlines: SourceHeadline[];
  createdAt: string;
}

export interface SourceHeadline {
  outlet: string;
  headline: string;
  publishedAt: string;
}

export interface RuleCondition {
  type: ConditionType;
  params: Record<string, any>;
}

export interface AlertRule {
  id: string;
  assetSymbol: string;
  name: string | null;
  isEnabled: boolean;
  conditions: RuleCondition[];
  confluenceOperator: 'AND' | 'OR';
  channels: ChannelType[];
  cooldownMinutes: number;
}

export interface AlertPayload {
  id?: string;
  symbol: string;
  title: string;
  urgency?: Urgency;
  priceState: string;
  volumeState: string;
  technicalState: string;
  newsContext: string | null;
  matchedConditions?: string[];
  whyItMatters: string;
  historicalPrecedent: string | null;
  watchNext: string;
  userFeedback?: 'MADE_MONEY' | 'SAVED_LOSS' | 'NOT_HELPFUL' | null;
}

export interface BacktestStats {
  totalTriggers: number;
  winningTrades: number;
  winRate: number;
  avgReturn3d: number;
  avgReturn24h: number;
  avgConfluenceScore: number;
}

export interface TickEvent {
  assetId: string;
  price: number;
  volume: number;
  change24h?: number;
  rsi14: number | null;
  timestamp: number;
}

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
    setupRating?: '10/10_GOD_TIER' | '9/10_PRIME' | '7/10_DECENT' | '5/10_MEDIOCRE' | 'SUB_5_FOMO_TRAP';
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

export interface JournalEntry {
  id: string;
  userId: string;
  symbol: string;
  direction: 'LONG' | 'SHORT';
  entryPrice: number;
  exitPrice: number | null;
  stopLoss: number | null;
  takeProfit: number | null;
  positionSize: number;
  pnl: number | null;
  pnlPercentage: number | null;
  rMultiple: number | null;
  outcome: 'WIN' | 'LOSS' | 'BREAKEVEN' | 'OPEN';
  setupConfluence: string[];
  emotionalState: string;
  rating: number;
  notes: string;
  lessonsLearned: string;
  enteredAt: string;
  exitedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface JournalEmotionStat {
  emotion: string;
  count: number;
  winRate: number;
  avgPnl: number;
}

export interface JournalStats {
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  breakevenTrades: number;
  winRate: number;
  totalPnl: number;
  avgPnl: number;
  totalRMultiple: number;
  avgRMultiple: number;
  profitFactor: number;
  avgWin: number;
  avgLoss: number;
  payoffRatio: number;
  bestTradePnl: number;
  worstTradePnl: number;
  disciplineScore: number;
  emotionBreakdown: JournalEmotionStat[];
}

export type JournalCategory =
  | 'DAILY_PREP'
  | 'SESSION_NOTES'
  | 'TRADE_REFLECT'
  | 'PSYCHOLOGY'
  | 'WEEKLY_REVIEW'
  | 'FREEFORM';

export type JournalMood =
  | 'DISCIPLINED'
  | 'FOCUSED'
  | 'CALM'
  | 'ANXIOUS'
  | 'FOMO'
  | 'FRUSTRATED'
  | 'EXHAUSTED'
  | 'CONVICTION';

export type JournalSession =
  | 'PRE_MARKET'
  | 'LONDON'
  | 'NEW_YORK'
  | 'ASIAN'
  | 'POST_MARKET'
  | 'WEEKEND';

export interface JournalChecklistItem {
  text: string;
  checked: boolean;
}

export interface JournalNote {
  id: string;
  userId: string;
  title: string;
  category: JournalCategory;
  mood: JournalMood;
  session: JournalSession;
  tags: string[];
  content: string;
  checklist: JournalChecklistItem[];
  chartUrl?: string | null;
  keyLesson?: string | null;
  rating: number;
  isPinned: boolean;
  entryDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface JournalLesson {
  id: string;
  title: string;
  keyLesson: string;
  category: JournalCategory;
  mood: JournalMood;
  isPinned: boolean;
  rating: number;
  entryDate: string;
}
