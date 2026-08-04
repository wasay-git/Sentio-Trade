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
  | 'MACD_CROSSOVER' | 'BOLLINGER_BAND_BREAKOUT';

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
  urgencyFilter?: Urgency[];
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
  rsi14: number | null;
  timestamp: number;
}
