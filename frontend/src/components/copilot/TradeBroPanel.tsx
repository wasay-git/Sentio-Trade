// ============================================================================
// SENTIO TRADE — TRADE BRO AI CO-PILOT PANEL
// Desk Partner, Trade Critic, Trader DNA Memory & 10/10 Setup Rubric
// ============================================================================

"use client";

import { useState, useEffect, useRef } from "react";
import { api } from "@/lib/api";
import type { TraderProfile, CopilotMessage, LiveAssetState } from "@/lib/types";

interface TradeBroPanelProps {
  user: any;
  assets?: LiveAssetState[];
}

export function TradeBroPanel({ user, assets = [] }: TradeBroPanelProps) {
  const [profile, setProfile] = useState<TraderProfile | null>(null);
  const [messages, setMessages] = useState<CopilotMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [showRubricModal, setShowRubricModal] = useState(false);
  const [showDnaModal, setShowDnaModal] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // Load profile and message history
  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      try {
        setIsInitializing(true);
        const [prof, history] = await Promise.all([
          api.getCopilotProfile(user?.id),
          api.getCopilotHistory(user?.id, 50),
        ]);

        if (isMounted) {
          setProfile(prof);
          setMessages(history || []);
        }
      } catch (err) {
        console.error("[CopilotUI] Failed to load data:", err);
      } finally {
        if (isMounted) setIsInitializing(false);
      }
    }

    loadData();

    return () => {
      isMounted = false;
    };
  }, [user?.id]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || isLoading) return;

    setInputText("");
    const tempUserMsg: CopilotMessage = {
      userId: user?.id || "demo-user",
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, tempUserMsg]);
    setIsLoading(true);

    try {
      const reply = await api.sendCopilotMessage(text, user?.id);
      setMessages((prev) => [...prev, reply]);

      // If onboarding was completed in this turn, refresh profile
      if (reply.metadata?.onboardingCompleted || reply.metadata?.traderDna) {
        const updatedProf = await api.getCopilotProfile(user?.id);
        setProfile(updatedProf);
      }
    } catch (err: any) {
      console.error("[CopilotUI] Send message error:", err);
      const errorMsg: CopilotMessage = {
        userId: user?.id || "demo-user",
        role: "assistant",
        content: "I hit a brief communication hiccup with the trading desk. Try sending that again.",
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleReset = async () => {
    if (!window.confirm("Reset your Trader DNA and clear conversation history?")) return;
    try {
      setIsLoading(true);
      await api.resetCopilot(user?.id);
      const freshProfile = await api.getCopilotProfile(user?.id);
      setProfile(freshProfile);
      setMessages([]);
    } catch (err) {
      console.error("[CopilotUI] Reset failed:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearHistory = async () => {
    if (!window.confirm("Clear chat messages while keeping your Trader DNA intact?")) return;
    try {
      await api.clearCopilotHistory(user?.id);
      setMessages([]);
    } catch (err) {
      console.error("[CopilotUI] Clear history failed:", err);
    }
  };

  // Helper to format markdown-like text
  const renderFormattedText = (content: string) => {
    // Split by lines
    const lines = content.split("\n");
    return lines.map((line, idx) => {
      // Setup Score tag removal for clean presentation
      const cleanLine = line.replace(/\[SETUP_SCORE:\s*[\d\.]+\s*\/\s*10\]/gi, "").trim();
      if (!cleanLine && idx < lines.length - 1) {
        return <div key={idx} className="h-2" />;
      }

      // Blockquote
      if (cleanLine.startsWith(">")) {
        return (
          <div
            key={idx}
            className="my-1.5 border-l-2 border-indigo-400/80 bg-indigo-500/[0.06] py-1.5 pl-3 pr-2 text-xs italic text-indigo-200/90 rounded-r"
          >
            {cleanLine.replace(/^>\s*/, "")}
          </div>
        );
      }

      // Bullet points
      if (cleanLine.startsWith("•") || cleanLine.startsWith("-")) {
        return (
          <div key={idx} className="my-0.5 flex items-start gap-2 text-sm text-slate-200">
            <span className="text-indigo-400 font-bold">•</span>
            <span>{formatBoldSegments(cleanLine.replace(/^[•\-]\s*/, ""))}</span>
          </div>
        );
      }

      // Headers
      if (cleanLine.startsWith("###")) {
        return (
          <h4 key={idx} className="mt-3 mb-1 text-xs font-bold uppercase tracking-wider text-indigo-300">
            {cleanLine.replace(/^###\s*/, "")}
          </h4>
        );
      }

      return (
        <p key={idx} className="text-sm leading-relaxed text-slate-200 my-0.5">
          {formatBoldSegments(cleanLine)}
        </p>
      );
    });
  };

  const formatBoldSegments = (text: string) => {
    const parts = text.split(/(\*\*.*?\*\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={i} className="font-bold text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return part;
    });
  };

  const renderSetupScoreBadge = (score?: number, rating?: string) => {
    if (score === undefined) return null;

    let badgeColor = "bg-amber-500/10 text-amber-300 border-amber-500/30";
    let glow = "shadow-amber-500/10";
    let label = "CHOPPY / CAUTION";

    if (score >= 9.0) {
      badgeColor = "bg-emerald-500/10 text-emerald-300 border-emerald-500/30";
      glow = "shadow-emerald-500/20";
      label = score >= 9.8 ? "10/10 GOD TIER SETUP" : "9/10 HIGH CONFLUENCE";
    } else if (score >= 7.0) {
      badgeColor = "bg-blue-500/10 text-blue-300 border-blue-500/30";
      glow = "shadow-blue-500/10";
      label = "7/10 DECENT POTENTIAL";
    } else if (score < 5.0) {
      badgeColor = "bg-rose-500/10 text-rose-300 border-rose-500/30";
      glow = "shadow-rose-500/20";
      label = "SUB-5 FOMO / TRAP RISK";
    }

    return (
      <div className={`mt-3 rounded-lg border p-3 ${badgeColor} ${glow} backdrop-blur-md`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-base font-black tracking-tight">{score.toFixed(1)} / 10</span>
            <span className="text-[11px] font-bold uppercase tracking-wider">{label}</span>
          </div>
          <div className="flex gap-1">
            {[...Array(10)].map((_, i) => (
              <div
                key={i}
                className={`h-1.5 w-2 rounded-full ${
                  i < Math.round(score)
                    ? score >= 9
                      ? "bg-emerald-400"
                      : score >= 7
                      ? "bg-blue-400"
                      : "bg-rose-400"
                    : "bg-white/10"
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="flex h-[calc(100vh-210px)] min-h-[580px] flex-col rounded-xl border border-white/[0.08] bg-slate-950/70 shadow-2xl backdrop-blur-xl overflow-hidden">
      {/* ── Top Header ────────────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between border-b border-white/[0.07] bg-slate-900/50 px-5 py-3">
        <div className="flex items-center gap-3">
          <div className="relative flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-tr from-indigo-600 to-purple-500 text-white shadow-lg shadow-indigo-500/20">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            <span className="absolute -bottom-0.5 -right-0.5 flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex h-3 w-3 rounded-full bg-emerald-500 border-2 border-slate-900"></span>
            </span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-white tracking-wide">Your Trade Bro</h3>
              <span className="rounded bg-indigo-500/20 border border-indigo-400/30 px-1.5 py-0.2 text-[10px] font-bold text-indigo-300">
                AI
              </span>
            </div>
            <p className="text-[11px] text-slate-400">Desk Soundboard • Setup Critic • Discipline Guardian</p>
          </div>
        </div>

        {/* Action Controls & Trader DNA badge */}
        <div className="flex items-center gap-2 mt-2 sm:mt-0">
          {profile?.onboardingCompleted ? (
            <button
              onClick={() => setShowDnaModal(true)}
              className="flex items-center gap-1.5 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 text-xs font-semibold text-indigo-300 hover:bg-indigo-500/20 transition hover:scale-[1.02]"
              title="Click to view full Trader DNA"
            >
              <span>DNA: {profile.tradingStyle || "Calibrated"}</span>
            </button>
          ) : (
            <span className="flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-300 animate-pulse">
              <span>Self-Discovery Mode</span>
            </span>
          )}

          <button
            onClick={() => setShowRubricModal(true)}
            className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-white/[0.08] transition"
          >
            Setup Rubric Guide
          </button>

          <button
            onClick={handleClearHistory}
            className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-xs font-medium text-slate-400 hover:bg-white/[0.08] hover:text-white transition"
            title="Clear current chat log"
          >
            Clear
          </button>

          <button
            onClick={handleReset}
            className="rounded-lg border border-rose-500/20 bg-rose-500/[0.05] px-2.5 py-1 text-xs font-medium text-rose-300 hover:bg-rose-500/20 transition"
            title="Reset Trader DNA & start fresh"
          >
            Reset DNA
          </button>
        </div>
      </div>

      {/* ── Chat Message Feed ─────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
        {isInitializing ? (
          <div className="flex h-full items-center justify-center">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
              <span>Connecting to Prop Desk Soundboard...</span>
            </div>
          </div>
        ) : messages.length === 0 ? (
          /* Initial Welcome State (First-Time Onboarding) */
          <div className="my-auto mx-auto max-w-xl text-center py-6">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-500/20 to-purple-500/20 border border-indigo-500/30 text-indigo-400 shadow-xl shadow-indigo-500/10">
              <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <h2 className="text-lg font-bold text-white">Welcome to the Trading Desk.</h2>
            <p className="mt-2 text-xs text-slate-400 leading-relaxed max-w-md mx-auto">
              Trading is lonely, and overtrading or second-guessing setups ruins edge. I&apos;m your prop desk partner—not a
              generic bot, and not a financial advisor. I&apos;m here to stress-test your setups, enforce your stop-loss, and
              make sure you only pull the trigger on genuine setups.
            </p>

            {!profile?.onboardingCompleted ? (
              <div className="mt-6 rounded-xl border border-indigo-500/30 bg-indigo-500/[0.07] p-4 text-left">
                <div className="flex items-center gap-2 text-xs font-bold text-indigo-300 uppercase tracking-wider mb-2">
                  <span>Step 1: Discover Your Trader DNA</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed mb-3">
                  Before we hunt setups, tell me your style. Are you an intraday scalper, a 4H swing trader, or a breakout
                  hunter? Pick a quick profile or type below:
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    "Intraday Scalper (1m - 5m)",
                    "Day Trader (15m - 1h)",
                    "Swing Trader (4h - Daily)",
                    "Breakout & Momentum Trader",
                  ].map((style) => (
                    <button
                      key={style}
                      onClick={() => handleSendMessage(`I am a ${style}.`)}
                      className="rounded-lg border border-indigo-400/30 bg-indigo-500/20 px-3 py-1.5 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/40 hover:scale-[1.02] transition"
                    >
                      {style}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mt-6">
                <p className="text-xs text-slate-400 mb-3">Your Trader DNA is active. Ask me anything or stress-test a move:</p>
                <div className="flex flex-wrap justify-center gap-2">
                  {[
                    "Review my BTC long setup at $63,800",
                    "Talk me out of FOMOing into SOL right now",
                    "What makes a high-probability setup in this market?",
                    "I had a red day, help me review my discipline",
                  ].map((prompt) => (
                    <button
                      key={prompt}
                      onClick={() => handleSendMessage(prompt)}
                      className="rounded-lg border border-white/[0.08] bg-white/[0.04] px-3 py-1.5 text-xs text-slate-300 hover:bg-white/[0.08] hover:text-white transition"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Active Chat Messages */
          messages.map((msg, index) => {
            const isUser = msg.role === "user";
            return (
              <div key={msg.id || index} className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 shadow-md ${
                    isUser
                      ? "bg-gradient-to-br from-indigo-600 to-indigo-700 text-white rounded-tr-none border border-indigo-400/30"
                      : "bg-slate-900/90 text-slate-200 rounded-tl-none border border-white/[0.08] backdrop-blur-md"
                  }`}
                >
                  {/* Assistant Header */}
                  {!isUser && (
                    <div className="flex items-center justify-between border-b border-white/[0.06] pb-1.5 mb-2 text-[11px]">
                      <span className="font-bold text-indigo-300 flex items-center gap-1.5">
                        <span>Your Trade Bro</span>
                      </span>
                      {msg.metadata?.symbols && msg.metadata.symbols.length > 0 && (
                        <div className="flex gap-1">
                          {msg.metadata.symbols.map((s) => (
                            <span
                              key={s}
                              className="rounded bg-indigo-500/20 border border-indigo-400/30 px-1.5 py-0.2 text-[9px] font-bold text-indigo-200"
                            >
                              {s}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Message Content */}
                  <div>{renderFormattedText(msg.content)}</div>

                  {/* Setup Scorecard if present */}
                  {!isUser && renderSetupScoreBadge(msg.metadata?.setupScore, msg.metadata?.setupRating)}

                  {/* Timestamp */}
                  <div
                    className={`mt-1.5 text-[9px] text-right ${
                      isUser ? "text-indigo-200/60" : "text-slate-500"
                    }`}
                  >
                    {msg.createdAt ? new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                  </div>
                </div>
              </div>
            );
          })
        )}

        {/* Loading indicator */}
        {isLoading && (
          <div className="flex justify-start">
            <div className="rounded-2xl rounded-tl-none border border-white/[0.08] bg-slate-900/90 px-4 py-3 backdrop-blur-md">
              <div className="flex items-center gap-2 text-xs text-indigo-300 font-medium">
                <div className="flex gap-1">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-400" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-400 [animation-delay:0.2s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-400 [animation-delay:0.4s]" />
                </div>
                <span>Your Trade Bro is evaluating order flow & confluence criteria...</span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* ── Suggested Quick Prompts Bar (When chat is active) ────────────────── */}
      {messages.length > 0 && !isLoading && (
        <div className="border-t border-white/[0.05] bg-slate-950/40 px-5 py-2 flex items-center gap-2 overflow-x-auto no-scrollbar">
          <span className="text-[10px] font-bold uppercase text-slate-500 whitespace-nowrap">Quick Test:</span>
          {[
            "Review BTC Long setup",
            "Talk me out of FOMO",
            "Where is 4H invalidation?",
            "Is this setup high confluence?",
          ].map((prompt) => (
            <button
              key={prompt}
              onClick={() => handleSendMessage(prompt)}
              className="rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1 text-[11px] text-slate-300 hover:bg-white/[0.08] hover:text-white whitespace-nowrap transition"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {/* ── Input Box ────────────────────────────────────────────────────────── */}
      <div className="border-t border-white/[0.08] bg-slate-900/80 p-3.5 backdrop-blur-md">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-end gap-2"
        >
          <div className="relative flex-1">
            <textarea
              ref={inputRef}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSendMessage();
                }
              }}
              placeholder={
                profile?.onboardingCompleted
                  ? "Discuss your setup, levels, or feelings (e.g., 'Longing ETH at $1870 with stop at $1845')..."
                  : "Answer Your Trade Bro's discovery question or describe your style..."
              }
              rows={1}
              className="w-full resize-none rounded-xl border border-white/[0.1] bg-slate-950/70 px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-indigo-400/80 focus:outline-none focus:ring-1 focus:ring-indigo-400/80 transition"
              disabled={isLoading}
            />
          </div>

          <button
            type="submit"
            disabled={!inputText.trim() || isLoading}
            className="flex h-10 items-center justify-center rounded-xl bg-gradient-to-r from-indigo-500 to-indigo-600 px-4 text-xs font-bold text-white shadow-lg shadow-indigo-500/20 hover:from-indigo-600 hover:to-indigo-700 disabled:opacity-40 disabled:pointer-events-none transition hover:scale-[1.02]"
          >
            <span>Send</span>
          </button>
        </form>
        <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-500 px-1">
          <span>Press Enter to send, Shift+Enter for new line</span>
          <span>Soundboard only. Capital protection & risk management are your responsibility.</span>
        </div>
      </div>

      {/* ── 10/10 Setup Rubric Guide Modal ────────────────────────────────────── */}
      {showRubricModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-white/[0.1] bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3 mb-4">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">Trade Setup Rubric</h3>
              </div>
              <button
                onClick={() => setShowRubricModal(false)}
                className="text-slate-400 hover:text-white transition text-lg"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              Trade Bro evaluates every trade you discuss against these 6 Confluence Pillars. If a trade lacks 2 or more,
              it is flagged as a 5/10 FOMO trap or chop trade.
            </p>

            <div className="space-y-3">
              {[
                {
                  pillar: "1. HTF Trend Alignment",
                  desc: "Is the 4H and Daily trend directionally backing your trade? Counter-trend trades automatically lose 2 points.",
                },
                {
                  pillar: "2. Key Structural Level & Liquidity Sweep",
                  desc: "Entering at verified major Support/Resistance, Order Block, or after a liquidity sweep of the swing highs/lows.",
                },
                {
                  pillar: "3. Multi-Indicator Confluence",
                  desc: "RSI oversold/overbought/divergence, EMA dynamic support stack, or MACD cross alignment.",
                },
                {
                  pillar: "4. Volume & Order Flow Confirmation",
                  desc: "Impulse volume surge (>1.8x average) or clear buyer/seller order book dominance.",
                },
                {
                  pillar: "5. Defined Invalidation (Stop-Loss)",
                  desc: "An exact price level where your thesis is 100% dead. Never enter a trade without an invalidation.",
                },
                {
                  pillar: "6. Asymmetric Risk-to-Reward (R:R)",
                  desc: "Minimum 2.5:1 or 3:1 Reward-to-Risk. Risking $1 to make $3.",
                },
              ].map((item, i) => (
                <div key={i} className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
                  <h4 className="text-xs font-bold text-indigo-300">{item.pillar}</h4>
                  <p className="mt-1 text-[11px] text-slate-400">{item.desc}</p>
                </div>
              ))}
            </div>

            <div className="mt-5 flex justify-end">
              <button
                onClick={() => setShowRubricModal(false)}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500 transition"
              >
                Got It, Let&apos;s Trade
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Trader DNA Details Modal ─────────────────────────────────────────── */}
      {showDnaModal && profile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl border border-white/[0.1] bg-slate-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3 mb-4">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">Your Calibrated Trader DNA</h3>
              </div>
              <button onClick={() => setShowDnaModal(false)} className="text-slate-400 hover:text-white transition">
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="rounded-lg bg-white/[0.03] p-3 border border-white/[0.06]">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Trading Style</span>
                <span className="text-white font-bold text-sm mt-0.5 block">{profile.tradingStyle}</span>
                <span className="text-indigo-300 text-[11px] mt-0.5 block">
                  Timeframes: {profile.preferredTimeframes?.join(", ") || "Intraday"}
                </span>
              </div>

              <div className="rounded-lg bg-white/[0.03] p-3 border border-white/[0.06]">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Risk Appetite</span>
                <span className="text-white font-bold text-xs mt-0.5 block">{profile.riskTolerance}</span>
              </div>

              <div className="rounded-lg bg-rose-500/[0.06] p-3 border border-rose-500/20">
                <span className="text-rose-300 block text-[10px] uppercase font-bold">
                  Identified Pitfalls (Trade Bro Guardianship)
                </span>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {profile.psychologicalPitfalls?.map((p, i) => (
                    <span
                      key={i}
                      className="rounded bg-rose-500/20 border border-rose-500/30 px-2 py-0.5 text-[10px] text-rose-200"
                    >
                      {p}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-lg bg-indigo-500/[0.06] p-3 border border-indigo-500/20">
                <span className="text-indigo-300 block text-[10px] uppercase font-bold">Trade Bro Memory Summary</span>
                <p className="mt-1 text-slate-300 italic text-[11px] leading-relaxed">
                  &ldquo;{profile.dnaSummary}&rdquo;
                </p>
              </div>
            </div>

            <div className="mt-5 flex justify-between items-center">
              <button
                onClick={() => {
                  setShowDnaModal(false);
                  handleReset();
                }}
                className="text-xs text-rose-400 hover:underline"
              >
                Re-take Onboarding
              </button>
              <button
                onClick={() => setShowDnaModal(false)}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500 transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
