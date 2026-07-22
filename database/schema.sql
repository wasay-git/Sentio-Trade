-- ============================================================================
-- SENTIO TRADE — FULL DATABASE SCHEMA (PostgreSQL + pgvector)
-- ============================================================================

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgvector";

-- ============================================================================
-- 1. USERS & AUTH
-- ============================================================================

CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email         VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  full_name     VARCHAR(255),
  tier          VARCHAR(20) NOT NULL DEFAULT 'STARTER'
                CHECK (tier IN ('STARTER', 'PRO', 'VIP')),
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);

-- ============================================================================
-- 2. USER NOTIFICATION PREFERENCES
-- ============================================================================

CREATE TABLE user_preferences (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  -- Channel credentials
  telegram_chat_id    VARCHAR(100),
  telegram_enabled    BOOLEAN DEFAULT FALSE,
  whatsapp_number     VARCHAR(30),
  whatsapp_enabled    BOOLEAN DEFAULT FALSE,
  email_address       VARCHAR(255),
  email_enabled       BOOLEAN DEFAULT TRUE,
  discord_webhook_url TEXT,
  discord_enabled     BOOLEAN DEFAULT FALSE,
  push_enabled        BOOLEAN DEFAULT TRUE,

  -- Alert preferences
  urgency_filter      VARCHAR(20)[] DEFAULT ARRAY['BREAKING', 'WATCH'],
  country_filters     VARCHAR(10)[] DEFAULT ARRAY['US', 'GLOBAL'],
  alert_strictness    INTEGER DEFAULT 70 CHECK (alert_strictness BETWEEN 0 AND 100),

  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  UNIQUE(user_id)
);

-- ============================================================================
-- 3. ASSETS (EQUITIES, CRYPTO, FOREX, COMMODITIES)
-- ============================================================================

