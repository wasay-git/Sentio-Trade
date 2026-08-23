# Sentio Trade — Cryptocurrency Confluence Alert Engine

> **"Never miss your setup again."**

Sentio Trade is a production-grade SaaS alert engine designed specifically for cryptocurrency traders who want to monitor their trading setups 24/7 without being glued to screens. Users define logical multi-indicator conditions (AND/OR confluences) across watchlists, and the engine automatically triggers alerts dispatched directly to Telegram, Twilio WhatsApp, Discord webhooks, and SMTP Email.

---

## Technical Stack

*   **Frontend:** React 19 + Next.js 16 (App Router) + TypeScript + TailwindCSS 4 + Lightweight Charts
*   **Backend:** Node.js + Express + TypeScript + WebSockets (`ws`)
*   **Databases:** PostgreSQL (user settings, rules, watchlist tracking) + Redis (Pub/Sub Event Bus & BullMQ queues)
*   **Notifications:** Telegram Bot API, Twilio API (WhatsApp), SMTP Mailer, and Discord Webhooks

---

## Project Structure

```
Sentio-Trade/
├── frontend/               # Next.js 16 + TypeScript (React)
│   └── src/
│       ├── app/             # App Router pages (dashboard, landing, layout)
│       ├── components/      # Modular UI components (watchlist, rules, alerts, settings)
│       └── lib/             # API client, Types, WebSocket hooks
│
├── backend/                 # Node.js + Express + TypeScript
│   └── src/
│       ├── config/          # Environment configuration & PostgreSQL pool
│       ├── middleware/      # JWT auth, billing tier limit validations
│       ├── routes/          # REST API endpoints (auth, rules, watchlists, billing)
│       ├── services/        # Core alert services
│       │   ├── marketData.ts          # Live WebSocket tick ingestion (Binance)
│       │   ├── confluenceEvaluator.ts # Logical multi-condition rule evaluator
│       │   ├── notificationRouter.ts  # Channel dispatch routers
│       │   └── channels/              # Integration channels (Telegram, WhatsApp, Email, Discord)
│       ├── types/           # Shared interface definitions
│       └── utils/           # Technical indicator math utilities (RSI, EMA, SMA, crossovers)
│
├── database/
│   └── schema.sql           # PostgreSQL database schema & tables
│
├── docker-compose.yml       # PostgreSQL + Redis environment setup
└── .env.example             # Config template & credentials
```

---

## Data Pipeline

```
Binance WebSockets  ──────────┐
                              ├──> Redis Pub/Sub ──> Confluence Evaluator ──> Notification Queue (BullMQ)
Real-time Ticks  ─────────────┘                         │                                │
                                                        v                                v
                                                 WebSocket Stream                Telegram / WhatsApp
                                                 (To Dashboard)                  Email / Discord
```

---

## Quick Start

### 1. Start Infrastructure

Use Docker to start the Postgres and Redis dependencies:
```bash
docker compose up -d
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your custom credentials:
```bash
cp .env.example .env
```

### 3. Start Backend Services
```bash
cd backend
npm install
npm run dev      # Server starts on http://localhost:4000
```
*Note: If no custom Binance/market API keys are set, the backend operates in a **simulated tick mode** automatically.*

### 4. Start Dashboard Terminal
```bash
cd frontend
npm install
npm run dev      # Next.js dashboard starts on http://localhost:3000
```

### 5. Access Application
Open [http://localhost:3000](http://localhost:3000) in your browser. Register an account and build your first confluence rules.

---

## Core API Endpoints

| Method | Endpoint | Description | Auth Required |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Register new user profile | No |
| POST | `/api/auth/login` | Login and retrieve JWT token | No |
| GET | `/api/auth/me` | Fetch user info & preferences | Yes |
| GET | `/api/rules` | List user's active confluence rules | Yes |
| POST | `/api/rules` | Create a new confluence rule | Yes |
| PATCH | `/api/rules/:id` | Toggle rule enabled state | Yes |
| DELETE | `/api/rules/:id` | Delete confluence rule | Yes |
| GET | `/api/watchlists` | Get user watchlists and items | Yes |
| PUT | `/api/watchlists` | Sync user's default watchlist | Yes |
| GET | `/api/alerts` | List triggered alert log history | Yes |
| PUT | `/api/alerts/:id/feedback`| Update user feedback for alert log | Yes |
| WS | `/ws` | Real-time tick & trigger stream | No |
