# AlphaPulse — Cross-Asset Trader Intelligence & Confluence Engine (SaaS)

> **"Never miss your setup again."**
> A cross-asset market intelligence alert engine that tells traders when Price, Volume, News Sentiment, and Technicals align.

---

## ⚡ Overview & Core Features

AlphaPulse is a SaaS platform designed for traders who want to catch fast market moves without spending all day watching charts or wading through noisy headlines.

### Key Capabilities Included in Phase 1 Prototype:
1. **Real-Time Cross-Asset Watchlist & Radar**: Live simulated feeds for Stocks, Crypto, Forex, and Commodities with dynamic volume spikes, RSI, support/resistance, and sentiment indicators.
2. **NLP News Story Clustering Engine**: Automatically groups duplicate media stories into master event clusters to prevent notification fatigue.
3. **Multi-Condition Confluence Rule Builder**: Set rules that require multiple signals to align (e.g. `Price in Support Zone` + `Volume > 2.5x` + `RSI Oversold` + `News Sentiment > 70%`).
4. **Personalized Multi-Channel Alert Delivery**: High-signal alert previews tailored for **Telegram Bot**, **WhatsApp Direct**, **Gmail / Email HTML**, **Discord**, and **In-App Push DMs**.
5. **Historical Precedent & Setup Impact Backtester**: Win-rate analysis, average 3-day returns, and risk metrics based on past occurrences of similar setups over 24 months.
6. **Modular API Integration Placeholders**: Pre-configured environment placeholders (`.env.example`) for Polygon.io, Benzinga, OpenAI PGVector, Telegram, Twilio WhatsApp, Gmail SMTP, and Resend.

---

## 🚀 How to Run the Phase 1 Web Prototype

### Option 1: Open Directly in Browser
You can open `index.html` directly in any web browser:
```file:///C:/Users/wasay/.gemini/antigravity-ide/scratch/trader-intelligence-app/index.html```

### Option 2: Run via Local Dev Server
```bash
# Navigate to the app directory
cd C:\Users\wasay\.gemini\antigravity-ide\scratch\trader-intelligence-app

# Start any standard HTTP server (e.g., npx serve or python http.server)
npx serve .
```

---

## 🧪 Interactive Testing Guide

1. **Watch Ticks Update**: Notice the simulated WebSocket ticks updating prices and volume indicators live.
2. **Simulate a Breaking Confluence Event**: Click the green **⚡ Simulate Breaking Event** button in the top right header.
   - Watch `NVDA` jump with an unusual volume spike (4.2x) and oversold RSI bounce.
   - View the new master story cluster generated in the **NLP Story Clustering** tab.
   - Inspect the rich, contextual alert delivered in the **Alert Feed** tab across Telegram, WhatsApp, and Gmail previews.
3. **Create Custom Rules**: Click **+ Create New Rule** to set custom asset price zones, volume thresholds, and channel preferences.
