// ============================================================================
// SENTIO TRADE — MAIN DASHBOARD PAGE
// ============================================================================

"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { Header } from "@/components/layout/Header";
import { TickerTape } from "@/components/layout/TickerTape";
import { WatchlistTable } from "@/components/watchlist/WatchlistTable";
import { WatchlistSelectorModal } from "@/components/watchlist/WatchlistSelectorModal";
import { RuleList } from "@/components/rules/RuleList";
import { RuleBuilderModal } from "@/components/rules/RuleBuilderModal";
import { AlertFeed } from "@/components/alerts/AlertFeed";
import { SettingsPanel } from "@/components/settings/SettingsPanel";
import { SubscriptionPanel } from "@/components/subscription/SubscriptionPanel";
import { SubscriptionPromptModal } from "@/components/subscription/SubscriptionPromptModal";
import { TradeBroComingSoon } from "@/components/copilot/TradeBroComingSoon";
import { JournalDiary } from "@/components/journal/JournalDiary";
import { UserProfileModal } from "@/components/profile/UserProfileModal";
import { OnboardingChecklist } from "@/components/dashboard/OnboardingChecklist";
import { RuleDocumentationModal } from "@/components/rules/RuleDocumentationModal";
import { ProductWalkthroughModal } from "@/components/dashboard/ProductWalkthroughModal";
import { SupportModal } from "@/components/layout/SupportModal";
import { ReviewModal } from "@/components/review/ReviewModal";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { useWebSocket } from "@/lib/useWebSocket";
import { api } from "@/lib/api";
import { getCoinFullName } from "@/lib/formatters";
import type {
  LiveAssetState,
  AlertRule,
  AlertPayload,
  ChannelType,
  Urgency,
  RuleCondition,
} from "@/lib/types";

// ── Tab definitions ──────────────────────────────────────────────────────────

const TABS = [
  { id: "radar", label: "Market Radar" },
  { id: "copilot", label: "Your Trade Bro" },
  { id: "journal", label: "Trade Journal" },
  { id: "rules", label: "Rule Manager" },
  { id: "alerts", label: "Alert Inbox" },
  { id: "settings", label: "Settings" },
  { id: "subscription", label: "Subscription" },
] as const;

type TabId = (typeof TABS)[number]["id"];

// ── Default demo data ────────────────────────────────────────────────────────

const DEFAULT_ASSETS: LiveAssetState[] = [
  { id: "1", symbol: "BTCUSDT", name: "Bitcoin / Tether", assetClass: "CRYPTO" as any, country: "GLOBAL", price: 63815.70, change: 1.85, volume: "1.0x", rsi: 48.0, sentiment: 0.50, zone: "$62,000 - $64,000 Support" },
  { id: "2", symbol: "ETHUSDT", name: "Ethereum / Tether", assetClass: "CRYPTO" as any, country: "GLOBAL", price: 1867.76, change: 0.45, volume: "1.0x", rsi: 52.0, sentiment: 0.50, zone: "$1,800 - $1,900 Support" },
  { id: "3", symbol: "SOLUSDT", name: "Solana / Tether", assetClass: "CRYPTO" as any, country: "GLOBAL", price: 73.96, change: -0.42, volume: "1.0x", rsi: 44.5, sentiment: 0.50, zone: "$70 Support" },
  { id: "4", symbol: "POLUSDT", name: "Polygon / Tether", assetClass: "CRYPTO" as any, country: "GLOBAL", price: 0.38, change: 0.67, volume: "1.0x", rsi: 55.0, sentiment: 0.50, zone: "$0.35 Support" },
];

const DEFAULT_RULES: AlertRule[] = [
  {
    id: "r1",
    assetSymbol: "BTCUSDT",
    name: "BTCUSDT Confluence Stack",
    isEnabled: true,
    conditions: [
      { type: "PRICE_ZONE", params: { min: 62000, max: 64000 } },
      { type: "VOLUME_SPIKE", params: { multiplier: 2.5 } },
      { type: "RSI_THRESHOLD", params: { value: 35, operator: "<=" } },
    ],
    confluenceOperator: "AND",
    channels: ["WHATSAPP", "EMAIL", "IN_APP"],
    cooldownMinutes: 60,
  },
];

