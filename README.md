# Sentio Trade — Cross-Asset Intelligence & Confluence Engine

> **"Never miss your setup again."**

A production-grade SaaS platform that combines real-time news sentiment, market-moving event alerts, and conditional trade triggers into one signal convergence engine. Alerts traders when Price, Volume, News Sentiment, and Technicals align across Stocks, Crypto, Forex, and Commodities.

---

## Architecture

```
Sentio-Trade/
├── frontend/               # Next.js 15 + TypeScript (React)
│   └── src/
│       ├── app/             # App Router pages & layout
│       ├── components/      # Modular UI components
│       │   ├── layout/      # Header, TickerTape
│       │   ├── watchlist/   # WatchlistTable
│       │   ├── clustering/  # ClusterFeed
│       │   ├── rules/       # RuleList, RuleBuilderModal
│       │   ├── alerts/      # AlertFeed (multi-channel previews)
│       │   └── backtest/    # BacktestPanel
│       └── lib/             # API client, types, WebSocket hook
│
├── backend/                 # Node.js + Express + TypeScript
│   └── src/
│       ├── config/          # Environment config, PostgreSQL pool
│       ├── routes/          # REST API endpoints
│       ├── services/        # Core engine services
│       │   ├── marketData.ts         # WebSocket tick ingestion
│       │   ├── clusteringEngine.ts   # NLP story deduplication
│       │   ├── confluenceEvaluator.ts # Multi-condition rule engine
│       │   ├── notificationRouter.ts  # Channel dispatcher
│       │   └── channels/             # Telegram, WhatsApp, Email, Discord
│       ├── types/           # Shared TypeScript interfaces
│       └── utils/           # RSI, EMA, SMA calculators
│
├── database/
│   └── schema.sql           # PostgreSQL + pgvector schema
│
├── docker-compose.yml       # PostgreSQL + Redis dev environment
└── .env.example             # API key & credential placeholders
```

## Data Pipeline

```
Market WebSockets (Polygon/Binance)  ──┐
                                       ├── Redis Pub/Sub ──> Confluence Evaluator ──> Notification Router
News APIs (Benzinga/FMP/RSS)  ────────┘    │                       │                     │
       │                                   │                       │                ┌────┴────┐
       └── Embedding → Vector Clustering   │                       │           Telegram  WhatsApp
                                      WebSocket to Frontend   Alert Logs        Email  Discord
```

## Quick Start

### 1. Start Infrastructure

```bash
docker compose up -d     # PostgreSQL + Redis
```

### 2. Start Backend

```bash
cd backend
cp ../.env.example ../.env   # Edit with your API keys
npm install
npm run dev                   # Express API on http://localhost:4000
```

### 3. Start Frontend

```bash
cd frontend
npm install
npm run dev                   # Next.js on http://localhost:3000
```

### 4. Open Dashboard

Navigate to [http://localhost:3000](http://localhost:3000)

- The backend runs with a **simulated tick engine** if no market API keys are set.
- Click **"⚡ Simulate Event"** to trigger a live breaking confluence event.

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/health` | Health check |
| GET | `/api/assets` | List all supported assets |
| GET | `/api/assets/:symbol` | Get asset details |
| GET | `/api/rules` | List user's alert rules |
| POST | `/api/rules` | Create confluence rule |
| PATCH | `/api/rules/:id` | Toggle rule on/off |
| DELETE | `/api/rules/:id` | Delete rule |
| GET | `/api/clusters` | List news clusters |
| GET | `/api/clusters/live` | In-memory active clusters |
| GET | `/api/alerts` | Alert trigger history |
| GET | `/api/alerts/stats` | Backtest win rate stats |
| WS | `/ws` | Real-time tick & alert stream |

## Environment Variables

See [.env.example](.env.example) for all configurable API keys and credentials:

- **Market Data**: Polygon.io, Alpaca, Binance
- **News/NLP**: Benzinga, FMP, NewsAPI, OpenAI
- **Channels**: Telegram Bot, Twilio WhatsApp, Gmail SMTP, Discord Webhooks

## License

MIT