CREATE TABLE assets (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  symbol      VARCHAR(20) UNIQUE NOT NULL,
  name        VARCHAR(255) NOT NULL,
  asset_class VARCHAR(20) NOT NULL
              CHECK (asset_class IN ('EQUITY', 'CRYPTO', 'FOREX', 'COMMODITY')),
  exchange    VARCHAR(50),
  country     VARCHAR(10) DEFAULT 'US',
  is_active   BOOLEAN DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_assets_symbol ON assets(symbol);
CREATE INDEX idx_assets_class ON assets(asset_class);

-- Seed initial assets
INSERT INTO assets (symbol, name, asset_class, exchange, country) VALUES
  ('TSLA',    'Tesla Inc',             'EQUITY',    'NASDAQ',  'US'),
  ('NVDA',    'Nvidia Corp',           'EQUITY',    'NASDAQ',  'US'),
  ('AAPL',    'Apple Inc',             'EQUITY',    'NASDAQ',  'US'),
  ('MSFT',    'Microsoft Corp',        'EQUITY',    'NASDAQ',  'US'),
  ('AMZN',    'Amazon.com Inc',        'EQUITY',    'NASDAQ',  'US'),
  ('GOOGL',   'Alphabet Inc',          'EQUITY',    'NASDAQ',  'US'),
  ('META',    'Meta Platforms',        'EQUITY',    'NASDAQ',  'US'),
  ('BTC-USD', 'Bitcoin / USD',         'CRYPTO',    'GLOBAL',  'GLOBAL'),
  ('ETH-USD', 'Ethereum / USD',        'CRYPTO',    'GLOBAL',  'GLOBAL'),
  ('SOL-USD', 'Solana / USD',          'CRYPTO',    'GLOBAL',  'GLOBAL'),
  ('EUR/USD', 'Euro / US Dollar',      'FOREX',     'FOREX',   'EU'),
  ('GBP/JPY', 'British Pound / Yen',   'FOREX',     'FOREX',   'UK'),
  ('GOLD',    'Gold Spot',             'COMMODITY', 'COMEX',   'GLOBAL'),
  ('OIL',     'Crude Oil WTI',         'COMMODITY', 'NYMEX',   'GLOBAL')
ON CONFLICT (symbol) DO NOTHING;

-- ============================================================================
-- 4. USER WATCHLISTS
-- ============================================================================

CREATE TABLE watchlists (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name       VARCHAR(100) NOT NULL DEFAULT 'Default Watchlist',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE watchlist_items (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  watchlist_id UUID NOT NULL REFERENCES watchlists(id) ON DELETE CASCADE,
  asset_id     UUID NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  added_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(watchlist_id, asset_id)
);

-- ============================================================================
-- 5. MARKET TICKS (Time-Series Optimized)
-- ============================================================================

CREATE TABLE market_ticks (
  id         BIGSERIAL,
  asset_id   UUID NOT NULL REFERENCES assets(id),
  price      DECIMAL(20, 8) NOT NULL,
  volume     DECIMAL(20, 4) DEFAULT 0,
  high       DECIMAL(20, 8),
  low        DECIMAL(20, 8),
  open_price DECIMAL(20, 8),
  close_price DECIMAL(20, 8),
  rsi_14     DECIMAL(6, 2),
  ema_20     DECIMAL(20, 8),
  ema_50     DECIMAL(20, 8),
  sma_volume_20 DECIMAL(20, 4),
  timestamp  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (id, timestamp)
);

CREATE INDEX idx_ticks_asset_time ON market_ticks(asset_id, timestamp DESC);

-- ============================================================================
-- 6. NEWS CLUSTERS (Vector Embedding Deduplication)
-- ============================================================================

CREATE TABLE news_clusters (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  master_headline TEXT NOT NULL,
  embedding       vector(1536),
  sentiment_score DECIMAL(4, 3) NOT NULL DEFAULT 0,
  urgency         VARCHAR(20) NOT NULL DEFAULT 'LOW'
                  CHECK (urgency IN ('BREAKING', 'WATCH', 'LOW')),
  affected_assets TEXT[] DEFAULT '{}',
  country_code    VARCHAR(10) DEFAULT 'US',
  ai_summary      TEXT,
  article_count   INTEGER DEFAULT 1,
  source_headlines JSONB DEFAULT '[]',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_clusters_urgency ON news_clusters(urgency);
CREATE INDEX idx_clusters_created ON news_clusters(created_at DESC);

-- ============================================================================
-- 7. ALERT RULES (Multi-Condition Confluence Triggers)
-- ============================================================================

CREATE TABLE alert_rules (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  asset_symbol      VARCHAR(20) NOT NULL,
  name              VARCHAR(255),
  is_enabled        BOOLEAN DEFAULT TRUE,

  -- Confluence condition stack (JSONB for flexibility)
  conditions        JSONB NOT NULL DEFAULT '[]',
  confluence_operator VARCHAR(5) DEFAULT 'AND' CHECK (confluence_operator IN ('AND', 'OR')),

  -- Alert delivery preferences
  channels          TEXT[] DEFAULT ARRAY['IN_APP'],
  urgency_filter    TEXT[] DEFAULT ARRAY['BREAKING', 'WATCH'],

  -- Rate limiting & cooldown
  cooldown_minutes  INTEGER DEFAULT 60,
  last_triggered_at TIMESTAMPTZ,
  trigger_count     INTEGER DEFAULT 0,

  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_rules_user ON alert_rules(user_id);
CREATE INDEX idx_rules_symbol ON alert_rules(asset_symbol);
CREATE INDEX idx_rules_enabled ON alert_rules(is_enabled) WHERE is_enabled = TRUE;

-- ============================================================================
-- 8. TRIGGER LOGS (Alert Delivery & Performance Tracking)
-- ============================================================================

CREATE TABLE trigger_logs (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  rule_id          UUID REFERENCES alert_rules(id) ON DELETE SET NULL,
  user_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  asset_symbol     VARCHAR(20) NOT NULL,

  -- State snapshot at trigger time
  trigger_price    DECIMAL(20, 8) NOT NULL,
  trigger_volume   DECIMAL(20, 4),
  trigger_rsi      DECIMAL(6, 2),
  sentiment_score  DECIMAL(4, 3),
  news_headline    TEXT,
  confluence_score INTEGER,

  -- Alert content & delivery
  alert_title      TEXT NOT NULL,
  alert_body       TEXT,
  channels_sent    TEXT[] DEFAULT '{}',
  urgency          VARCHAR(20),

  -- Post-trigger performance tracking
  price_1h_after   DECIMAL(20, 8),
  price_24h_after  DECIMAL(20, 8),
  price_3d_after   DECIMAL(20, 8),
  return_1h        DECIMAL(8, 4),
  return_24h       DECIMAL(8, 4),
  return_3d        DECIMAL(8, 4),

  triggered_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_triggers_user ON trigger_logs(user_id, triggered_at DESC);
CREATE INDEX idx_triggers_symbol ON trigger_logs(asset_symbol, triggered_at DESC);