const DEFAULT_ALERTS: AlertPayload[] = [
  {
    symbol: "BTCUSDT",
    title: "BTCUSDT — Confluence Signal Triggered",
    urgency: "WATCH",
    priceState: "$63,815.70",
    volumeState: "2.8x 20-period Average",
    technicalState: "RSI(14) 31.2",
    newsContext: null,
    whyItMatters: "Rule Hit: BTCUSDT Confluence Stack (Price inside zone, Volume Spike)",
    historicalPrecedent: null,
    watchNext: "Resistance target: $66,000. Cooldown active.",
  },
];

// ── Main Dashboard Component ─────────────────────────────────────────────────

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<TabId>("radar");
  const [assets, setAssets] = useState<LiveAssetState[]>(DEFAULT_ASSETS);
  const [rules, setRules] = useState<AlertRule[]>([]);
  const [alerts, setAlerts] = useState<AlertPayload[]>([]);
  const [isRuleModalOpen, setIsRuleModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<AlertRule | null>(null);
  const [ruleDefaultSymbol, setRuleDefaultSymbol] = useState<string | undefined>();
  const [user, setUser] = useState<any>(null);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [watchlistSymbols, setWatchlistSymbols] = useState<string[]>([]);
  const [isWatchlistModalOpen, setIsWatchlistModalOpen] = useState(false);
  const [preferences, setPreferences] = useState<any>(null);
  const [isSubscriptionPromptOpen, setIsSubscriptionPromptOpen] = useState(false);
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isSupportOpen, setIsSupportOpen] = useState(false);
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(false);

  const loadUserData = useCallback(async () => {
    setIsLoadingData(true);
    try {
      const storedUser = localStorage.getItem("sentio_user");
      if (storedUser) {
        const u = JSON.parse(storedUser);
        setUser(u);

        // Fetch fresh profile in the background to keep user tier in sync
        api.getMe().then((profile) => {
          if (profile && profile.user) {
            const freshUser = {
              id: profile.user.id,
              email: profile.user.email,
              fullName: profile.user.fullName,
              tier: profile.user.tier,
              stripeCustomerId: profile.user.stripeCustomerId,
              stripeSubscriptionId: profile.user.stripeSubscriptionId,
              subscriptionStatus: profile.user.subscriptionStatus,
              cancelAtPeriodEnd: profile.user.cancelAtPeriodEnd
            };
            setUser(freshUser);
            localStorage.setItem("sentio_user", JSON.stringify(freshUser));
          }
        }).catch((err) => {
          console.warn("[Auth] Failed to sync current user profile:", err);
        });

        // Reset symbols to avoid leakage from previous guest session
        setWatchlistSymbols([]);

        // Fetch user's custom watchlist from database
        const dbWatchlists = await api.getWatchlist(u.id);
        if (dbWatchlists && dbWatchlists.length > 0 && dbWatchlists[0].items?.length > 0) {
          const symbols = dbWatchlists[0].items.map((i: any) => i.symbol);
          setWatchlistSymbols(symbols);
          
          setAssets((prev) => {
            const currentSymbols = prev.map((a) => a.symbol);
            const missing = symbols.filter((sym: string) => !currentSymbols.includes(sym));
            if (missing.length === 0) return prev;
            
            const newPlaceholders = missing.map((sym: string, index: number) => ({
              id: `w-${Date.now()}-${index}`,
              symbol: sym,
              name: getCoinFullName(sym),
              assetClass: "CRYPTO" as any,
              country: "GLOBAL",
              price: 0,
              change: 0,
              volume: "1.0x",
              rsi: 50.0,
              sentiment: 0.50,
              zone: "Analyzing Support/Resistance...",
            }));
            return [...prev, ...newPlaceholders];
          });
        } else {
          // Trigger first-time watchlist onboarding selector
          setIsWatchlistModalOpen(true);
        }

        // Fetch custom rules from backend database
        const dbRules = await api.getRules(u.id);
        if (dbRules) {
          const formattedRules: AlertRule[] = dbRules.map((r: any) => ({
            id: r.id,
            assetSymbol: r.asset_symbol,
            name: r.name,
            isEnabled: r.is_enabled,
            conditions: r.conditions,
            confluenceOperator: r.confluence_operator,
            channels: r.channels,
            cooldownMinutes: r.cooldown_minutes,
          }));
          setRules(formattedRules);
        }

        // Fetch triggered alert history from backend database
        const dbAlerts = await api.getAlerts(u.id);
        if (dbAlerts && dbAlerts.length > 0) {
          const formattedAlerts: AlertPayload[] = dbAlerts.map((a: any) => ({
            id: a.id,
            symbol: a.asset_symbol,
            title: a.alert_title.replace(/\s*\(Score:\s*\d+\/\d+\)/gi, ""),
            urgency: a.urgency,
            priceState: `$${parseFloat(a.trigger_price).toFixed(2)}`,
            volumeState: a.trigger_volume ? `${parseFloat(a.trigger_volume).toFixed(1)}x` : "N/A",
            technicalState: a.trigger_rsi ? `RSI(14) ${parseFloat(a.trigger_rsi).toFixed(1)}` : "N/A",
            newsContext: a.news_headline || null,
            whyItMatters: a.alert_body || "Triggered confluence setup.",
            historicalPrecedent: null,
            watchNext: "Monitor setup.",
            userFeedback: a.user_feedback || null,
          }));
          setAlerts(formattedAlerts);
        }

        // Fetch notification preferences from database
        try {
          const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";
          const res = await fetch(`${API_BASE}/preferences`, {
            headers: {
              "Authorization": `Bearer ${localStorage.getItem("sentio_token")}`,
            }
          });
          if (res.ok) {
            const body = await res.json();
            if (body.data) {
              const data = body.data;
              const mapped = {
                telegramEnabled: data.telegram_enabled ?? data.telegramEnabled ?? false,
                telegramChatId: data.telegram_chat_id ?? data.telegramChatId ?? "",
                whatsappEnabled: data.whatsapp_enabled ?? data.whatsappEnabled ?? false,
                whatsappNumber: data.whatsapp_number ?? data.whatsappNumber ?? "",
                emailEnabled: data.email_enabled ?? data.emailEnabled ?? true,
                emailAddress: data.email_address ?? data.emailAddress ?? "",
                discordEnabled: data.discord_enabled ?? data.discordEnabled ?? false,
                discordWebhook: data.discord_webhook_url ?? data.discordWebhookUrl ?? "",
              };
              setPreferences(mapped);
            }
          }
        } catch (prefsErr) {
          console.error("[Preferences] Load failed:", prefsErr);
        }
      } else {
        setUser(null);
        setRules([]);
        setAlerts([]);
        setPreferences(null);
        window.location.href = "/login";
        return;
      }
    } catch (err) {
      console.error("[Auth] Failed to sync data:", err);
    } finally {
      setIsLoadingData(false);
    }
  }, []);

  useEffect(() => {
    // Clear legacy non-crypto assets from browser local storage watchlist
    if (typeof window !== "undefined") {
      const local = localStorage.getItem("sentio_watchlist");
      if (local) {
        try {
          const symbols = JSON.parse(local);
          const hasNonCrypto = symbols.some((sym: string) =>
            ["TSLA", "AAPL", "NVDA", "GOLD", "USOIL"].includes(sym.toUpperCase())
          );
          if (hasNonCrypto) {
            console.log("[Storage] Purged non-crypto stocks from local watchlist.");
            const cleaned = ["BTCUSDT", "ETHUSDT", "SOLUSDT", "POLUSDT"];
            localStorage.setItem("sentio_watchlist", JSON.stringify(cleaned));
            setWatchlistSymbols(cleaned);
          }
        } catch (e) {
          console.error("[Storage] Watchlist parse failed:", e);
        }
      }
    }
  }, []);

  useEffect(() => {
    loadUserData();
  }, [loadUserData]);

  // Track previous prices for change % calculation
  const basePrices = useRef<Map<string, number>>(
    new Map(DEFAULT_ASSETS.map((a) => [a.symbol, a.price]))
  );
  // Track volume surge per asset
  const volumeSurge = useRef<Map<string, number>>(new Map());

  // WebSocket connection to backend — processes ticks and clusters in real-time
  const handleWsMessage = useCallback((event: any) => {
    if (event.event === "tick") {
      const tick = event.data;
      const symbol: string = tick.assetId;
      const base = basePrices.current.get(symbol);
      const changeVal = tick.change24h !== undefined
        ? parseFloat(Number(tick.change24h).toFixed(2))
        : (base ? parseFloat((((tick.price - base) / base) * 100).toFixed(2)) : 0);

      // Track volume surge
      const surge = tick.smaVolume20 && tick.smaVolume20 > 0
        ? tick.volume / tick.smaVolume20
        : volumeSurge.current.get(symbol) || 1;
      volumeSurge.current.set(symbol, surge);

      setAssets((prev) => {
        const index = prev.findIndex((a) => a.symbol === symbol);
        if (index === -1) {
          return [
            ...prev,
            {
              id: `live-${symbol}`,
              symbol,
              name: `${symbol} Spot`,
              assetClass: "CRYPTO" as any,
              country: "GLOBAL",
              price: tick.price,
              change: changeVal,
              volume: `${surge.toFixed(1)}x`,
              rsi: tick.rsi14 ?? 50.0,
              sentiment: 0.5,
              zone: "Active Live Feed",
              buyerSellerControl: tick.buyerSellerControl,
              timeframes: tick.timeframes,
            },
          ];
        }
        return prev.map((a, i) => {
          if (i !== index) return a;
          const newRsi = tick.rsi14 ?? a.rsi;
          return {
            ...a,
            price: tick.price,
            change: changeVal,
            volume: `${surge.toFixed(1)}x`,
            rsi: newRsi,
            buyerSellerControl: tick.buyerSellerControl,
            timeframes: tick.timeframes,
          };
        });
      });
    } else if (event.event === "alert:triggered") {
      const p = event.data?.payload;
      if (p) {
        if (!p.matchedConditions && event.data?.evaluation?.matchedConditions) {
          p.matchedConditions = event.data.evaluation.matchedConditions;
        }
        setAlerts((prev) => [p, ...prev]);
      }
    }
  }, []);

  const { isConnected } = useWebSocket(user?.id || null, handleWsMessage);



  function handleCreateRuleFromWatchlist(symbol: string) {
    setEditingRule(null);
    setRuleDefaultSymbol(symbol);
    setIsRuleModalOpen(true);
  }

  function handleEditRule(rule: AlertRule) {
    setEditingRule(rule);
    setRuleDefaultSymbol(rule.assetSymbol);
    setIsRuleModalOpen(true);
  }

  async function handleSaveRule(ruleData: {
    assetSymbol: string;
    name: string;
    conditions: RuleCondition[];
    channels: ChannelType[];
    cooldownMinutes: number;
    confluenceOperator: "AND" | "OR";
  }) {
    // If editing an existing rule, update and re-save
    if (editingRule) {
      if (user && !editingRule.id.startsWith("r-")) {
        try {
          const updated = await api.updateRule(editingRule.id, ruleData);
          setRules((prev) =>
            prev.map((r) =>
              r.id === editingRule.id
                ? {
                    ...r,
                    ...ruleData,
                    name: updated?.name || ruleData.name,
                    conditions: updated?.conditions || ruleData.conditions,
                    cooldownMinutes: updated?.cooldown_minutes || ruleData.cooldownMinutes,
                    confluenceOperator: updated?.confluence_operator || ruleData.confluenceOperator,
                    channels: updated?.channels || ruleData.channels,
                  }
                : r
            )
          );
        } catch (err: any) {
          console.error("[Rules] Update failed:", err);
          alert(`Failed to update rule: ${err.message || ""}`);
        }
      } else {
        setRules((prev) =>
          prev.map((r) => (r.id === editingRule.id ? { ...r, ...ruleData } : r))
        );
      }
      setEditingRule(null);
      setIsRuleModalOpen(false);
      return;
    }

    if (user) {
      try {
        const payload = {
          ...ruleData,
          userId: user.id,
        };
        const dbRule = await api.createRule(payload);
        const formatted: AlertRule = {
          id: dbRule.id,
          assetSymbol: dbRule.asset_symbol,
          name: dbRule.name,
          isEnabled: dbRule.is_enabled,
          conditions: dbRule.conditions,
          confluenceOperator: dbRule.confluence_operator,
          channels: dbRule.channels,
          cooldownMinutes: dbRule.cooldown_minutes,
        };
        setRules((prev) => [formatted, ...prev]);
      } catch (err: any) {
        console.warn("[Rules] Save blocked by subscription limits:", err.message);
        const errMessage = err.message || "";
        if (errMessage.includes("Observer") || errMessage.includes("locked") || errMessage.includes("limit")) {
          setIsSubscriptionPromptOpen(true);
        } else {
          alert(`Failed to save rule: ${errMessage}`);
        }
      }
    } else {
      const newRule: AlertRule = {
        id: `r-${Date.now()}`,
        ...ruleData,
        isEnabled: true,
      };
      setRules((prev) => [newRule, ...prev]);
    }
    setEditingRule(null);
    setIsRuleModalOpen(false);
  }

  async function handleToggleRule(ruleId: string, enabled: boolean) {
    setRules((prev) => prev.map((r) => (r.id === ruleId ? { ...r, isEnabled: enabled } : r)));
    if (user && !ruleId.startsWith("r-")) {
      try {
        await api.toggleRule(ruleId, enabled);
      } catch (err) {
        console.error("[Rules] Toggle failed:", err);
      }
    }
  }

  async function handleDeleteRule(ruleId: string) {
    setRules((prev) => prev.filter((r) => r.id !== ruleId));
    if (user && !ruleId.startsWith("r-")) {
      try {
        await api.deleteRule(ruleId);
      } catch (err) {
        console.error("[Rules] Delete failed:", err);
      }
    }
  }

  async function handleSavePreferences(prefs: any) {
    console.log("[Settings] Preferences saved:", prefs);
    setPreferences(prefs);
    if (user) {
      try {
        await api.updatePreferences({
          ...prefs,
          userId: user.id,
        });
      } catch (err) {
        console.error("[Settings] Sync failed:", err);
      }
    }
  }

  const handleSaveWatchlist = async (symbols: string[]) => {
    setWatchlistSymbols(symbols);
    localStorage.setItem("sentio_watchlist", JSON.stringify(symbols));

    setAssets((prev) => {
      const currentSymbols = prev.map((a) => a.symbol);
      const missing = symbols.filter((sym: string) => !currentSymbols.includes(sym));
      
      const newPlaceholders = missing.map((sym: string, index: number) => ({
        id: `w-${Date.now()}-${index}`,
        symbol: sym,
        name: getCoinFullName(sym),
        assetClass: "CRYPTO" as any,
        country: "GLOBAL",
        price: 0,
        change: 0,
        volume: "1.0x",
        rsi: 50.0,
        sentiment: 0.5,
        confluenceScore: 50,
        zone: "Analyzing Support/Resistance...",
      }));
      
      const kept = prev.filter((a) => symbols.includes(a.symbol));
      return [...kept, ...newPlaceholders];
    });

    if (user) {
      try {
        await api.syncWatchlist(symbols, user.id);
      } catch (err) {
        console.error("[Watchlist] Sync failed:", err);
      }
    }
  };

  const filteredAssets = assets.filter((a) => watchlistSymbols.includes(a.symbol));

  return (
    <div className="min-h-screen">
      {/* Ticker Tape */}
      <TickerTape assets={filteredAssets} />

      {/* Header */}
      <Header
        isConnected={isConnected}
        activeSignals={rules.filter((r) => r.isEnabled).length}
        user={user}
        onAuthClick={() => setIsAuthOpen(true)}
        onOpenTour={() => setIsTourOpen(true)}
        onOpenGuide={() => setIsGuideOpen(true)}
        onOpenSupport={() => setIsSupportOpen(true)}
        onOpenReview={() => setIsReviewOpen(true)}
      />

      {/* Global Sync Indicator */}
      {isLoadingData && (
        <div className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-xl border border-indigo-500/30 bg-slate-900/95 px-3.5 py-2 shadow-2xl backdrop-blur">
          <LoadingSpinner size="xs" />
          <span className="text-[11px] font-mono text-slate-300">Syncing workstation data...</span>
        </div>
      )}

      {/* Main Viewport */}
      <main className="mx-auto max-w-[1600px] px-6 py-5">
        {/* Onboarding Activation Checklist */}
        <OnboardingChecklist
          watchlistCount={watchlistSymbols.length}
          rulesCount={rules.length}
          preferences={preferences}
          userId={user?.id}
          onNavigateTab={(tabId) => setActiveTab(tabId as TabId)}
          onOpenRuleBuilder={() => {
            setRuleDefaultSymbol(undefined);
            setIsRuleModalOpen(true);
          }}
        />

        {/* Tab Navigation */}
        <nav className="mb-5 flex gap-2 overflow-x-auto border-b border-white/[0.07]">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`whitespace-nowrap border-b-2 px-5 py-2.5 text-sm font-semibold transition flex items-center ${
                activeTab === tab.id
                  ? "border-indigo-400 bg-indigo-500/[0.08] text-indigo-400"
                  : "border-transparent text-slate-500 hover:bg-white/[0.02] hover:text-white"
              }`}
            >
              <span>{tab.label}</span>
              {tab.id === "copilot" && (
                <span className="ml-2 rounded-full bg-amber-500/15 border border-amber-400/30 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-amber-300">
                  Coming Soon
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* Tab Content — Preserved in DOM to prevent reloads on tab switch */}
        <div>
          <div className={activeTab === "radar" ? "block fade-in" : "hidden"}>
            <div className="flex flex-col gap-4">
              <div className="flex justify-end items-center">
                <button
                  onClick={() => setIsWatchlistModalOpen(true)}
                  className="rounded-lg bg-indigo-500/[0.08] border border-indigo-400/30 px-4 py-2 text-xs font-bold text-indigo-400 hover:bg-indigo-500/20 transition hover:scale-[1.01]"
                >
                  Manage Watchlist
                </button>
              </div>
              <WatchlistTable assets={filteredAssets} isLoading={isLoadingData} />
            </div>
          </div>

          <div className={activeTab === "copilot" ? "block fade-in" : "hidden"}>
            <TradeBroComingSoon 
              onExploreRadar={() => setActiveTab("radar")}
              onExploreRules={() => setActiveTab("rules")}
            />
          </div>

          <div className={activeTab === "journal" ? "block fade-in" : "hidden"}>
            <JournalDiary user={user} />
          </div>

          <div className={activeTab === "rules" ? "block fade-in" : "hidden"}>
            <div className="flex justify-end items-center mb-3">
              <button
                onClick={() => setIsGuideOpen(true)}
                className="rounded-lg bg-indigo-500/[0.08] border border-indigo-400/30 px-3.5 py-1.5 text-xs font-bold text-indigo-400 hover:bg-indigo-500/20 transition flex items-center gap-2"
              >
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
                <span>Rule Strategy Guide & Blueprints</span>
              </button>
            </div>
            <RuleList
              rules={rules}
              isLoading={isLoadingData}
              onToggle={handleToggleRule}
              onDelete={handleDeleteRule}
              onEdit={handleEditRule}
              onCreateNew={() => {
                setEditingRule(null);
                const userTier = user?.tier === 'STARTER' ? 'OBSERVER' : (user?.tier || 'OBSERVER');
                if (userTier === 'OBSERVER' && rules.length >= 1) {
                  setIsSubscriptionPromptOpen(true);
                } else {
                  setRuleDefaultSymbol(undefined);
                  setIsRuleModalOpen(true);
                }
              }}
              userTier={user?.tier === 'STARTER' ? 'OBSERVER' : (user?.tier || 'OBSERVER')}
            />
          </div>

          <div className={activeTab === "alerts" ? "block fade-in" : "hidden"}>
            <AlertFeed alerts={alerts} rules={rules} />
          </div>

          <div className={activeTab === "settings" ? "block fade-in" : "hidden"}>
            <SettingsPanel 
              initialPreferences={preferences} 
              onSave={handleSavePreferences} 
              onOpenReview={() => setIsReviewOpen(true)}
            />
          </div>

          <div className={activeTab === "subscription" ? "block fade-in" : "hidden"}>
            <SubscriptionPanel 
              user={user} 
              onRefreshUser={loadUserData} 
            />
          </div>
        </div>
      </main>

      {/* Rule Builder Modal */}
      <RuleBuilderModal
        isOpen={isRuleModalOpen}
        onClose={() => {
          setIsRuleModalOpen(false);
          setEditingRule(null);
        }}
        onSave={handleSaveRule}
        defaultSymbol={ruleDefaultSymbol}
        initialRule={editingRule}
        watchlistSymbols={watchlistSymbols}
        existingRuleSymbols={rules.map((r) => r.assetSymbol)}
        userTier={user?.tier === 'STARTER' ? 'OBSERVER' : (user?.tier || 'OBSERVER')}
        onUpgradeRequired={() => {
          setIsRuleModalOpen(false);
          setIsSubscriptionPromptOpen(true);
        }}
      />

      {/* Subscription Upgrade Prompt Modal */}
      <SubscriptionPromptModal
        isOpen={isSubscriptionPromptOpen}
        onClose={() => setIsSubscriptionPromptOpen(false)}
        onUpgradeClick={() => {
          setIsSubscriptionPromptOpen(false);
          setActiveTab("subscription");
        }}
      />

      {/* Trader Profile Modal */}
      <UserProfileModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        user={user}
      />

      {/* Watchlist Selector Onboarding Modal */}
      <WatchlistSelectorModal
        isOpen={isWatchlistModalOpen}
        onClose={() => setIsWatchlistModalOpen(false)}
        currentSymbols={watchlistSymbols}
        onSave={handleSaveWatchlist}
        forceSelection={watchlistSymbols.length === 0}
      />

      {/* Rule Documentation & Strategy Blueprints Modal */}
      <RuleDocumentationModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
      />

      {/* Interactive Product Walkthrough Modal */}
      <ProductWalkthroughModal
        isOpen={isTourOpen}
        onClose={() => setIsTourOpen(false)}
        onNavigateTab={(tabId) => setActiveTab(tabId as TabId)}
      />

      {/* Support & Feedback Channel Modal */}
      <SupportModal
        isOpen={isSupportOpen}
        onClose={() => setIsSupportOpen(false)}
        userEmail={user?.email}
      />

      {/* In-Workstation Review Modal */}
      <ReviewModal
        isOpen={isReviewOpen}
        onClose={() => setIsReviewOpen(false)}
        user={user}
      />
    </div>
  );
}
