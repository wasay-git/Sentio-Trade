-- ============================================================================
-- SENTIO TRADE — FULL DATABASE SCHEMA (PostgreSQL + pgvector)
-- ============================================================================

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "vector";

-- ============================================================================
-- 1. USERS & AUTH
-- ============================================================================

CREATE TABLE users (
  id                     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email                  VARCHAR(255) UNIQUE NOT NULL,
  password_hash          VARCHAR(255) NOT NULL,
  full_name              VARCHAR(255),
  tier                   VARCHAR(20) NOT NULL DEFAULT 'OBSERVER'
                         CHECK (tier IN ('OBSERVER', 'STRATEGIST', 'MARKET_MAKER')),
  stripe_customer_id     VARCHAR(255),
  stripe_subscription_id VARCHAR(255),
  subscription_status    VARCHAR(50) DEFAULT 'inactive',
  cancel_at_period_end   BOOLEAN DEFAULT FALSE,
  is_active              BOOLEAN NOT NULL DEFAULT TRUE,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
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

  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  UNIQUE(user_id)
);

-- ============================================================================
-- 3. ASSETS (SPOT CRYPTOCURRENCIES ONLY)
-- ============================================================================

CREATE TABLE assets (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  symbol      VARCHAR(20) UNIQUE NOT NULL,
  name        VARCHAR(255) NOT NULL,
  asset_class VARCHAR(20) NOT NULL DEFAULT 'CRYPTO',
  is_active   BOOLEAN DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_assets_symbol ON assets(symbol);
CREATE INDEX idx_assets_class ON assets(asset_class);

-- Seed initial assets
INSERT INTO assets (symbol, name, asset_class) VALUES
  ('BTCUSDT', 'Bitcoin / Tether Spot Crypto', 'CRYPTO'),
  ('ETHUSDT', 'Ethereum / Tether Spot Crypto', 'CRYPTO'),
  ('SOLUSDT', 'Solana / Tether Spot Crypto', 'CRYPTO'),
  ('BNBUSDT', 'BNB / Tether Spot Crypto', 'CRYPTO'),
  ('ADAUSDT', 'Cardano / Tether Spot Crypto', 'CRYPTO')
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

-- ============================================================================
-- 9. TRADER PROFILES & COPILOT MEMORY
-- ============================================================================

CREATE TABLE IF NOT EXISTS trader_profiles (
  id                     UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id                UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  onboarding_completed   BOOLEAN NOT NULL DEFAULT FALSE,
  trading_style          VARCHAR(100),
  preferred_timeframes   TEXT[] DEFAULT '{}',
  risk_tolerance         VARCHAR(100),
  psychological_pitfalls TEXT[] DEFAULT '{}',
  checklist_priorities   TEXT[] DEFAULT '{}',
  dna_summary            TEXT,
  created_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id)
);

CREATE INDEX IF NOT EXISTS idx_trader_profiles_user ON trader_profiles(user_id);

CREATE TABLE IF NOT EXISTS copilot_messages (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role       VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content    TEXT NOT NULL,
  metadata   JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_copilot_messages_user ON copilot_messages(user_id, created_at ASC);

-- ============================================================================
-- 10. TRADING JOURNAL & PERFORMANCE TRACKING
-- ============================================================================

CREATE TABLE IF NOT EXISTS trading_journal_entries (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  symbol           VARCHAR(20) NOT NULL,
  direction        VARCHAR(10) NOT NULL CHECK (direction IN ('LONG', 'SHORT')),
  entry_price      DECIMAL(20, 8) NOT NULL,
  exit_price       DECIMAL(20, 8),
  stop_loss        DECIMAL(20, 8),
  take_profit      DECIMAL(20, 8),
  position_size    DECIMAL(20, 4),
  pnl              DECIMAL(20, 4),
  pnl_percentage   DECIMAL(8, 4),
  r_multiple       DECIMAL(6, 2),
  outcome          VARCHAR(20) DEFAULT 'WIN' CHECK (outcome IN ('WIN', 'LOSS', 'BREAKEVEN', 'OPEN')),
  setup_confluence TEXT[] DEFAULT '{}',
  emotional_state  VARCHAR(50),
  rating           INTEGER DEFAULT 8 CHECK (rating >= 1 AND rating <= 10),
  notes            TEXT,
  lessons_learned  TEXT,
  entered_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  exited_at        TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_journal_user_entered ON trading_journal_entries(user_id, entered_at DESC);
CREATE INDEX IF NOT EXISTS idx_journal_user_symbol ON trading_journal_entries(user_id, symbol);

-- ============================================================================
-- 11. TRADER'S DIARY & JOURNAL NOTES
-- ============================================================================

CREATE TABLE IF NOT EXISTS trading_journal_notes (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id          UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title            VARCHAR(255) NOT NULL,
  category         VARCHAR(50) NOT NULL DEFAULT 'DAILY_PREP',
  mood             VARCHAR(50) DEFAULT 'FOCUSED',
  session          VARCHAR(50) DEFAULT 'NEW_YORK',
  tags             TEXT[] DEFAULT '{}',
  content          TEXT NOT NULL,
  checklist        JSONB DEFAULT '[]',
  chart_url        TEXT,
  key_lesson       TEXT,
  rating           INTEGER DEFAULT 8 CHECK (rating >= 1 AND rating <= 10),
  is_pinned        BOOLEAN DEFAULT FALSE,
  entry_date       DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_journal_notes_user_date ON trading_journal_notes(user_id, entry_date DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_journal_notes_category ON trading_journal_notes(user_id, category);

-- ============================================================================
-- 12. TRADING KNOWLEDGE BASE (pgvector embeddings for Expert RAG)
-- ============================================================================

CREATE TABLE IF NOT EXISTS trading_knowledge_chunks (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category    VARCHAR(50) NOT NULL,
  title       VARCHAR(255) NOT NULL,
  content     TEXT NOT NULL,
  embedding   vector(1536),
  metadata    JSONB DEFAULT '{}',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_knowledge_category ON trading_knowledge_chunks(category);
CREATE INDEX IF NOT EXISTS idx_knowledge_embedding ON trading_knowledge_chunks USING hnsw (embedding vector_cosine_ops);

-- ============================================================================
-- 13. ACTIVATION & RETENTION TELEMETRY
-- ============================================================================

CREATE TABLE IF NOT EXISTS analytics_events (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID REFERENCES users(id) ON DELETE SET NULL,
  event_name  VARCHAR(100) NOT NULL,
  properties  JSONB DEFAULT '{}',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analytics_events_name ON analytics_events(event_name);
CREATE INDEX IF NOT EXISTS idx_analytics_events_user ON analytics_events(user_id);
CREATE INDEX IF NOT EXISTS idx_analytics_events_created ON analytics_events(created_at DESC);

