// ============================================================================
// SENTIO TRADE — SHARED TYPE DEFINITIONS
// ============================================================================

export type AssetClass = 'EQUITY' | 'CRYPTO' | 'FOREX' | 'COMMODITY';
export type Urgency = 'BREAKING' | 'WATCH' | 'LOW';
export type UserTier = 'OBSERVER' | 'STRATEGIST';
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
  | 'BOLLINGER_BAND_BREAKOUT'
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
}

export interface Asset {
  id: string;
  symbol: string;
  name: string;
  assetClass: AssetClass;
  isActive: boolean;
}

export interface MarketTick {
  assetId: string;
  price: number;
  volume: number;
  high: number;
  low: number;
  change24h?: number;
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
  timestamp: Date;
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
  cooldownMinutes?: number;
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
}

export interface ConfluenceEvaluation {
  ruleId: string;
  matched: boolean;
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
