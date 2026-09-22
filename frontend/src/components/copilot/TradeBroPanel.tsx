// ============================================================================
// SENTIO TRADE — TRADE BRO AI CO-PILOT PANEL
// Desk Partner, Trade Critic, Trader DNA Memory, Chat Sessions & Visual Vision
// ============================================================================

"use client";

import { useState, useEffect, useRef } from "react";
import { api } from "@/lib/api";
import { TradeBroChartCard } from "./TradeBroChartCard";
import type { TraderProfile, CopilotSession, CopilotMessage, LiveAssetState } from "@/lib/types";

interface TradeBroPanelProps {
  user: any;
  assets?: LiveAssetState[];
}

export function TradeBroPanel({ user, assets = [] }: TradeBroPanelProps) {
  const [profile, setProfile] = useState<TraderProfile | null>(null);
  const [sessions, setSessions] = useState<CopilotSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<CopilotMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  const [previewModalImage, setPreviewModalImage] = useState<string | null>(null);
  const [showDnaModal, setShowDnaModal] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // Load profile and chat sessions on mount
  useEffect(() => {
    let isMounted = true;

    async function loadData() {
      try {
        setIsInitializing(true);
        const [prof, userSessions] = await Promise.all([
          api.getCopilotProfile(user?.id),
          api.getCopilotSessions(user?.id),
        ]);

        if (!isMounted) return;

        setProfile(prof);
        setSessions(userSessions || []);

        let activeId: string | null = null;
        if (userSessions && userSessions.length > 0) {
          activeId = userSessions[0].id;
          setCurrentSessionId(activeId);
        } else {
          // Create initial session if none exists
          const newSession = await api.createCopilotSession("New Discussion", user?.id);
          if (!isMounted) return;
          setSessions([newSession]);
          activeId = newSession.id;
          setCurrentSessionId(activeId);
        }

        const history = await api.getCopilotHistory(user?.id, 50, activeId || undefined);
        if (isMounted) {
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

  // Switch between sessions
  const handleSelectSession = async (sessionId: string) => {
    if (sessionId === currentSessionId || isLoading) return;
    setCurrentSessionId(sessionId);
    setIsLoading(true);
    setAttachedImage(null);
    try {
      const history = await api.getCopilotHistory(user?.id, 50, sessionId);
      setMessages(history || []);
    } catch (err) {
      console.error("[CopilotUI] Failed to load session messages:", err);
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  };

  // Create a new chat session thread
  const handleNewChat = async () => {
    if (isLoading) return;
    try {
      setIsLoading(true);
      const newSession = await api.createCopilotSession("New Discussion", user?.id);
      setSessions((prev) => [newSession, ...prev]);
      setCurrentSessionId(newSession.id);
      setMessages([]);
      setAttachedImage(null);
      setInputText("");
    } catch (err) {
      console.error("[CopilotUI] Failed to create new session:", err);
    } finally {
      setIsLoading(false);
      inputRef.current?.focus();
    }
  };

  // Delete a chat session
  const handleDeleteSession = async (sessionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm("Delete this chat discussion?")) return;
    try {
      await api.deleteCopilotSession(sessionId, user?.id);
      const remaining = sessions.filter((s) => s.id !== sessionId);
      setSessions(remaining);
      if (currentSessionId === sessionId) {
        if (remaining.length > 0) {
          await handleSelectSession(remaining[0].id);
        } else {
          const fresh = await api.createCopilotSession("New Discussion", user?.id);
          setSessions([fresh]);
          setCurrentSessionId(fresh.id);
          setMessages([]);
        }
      }
    } catch (err) {
      console.error("[CopilotUI] Failed to delete session:", err);
    }
  };

  // Handle image upload from file picker
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      alert("Chart screenshot must be under 15MB");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setAttachedImage(reader.result as string);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  // Handle clipboard paste (Ctrl+V) directly into the chat input
  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith("image/")) {
        const file = items[i].getAsFile();
        if (file) {
          e.preventDefault();
          const reader = new FileReader();
          reader.onload = () => {
            setAttachedImage(reader.result as string);
          };
          reader.readAsDataURL(file);
          break;
        }
      }
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend !== undefined ? textToSend : inputText).trim();
    const image = attachedImage;
    if ((!text && !image) || isLoading) return;

    setInputText("");
    setAttachedImage(null);

    const tempUserMsg: CopilotMessage = {
      userId: user?.id || "demo-user",
      sessionId: currentSessionId || undefined,
      role: "user",
      content: text || (image ? "Review this chart screenshot" : ""),
      metadata: image ? { imageUrl: image } : undefined,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, tempUserMsg]);
    setIsLoading(true);

    try {
      const reply = await api.sendCopilotMessage(
        text || (image ? "Review this chart screenshot" : ""),
        user?.id,
        currentSessionId || undefined,
        image || undefined
      );
      setMessages((prev) => [...prev, reply]);

      // Refresh session list to pick up auto-generated titles
      const updatedSessions = await api.getCopilotSessions(user?.id);
      setSessions(updatedSessions || []);

      // If onboarding was completed in this turn, refresh profile
      if (reply.metadata?.onboardingCompleted || reply.metadata?.traderDna) {
        const updatedProf = await api.getCopilotProfile(user?.id);
        setProfile(updatedProf);
      }
    } catch (err: any) {
      console.error("[CopilotUI] Send message error:", err);
      const errorMsg: CopilotMessage = {
        userId: user?.id || "demo-user",
        sessionId: currentSessionId || undefined,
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
      const userSessions = await api.getCopilotSessions(user?.id);
      setSessions(userSessions || []);
    } catch (err) {
      console.error("[CopilotUI] Reset failed:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearHistory = async () => {
    if (!window.confirm("Clear messages in this discussion?")) return;
    try {
      await api.clearCopilotHistory(user?.id, currentSessionId || undefined);
      setMessages([]);
    } catch (err) {
      console.error("[CopilotUI] Clear history failed:", err);
    }
  };

  // Helper to format clean text without any markdown symbols (no ###, no **)
  const renderFormattedText = (content: string) => {
    const cleaned = content
      .replace(/^#{1,6}\s+/gm, "")
      .replace(/\*\*(.*?)\*\*/g, "$1")
      .replace(/__(.*?)__/g, "$1")
      .replace(/(^|[^\*])\*([^\*]+)\*([^\*]|$)/g, "$1$2$3")
      .replace(/`([^`]+)`/g, "$1")
      .replace(/\[SETUP_SCORE:\s*[\d\.]+\s*\/\s*10\]/gi, "")
      .trim();

    const lines = cleaned.split("\n");
    return lines.map((line, idx) => {
      const cleanLine = line.trim();
      if (!cleanLine && idx < lines.length - 1) {
        return <div key={idx} className="h-1.5" />;
      }

      return (
        <p key={idx} className="text-sm leading-relaxed text-slate-200 my-0.5">
          {cleanLine}
        </p>
      );
    });
  };

  return (
    <div className="flex h-[calc(100vh-210px)] min-h-[580px] flex-col rounded-xl border border-white/[0.08] bg-slate-950/70 shadow-2xl backdrop-blur-xl overflow-hidden">
      {/* ── Top Header ────────────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center justify-between border-b border-white/[0.07] bg-slate-900/50 px-4 py-3">
        <div className="flex items-center gap-3">
          {/* History Sidebar Toggle Button */}
          <button
            onClick={() => setIsSidebarOpen((prev) => !prev)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-slate-400 hover:bg-white/[0.08] hover:text-white transition"
            title={isSidebarOpen ? "Collapse Chat History" : "Expand Chat History"}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h7" />
            </svg>
          </button>

          <div className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-tr from-indigo-600 to-purple-500 text-white shadow-lg shadow-indigo-500/20">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            <span className="absolute -bottom-0.5 -right-0.5 flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500 border-2 border-slate-900"></span>
            </span>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-white tracking-wide">Your Trade Bro</h3>
              <span className="rounded bg-indigo-500/20 border border-indigo-400/30 px-1.5 py-0.2 text-[10px] font-bold text-indigo-300">
                AI Vision
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden sm:block">Desk Soundboard • Setup Critic • Vision Analysis</p>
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
            onClick={handleClearHistory}
            className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 text-xs font-medium text-slate-400 hover:bg-white/[0.08] hover:text-white transition"
            title="Clear current discussion log"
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

      {/* ── Main Workspace: Sidebar + Chat Feed ───────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* ── Chat History Sidebar (ChatGPT-Style) ─────────────────────────────── */}
        {isSidebarOpen && (
          <aside className="w-60 sm:w-64 flex-shrink-0 flex flex-col border-r border-white/[0.08] bg-slate-950/80 backdrop-blur-md transition-all">
            <div className="p-3 border-b border-white/[0.06]">
              <button
                onClick={handleNewChat}
                disabled={isLoading}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-indigo-500/30 bg-gradient-to-r from-indigo-500/20 to-purple-500/20 px-3 py-2 text-xs font-bold text-indigo-200 hover:from-indigo-500/30 hover:to-purple-500/30 hover:border-indigo-400/50 hover:scale-[1.01] transition shadow-md"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                <span>New Chat</span>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Recent Discussions
              </div>

              {sessions.length === 0 ? (
                <div className="text-center py-6 px-3 text-xs text-slate-500">
                  No past chats yet. Start a discussion!
                </div>
              ) : (
                sessions.map((sess) => {
                  const isActive = sess.id === currentSessionId;
                  return (
                    <div
                      key={sess.id}
                      onClick={() => handleSelectSession(sess.id)}
                      className={`group flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs cursor-pointer transition ${
                        isActive
                          ? "bg-indigo-600/20 border border-indigo-500/40 text-white font-medium shadow-sm"
                          : "text-slate-400 hover:bg-white/[0.05] hover:text-slate-200 border border-transparent"
                      }`}
                    >
                      <div className="flex items-center gap-2 overflow-hidden">
                        <svg
                          className={`w-3.5 h-3.5 flex-shrink-0 ${isActive ? "text-indigo-400" : "text-slate-500"}`}
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={2}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                          />
                        </svg>
                        <span className="truncate" title={sess.title}>
                          {sess.title || "New Discussion"}
                        </span>
                      </div>

                      <button
                        onClick={(e) => handleDeleteSession(sess.id, e)}
                        className="opacity-0 group-hover:opacity-100 p-1 text-slate-500 hover:text-rose-400 transition"
                        title="Delete chat"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </aside>
        )}

        {/* ── Main Chat Area ──────────────────────────────────────────────────── */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Chat Message Feed */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4">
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
                  critique your charts and working.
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
                    <p className="text-xs text-slate-400 mb-3">Your Trader DNA is active. Ask me anything, drop a setup, or upload a chart screenshot:</p>
                    <div className="flex flex-wrap justify-center gap-2">
                      {[
                        "Review BTC Long setup at $63,800",
                        "Talk me out of FOMOing right now",
                        "What makes high confluence here?",
                        "Critique my drawn chart screenshot",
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

                      {/* Multimodal Uploaded Chart Screenshot Preview */}
                      {isUser && msg.metadata?.imageUrl && (
                        <div className="mb-2.5 overflow-hidden rounded-xl border border-white/20 shadow-lg bg-black/40">
                          <img
                            src={msg.metadata.imageUrl}
                            alt="Uploaded Chart"
                            onClick={() => setPreviewModalImage(msg.metadata?.imageUrl || null)}
                            className="max-h-64 w-full object-contain cursor-zoom-in hover:opacity-90 transition"
                          />
                          <div className="flex items-center justify-between bg-black/60 px-2.5 py-1 text-[10px] text-indigo-200">
                            <span>Chart Screenshot Attached</span>
                            <span className="text-[9px] text-slate-300 underline cursor-pointer">Click to enlarge</span>
                          </div>
                        </div>
                      )}

                      {/* Message Content */}
                      <div>{renderFormattedText(msg.content)}</div>

                      {/* Interactive Chart Card with Trade Bro's marked levels */}
                      {!isUser && msg.metadata?.chartAnalysis && (
                        <div className="mt-3">
                          <TradeBroChartCard analysis={msg.metadata.chartAnalysis} />
                        </div>
                      )}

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
                    <span>Your Trade Bro is analyzing chart structure & confluence...</span>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* ── Suggested Quick Prompts Bar ───────────────────────────────────── */}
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

          {/* ── Input Box & Image Attachment ──────────────────────────────────── */}
          <div className="border-t border-white/[0.08] bg-slate-900/80 p-3.5 backdrop-blur-md">
            {/* Attached Image Preview Banner */}
            {attachedImage && (
              <div className="mb-2 flex items-center gap-3 rounded-xl border border-indigo-500/30 bg-indigo-950/40 p-2 backdrop-blur-md">
                <div
                  className="relative h-12 w-20 flex-shrink-0 overflow-hidden rounded-lg border border-white/20 bg-black/60 cursor-pointer"
                  onClick={() => setPreviewModalImage(attachedImage)}
                >
                  <img src={attachedImage} alt="Attachment" className="h-full w-full object-cover" />
                </div>
                <div className="flex-1 text-xs">
                  <span className="font-semibold text-indigo-200 block">Chart Screenshot Ready</span>
                  <span className="text-[10px] text-slate-400">Trade Bro AI vision will inspect your drawn levels, indicators, and setups</span>
                </div>
                <button
                  type="button"
                  onClick={() => setAttachedImage(null)}
                  className="rounded-lg bg-white/10 p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300 transition"
                  title="Remove screenshot"
                >
                  ✕
                </button>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="flex items-end gap-2"
            >
              {/* Hidden File Input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageFileChange}
                className="hidden"
              />

              {/* Upload Picture Button */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl border transition ${
                  attachedImage
                    ? "border-indigo-400 bg-indigo-500/20 text-indigo-300"
                    : "border-white/[0.1] bg-slate-950/70 text-slate-400 hover:bg-white/[0.08] hover:text-white"
                }`}
                title="Upload chart screenshot or paste from clipboard (Ctrl+V)"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </button>

              <div className="relative flex-1">
                <textarea
                  ref={inputRef}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onPaste={handlePaste}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  placeholder={
                    attachedImage
                      ? "Ask Trade Bro about this chart (or hit Send to critique levels)..."
                      : profile?.onboardingCompleted
                      ? "Discuss your setup, paste chart screenshot (Ctrl+V), or ask for invalidation..."
                      : "Answer Your Trade Bro's discovery question or describe your style..."
                  }
                  rows={1}
                  className="w-full resize-none rounded-xl border border-white/[0.1] bg-slate-950/70 px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:border-indigo-400/80 focus:outline-none focus:ring-1 focus:ring-indigo-400/80 transition"
                  disabled={isLoading}
                />
              </div>

              <button
                type="submit"
                disabled={(!inputText.trim() && !attachedImage) || isLoading}
                className="flex h-10 items-center justify-center rounded-xl bg-gradient-to-r from-indigo-500 to-indigo-600 px-4 text-xs font-bold text-white shadow-lg shadow-indigo-500/20 hover:from-indigo-600 hover:to-indigo-700 disabled:opacity-40 disabled:pointer-events-none transition hover:scale-[1.02]"
              >
                <span>Send</span>
              </button>
            </form>

            <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-500 px-1">
              <span>Paste chart screenshots directly (Ctrl+V) or attach via button</span>
              <span>Soundboard only. Capital protection & risk management are your responsibility.</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Fullscreen Lightbox Modal for Chart Screenshots ───────────────────── */}
      {previewModalImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-md p-4"
          onClick={() => setPreviewModalImage(null)}
        >
          <div className="relative max-h-[90vh] max-w-[90vw]" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setPreviewModalImage(null)}
              className="absolute -top-10 right-0 rounded-full bg-slate-800/80 px-3 py-1 text-xs font-bold text-white hover:bg-slate-700 transition"
            >
              Close ✕
            </button>
            <img
              src={previewModalImage}
              alt="Enlarged Chart"
              className="max-h-[85vh] max-w-[85vw] rounded-xl border border-white/20 object-contain shadow-2xl"
            />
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
