# Sentio Trade — Cryptocurrency Confluence Alert Engine

> **"Never miss your setup again."**

Sentio Trade is a production-grade SaaS alert engine designed specifically for cryptocurrency traders who want to monitor their trading setups 24/7 without being glued to screens. Users define logical multi-indicator conditions (AND/OR confluences) across watchlists, and the engine automatically triggers alerts dispatched directly to Twilio WhatsApp and SMTP Email, alongside an integrated Trading Journal and performance tracker.

---

## Technical Stack

*   **Frontend:** React 19 + Next.js 16 (App Router) + TypeScript + TailwindCSS 4 + Lightweight Charts
*   **Backend:** Node.js + Express + TypeScript + WebSockets (`ws`)
*   **Databases:** PostgreSQL (user settings, rules, watchlists, trade journal) + Redis (Pub/Sub Event Bus & BullMQ queues)
*   **Notifications:** Twilio API (WhatsApp) and SMTP Mailer (Email)

---

## Project Structure

```
Sentio-Trade/
├── frontend/               # Next.js 16 + TypeScript (React)
│   └── src/
│       ├── app/             # App Router pages (dashboard, landing, layout)
│       ├── components/      # Modular UI components (watchlist, rules, alerts, journal, settings)
│       └── lib/             # API client, Types, WebSocket hooks
│
├── backend/                 # Node.js + Express + TypeScript
│   └── src/
│       ├── config/          # Environment configuration & PostgreSQL pool
│       ├── middleware/      # JWT auth, billing tier limit validations
│       ├── routes/          # REST API endpoints (auth, rules, watchlists, journal, billing)
│       ├── services/        # Core alert & analysis services
│       │   ├── marketData.ts          # Live WebSocket tick ingestion (Binance)
│       │   ├── confluenceEvaluator.ts # Logical multi-condition rule evaluator
│       │   ├── notificationRouter.ts  # Channel dispatch router (WhatsApp, Email)
│       │   └── channels/              # Integration channels (WhatsApp, Email)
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
                                                 WebSocket Stream                WhatsApp / Email
                                                 (To Dashboard)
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
| GET | `/api/journal/entries` | Fetch trading journal entries & filters | Yes |
| POST | `/api/journal/entries` | Log new executed trade with emotions/tags | Yes |
| GET | `/api/journal/analytics` | Win rate, profit factor, & net P&L metrics | Yes |
| GET | `/api/journal/notes` | Trader's Diary pre-market notes & reviews | Yes |
| WS | `/ws` | Real-time tick & trigger stream | No |
