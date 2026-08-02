// ============================================================================
// SENTIO TRADE — SHARED TYPE DEFINITIONS
// ============================================================================

export type AssetClass = 'EQUITY' | 'CRYPTO' | 'FOREX' | 'COMMODITY';
export type Urgency = 'BREAKING' | 'WATCH' | 'LOW';
export type UserTier = 'STARTER' | 'PRO' | 'VIP';
export type ChannelType = 'TELEGRAM' | 'WHATSAPP' | 'EMAIL' | 'DISCORD' | 'IN_APP';
export type ConditionType =
  | 'PRICE_ABOVE'
  | 'PRICE_BELOW'
  | 'PRICE_ZONE'
  | 'VOLUME_SPIKE'
  | 'RSI_THRESHOLD'
  | 'EMA_CROSSOVER'
  | 'PERCENTAGE_MOVE'
  | 'NEWS_SENTIMENT'
  | 'BREAKOUT'
  | 'MACD_CROSSOVER'
  | 'BOLLINGER_BAND_BREAKOUT';

// --- Models ---

export interface User {
  id: string;
  email: string;
  fullName: string | null;
  tier: UserTier;
  isActive: boolean;
  createdAt: Date;
}

export interface UserPreferences {
  id: string;
  userId: string;
  telegramChatId: string | null;
  telegramEnabled: boolean;
  whatsappNumber: string | null;
  whatsappEnabled: boolean;
  emailAddress: string | null;
  emailEnabled: boolean;
  discordWebhookUrl: string | null;
  discordEnabled: boolean;
  pushEnabled: boolean;
  urgencyFilter: Urgency[];
  countryFilters: string[];
  alertStrictness: number;
}

export interface Asset {
  id: string;
  symbol: string;
  name: string;
  assetClass: AssetClass;
  exchange: string | null;
  country: string;
  isActive: boolean;
}

export interface MarketTick {
  assetId: string;
  price: number;
  volume: number;
  high: number;
  low: number;
  rsi14: number | null;
  ema20: number | null;
  ema50: number | null;
  smaVolume20: number | null;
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
  timestamp: Date;
}

export interface NewsCluster {
  id: string;
  masterHeadline: string;
  sentimentScore: number;
  urgency: Urgency;
  affectedAssets: string[];
  countryCode: string;
  aiSummary: string | null;
  articleCount: number;
  sourceHeadlines: SourceHeadline[];
  createdAt: Date;
}

export interface SourceHeadline {
  outlet: string;
  headline: string;
  url?: string;
  publishedAt: string;
}

export interface RuleCondition {
  type: ConditionType;
  params: Record<string, any>;
}

export interface AlertRule {
  id: string;
  userId: string;
  assetSymbol: string;
  name: string | null;
  isEnabled: boolean;
  conditions: RuleCondition[];
  confluenceOperator: 'AND' | 'OR';
  channels: ChannelType[];
  urgencyFilter: Urgency[];
  cooldownMinutes: number;
  lastTriggeredAt: Date | null;
  triggerCount: number;
  createdAt: Date;
}

export interface TriggerLog {
  id: string;
  ruleId: string | null;
  userId: string;
  assetSymbol: string;
  triggerPrice: number;
  triggerVolume: number | null;
  triggerRsi: number | null;
  sentimentScore: number | null;
  newsHeadline: string | null;
  confluenceScore: number | null;
  alertTitle: string;
  alertBody: string | null;
  channelsSent: ChannelType[];
  urgency: Urgency | null;
  return1h: number | null;
  return24h: number | null;
  return3d: number | null;
  triggeredAt: Date;
}

// --- API Request / Response DTOs ---

export interface CreateRuleRequest {
  assetSymbol: string;
  name?: string;
  conditions: RuleCondition[];
  confluenceOperator?: 'AND' | 'OR';
  channels?: ChannelType[];
  urgencyFilter?: Urgency[];
  cooldownMinutes?: number;
}

export interface AlertPayload {
  symbol: string;
  title: string;
  urgency: Urgency;
  confluenceScore: number;
  priceState: string;
  volumeState: string;
  technicalState: string;
  newsContext: string | null;
  whyItMatters: string;
  historicalPrecedent: string | null;
  watchNext: string;
}

export interface ConfluenceEvaluation {
  ruleId: string;
  matched: boolean;
  score: number; // 0-100
  matchedConditions: string[];
  failedConditions: string[];
  snapshot: {
    price: number;
    volume: number;
    rsi: number | null;
    sentiment: number | null;
    headline: string | null;
  };
}
