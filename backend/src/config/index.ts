import dotenv from 'dotenv';
dotenv.config({ path: '../.env' });

export const config = {
  port: parseInt(process.env.PORT || '4000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',

  // Database
  database: {
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    name: process.env.DB_NAME || 'sentio_trade',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    get connectionString() {
      return process.env.DATABASE_URL ||
        `postgresql://${config.database.user}:${config.database.password}@${config.database.host}:${config.database.port}/${config.database.name}`;
    },
  },

  // Redis
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
  },

  // Market Data API Providers
  marketData: {
    provider: process.env.MARKET_DATA_PROVIDER || 'marketstack',
    polygon: {
      apiKey: process.env.POLYGON_API_KEY || '',
      wsUrl: 'wss://socket.polygon.io',
    },
    alpaca: {
      apiKey: process.env.ALPACA_API_KEY || '',
      secretKey: process.env.ALPACA_SECRET_KEY || '',
      wsUrl: 'wss://stream.data.alpaca.markets/v2',
    },
    binance: {
      apiKey: process.env.BINANCE_API_KEY || '',
      wsUrl: 'wss://stream.binance.com:9443/ws',
    },
    finnhub: {
      apiKey: process.env.FINNHUB_API_KEY || '',
      wsUrl: 'wss://ws.finnhub.io',
    },
    marketstack: {
      apiKey: process.env.MARKETSTACK_API_KEY || '',
      baseUrl: 'https://api.marketstack.com/v2',
      pollInterval: parseInt(process.env.MARKETSTACK_POLL_INTERVAL || '60', 10) * 1000,
    },
  },

  // News & NLP Providers
  news: {
    provider: process.env.NEWS_PROVIDER || 'benzinga',
    benzinga: { apiKey: process.env.BENZINGA_API_KEY || '' },
    fmp: { apiKey: process.env.FMP_API_KEY || '' },
    newsapi: { apiKey: process.env.NEWS_API_KEY || '' },
  },

  // AI / Embedding
  ai: {
    provider: process.env.EMBEDDING_PROVIDER || 'openai',
    openai: { apiKey: process.env.OPENAI_API_KEY || '' },
    clusterThreshold: parseFloat(process.env.CLUSTER_SIMILARITY_THRESHOLD || '0.85'),
  },

  // Notification Channels
  channels: {
    telegram: {
      botToken: process.env.TELEGRAM_BOT_TOKEN || '',
    },
    whatsapp: {
      accountSid: process.env.TWILIO_ACCOUNT_SID || '',
      authToken: process.env.TWILIO_AUTH_TOKEN || '',
      fromNumber: process.env.TWILIO_WHATSAPP_NUMBER || '',
    },
    email: {
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587', 10),
      user: process.env.SMTP_USER || '',
      password: process.env.SMTP_PASSWORD || '',
      from: process.env.SMTP_FROM || 'alerts@sentiotrade.io',
    },
    discord: {
      botToken: process.env.DISCORD_BOT_TOKEN || '',
    },
  },

  // JWT Auth
  auth: {
    jwtSecret: process.env.JWT_SECRET || 'sentio-trade-dev-secret-change-me',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
} as const;
