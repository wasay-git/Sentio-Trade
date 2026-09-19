// ============================================================================
// SENTIO TRADE — TRADER'S DIARY & INTERACTIVE JOURNAL
// Daily Pre-Market Gameplans, Session Reflections, Tilt Logs, Discipline Checklists & Lessons Bank
// ============================================================================

"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { api } from "@/lib/api";
import type {
  JournalNote,
  JournalCategory,
  JournalMood,
  JournalSession,
  JournalChecklistItem,
  JournalLesson,
} from "@/lib/types";
import { JournalPanel } from "./JournalPanel";

interface JournalDiaryProps {
  user: any;
}

const CATEGORIES: { id: JournalCategory | "ALL"; label: string; icon: string; desc: string }[] = [
  { id: "ALL", label: "All Entries", icon: "📚", desc: "Complete diary" },
  { id: "DAILY_PREP", label: "Pre-Market Plan", icon: "🌅", desc: "Bias, levels & rules" },
  { id: "SESSION_NOTES", label: "Session Notes", icon: "⚡", desc: "Live observations & tape thoughts" },
  { id: "TRADE_REFLECT", label: "Trade Reflection", icon: "📸", desc: "Setup thesis & chart reviews" },
  { id: "PSYCHOLOGY", label: "Tilt & Mindset", icon: "🧘", desc: "Emotion & boredom checks" },
  { id: "WEEKLY_REVIEW", label: "Weekly Debrief", icon: "🌆", desc: "Retrospective & lessons" },
  { id: "FREEFORM", label: "Free Diary", icon: "✍️", desc: "Unfiltered stream of thoughts" },
];

const MOODS: { id: JournalMood; label: string; icon: string; color: string }[] = [
  { id: "DISCIPLINED", label: "Zen / Disciplined", icon: "🧘", color: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10" },
  { id: "FOCUSED", label: "Focused & Steady", icon: "☕", color: "text-blue-400 border-blue-500/30 bg-blue-500/10" },
  { id: "CONVICTION", label: "High Conviction", icon: "⚡", color: "text-indigo-400 border-indigo-500/30 bg-indigo-500/10" },
  { id: "CALM", label: "Calm / Patient", icon: "⚖️", color: "text-teal-400 border-teal-500/30 bg-teal-500/10" },
  { id: "ANXIOUS", label: "Anxious / On Edge", icon: "😰", color: "text-amber-400 border-amber-500/30 bg-amber-500/10" },
  { id: "FOMO", label: "Tempted / FOMO", icon: "⚠️", color: "text-rose-400 border-rose-500/30 bg-rose-500/10" },
  { id: "FRUSTRATED", label: "Frustrated / Tilting", icon: "😡", color: "text-red-400 border-red-500/30 bg-red-500/10" },
  { id: "EXHAUSTED", label: "Fatigued / Low Energy", icon: "🥱", color: "text-slate-400 border-slate-500/30 bg-slate-500/10" },
];

const SESSIONS: { id: JournalSession; label: string }[] = [
  { id: "PRE_MARKET", label: "Pre-Market" },
  { id: "LONDON", label: "London Session" },
  { id: "NEW_YORK", label: "New York Session" },
  { id: "ASIAN", label: "Asian Session" },
  { id: "POST_MARKET", label: "Post-Market" },
  { id: "WEEKEND", label: "Weekend / Crypto" },
];

// Pre-built templates for 1-click fast journaling
const TEMPLATES: Record<
  JournalCategory,
  {
    title: (dateStr: string) => string;
    category: JournalCategory;
    mood: JournalMood;
    session: JournalSession;
    content: string;
    checklist: JournalChecklistItem[];
    keyLesson: string;
  }
> = {
  DAILY_PREP: {
    title: (d) => `Pre-Market Gameplan • ${d}`,
    category: "DAILY_PREP",
    mood: "FOCUSED",
    session: "PRE_MARKET",
    content: `### 🎯 Macro Context & Bias
- Macro tone: (e.g. Risk-on / choppy / CPI anticipation)
- Key index & BTC directional bias: 

### 🔑 Key Levels & Interest Zones
- Key Resistance: 
- Key Support: 
- Invalidation / No-Trade Zones: 

### 📋 Today's Boundaries
- Max trades allowed today: 2
- Max total risk: $250
- Hard walk-away time: 12:30 PM EST`,
    checklist: [
      { text: "Checked economic calendar for high-impact news", checked: false },
      { text: "Marked HTF 4H/Daily key structural zones", checked: false },
      { text: "Pre-defined max risk and stop loss before clicking", checked: false },
      { text: "Committed to wait for setups to come to me", checked: false },
    ],
    keyLesson: "Capital preservation is priority #1. If the market is choppy, cash is a valid position.",
  },
  SESSION_NOTES: {
    title: (d) => `Live Session Observation • ${d}`,
    category: "SESSION_NOTES",
    mood: "CALM",
    session: "NEW_YORK",
    content: `### ⚡ What the Tape Felt Like
- Volume dynamics: 
- Order flow & aggressive buyers/sellers: 
- False breakouts or sweeps observed: 

### 💭 Thoughts During Execution
- What made me take/pass the setup: 
- Did I feel rushed or composed?`,
    checklist: [
      { text: "Did not enter on 1m chart noise", checked: false },
      { text: "Waited for candle close confirmation", checked: false },
    ],
    keyLesson: "Do not chase green candles after a 3-standard-deviation move. Let the retest prove itself.",
  },
  TRADE_REFLECT: {
    title: (d) => `Trade Setup Reflection • ${d}`,
    category: "TRADE_REFLECT",
    mood: "CONVICTION",
    session: "NEW_YORK",
    content: `### 💡 Trade Thesis & Confluences
- Asset & Direction: 
- Confluences: (e.g. 4H support sweep + 15m RSI bullish divergence + VWAP reclaim)
- Stop loss placement logic: 

### 🔍 Execution Critique
- Did I follow my trading plan?
- What was my biggest temptation during the trade?
- Did I scale out according to rules or close in panic?`,
    checklist: [
      { text: "Risked predefined amount (<= 2%)", checked: true },
      { text: "Placed stop loss immediately with order", checked: true },
      { text: "Did not move stop loss wider", checked: true },
    ],
    keyLesson: "A trade can be a loss and still be a 10/10 execution if it strictly followed the playbook.",
  },
  PSYCHOLOGY: {
    title: (d) => `Psychology & Tilt Check • ${d}`,
    category: "PSYCHOLOGY",
    mood: "FOMO",
    session: "NEW_YORK",
    content: `### 🌡️ Emotional State Check-In
- Current feeling: (e.g. Bored / Anxious / Urge to trade / Frustrated after a red trade)
- Physical state: (Heart rate elevated? Tight shoulders? Exhausted?)

### 🛑 Why am I feeling the urge to trade right now?
- Am I trading because there's a valid edge, or because I feel like 'making money back'?
- If I walk away for 30 minutes, will I regret not taking this trade?

### 🚶 Intervention Protocol
- Stepped away from the trading desk: YES
- Drank a glass of water & took 5 deep breaths: YES`,
    checklist: [
      { text: "Recognized emotional impulse before firing order", checked: true },
      { text: "Closed charting platform for 15-minute cool down", checked: false },
      { text: "Zero revenge trades executed", checked: false },
    ],
    keyLesson: "Boredom and revenge are the twin account killers. When tilting, the best trade is no trade.",
  },
  WEEKLY_REVIEW: {
    title: (d) => `Weekly Retrospective & Debrief • ${d}`,
    category: "WEEKLY_REVIEW",
    mood: "DISCIPLINED",
    session: "POST_MARKET",
    content: `### 🏆 Weekly Highlights
- Best executed trade of the week: 
- What went well: 

### ⚠️ Recurring Mistakes & Friction
- Where did I leak discipline?
- Any trades that breached my rules?

### 🎯 Core Focus for Next Week
- 1 rule I will prioritize next week: `,
    checklist: [
      { text: "Reviewed all trades and chart screenshots", checked: false },
      { text: "Extracted at least one golden lesson", checked: false },
      { text: "Pre-screened upcoming week catalysts", checked: false },
    ],
    keyLesson: "Consistent review compounds trading skill faster than 1,000 mindless hours staring at charts.",
  },
  FREEFORM: {
    title: (d) => `Trader's Diary • ${d}`,
    category: "FREEFORM",
    mood: "FOCUSED",
    session: "NEW_YORK",
    content: `Write freely. Brainstorm new strategies, reflect on market philosophy, track habits, or jot down ideas...`,
    checklist: [],
    keyLesson: "",
  },
};

export function JournalDiary({ user }: JournalDiaryProps) {
  const [activeTab, setActiveTab] = useState<"diary" | "lessons" | "tracker">("diary");
  const [notes, setNotes] = useState<JournalNote[]>([]);
  const [lessons, setLessons] = useState<JournalLesson[]>([]);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<JournalCategory | "ALL">("ALL");
  const [moodFilter, setMoodFilter] = useState<JournalMood | "ALL">("ALL");

  // Editable form state for active note
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<JournalCategory>("DAILY_PREP");
  const [mood, setMood] = useState<JournalMood>("FOCUSED");
  const [session, setSession] = useState<JournalSession>("NEW_YORK");
  const [tagsInput, setTagsInput] = useState("");
  const [content, setContent] = useState("");
  const [checklist, setChecklist] = useState<JournalChecklistItem[]>([]);
  const [newChecklistText, setNewChecklistText] = useState("");
  const [chartUrl, setChartUrl] = useState("");
  const [keyLesson, setKeyLesson] = useState("");
  const [rating, setRating] = useState<number>(8);
  const [isPinned, setIsPinned] = useState(false);
  const [entryDate, setEntryDate] = useState(new Date().toISOString().split("T")[0]);

  // Load notes and lessons
  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      const [notesData, lessonsData] = await Promise.all([
        api.getJournalNotes({ userId: user?.id }),
        api.getJournalLessons(user?.id),
      ]);
      setNotes(notesData || []);
      setLessons(lessonsData || []);

      // Auto-select first note if none selected
      if (notesData && notesData.length > 0 && !selectedNoteId) {
        setSelectedNoteId(notesData[0].id);
      }
    } catch (err) {
      console.error("[JournalDiary] Failed to load data:", err);
    } finally {
      setIsLoading(false);
    }
  }, [user?.id, selectedNoteId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Current selected note object
  const activeNote = useMemo(() => {
    return notes.find((n) => n.id === selectedNoteId) || null;
  }, [notes, selectedNoteId]);

  // Populate editor when activeNote changes
  useEffect(() => {
    if (activeNote) {
      setTitle(activeNote.title);
      setCategory(activeNote.category);
      setMood(activeNote.mood);
      setSession(activeNote.session);
      setTagsInput((activeNote.tags || []).join(", "));
      setContent(activeNote.content || "");
      setChecklist(activeNote.checklist || []);
      setChartUrl(activeNote.chartUrl || "");
      setKeyLesson(activeNote.keyLesson || "");
      setRating(activeNote.rating || 8);
      setIsPinned(activeNote.isPinned);
      setEntryDate(activeNote.entryDate || new Date().toISOString().split("T")[0]);
      setIsEditing(false);
    }
  }, [activeNote]);

  // Filtered notes in timeline
  const filteredNotes = useMemo(() => {
    return notes.filter((n) => {
      const matchCat = categoryFilter === "ALL" || n.category === categoryFilter;
      const matchMood = moodFilter === "ALL" || n.mood === moodFilter;
      const matchSearch =
        searchQuery.trim() === "" ||
        n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        n.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (n.keyLesson && n.keyLesson.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (n.tags && n.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase())));

      return matchCat && matchMood && matchSearch;
    });
  }, [notes, categoryFilter, moodFilter, searchQuery]);

  // Pinned commandments
  const pinnedNotes = useMemo(() => {
    return notes.filter((n) => n.isPinned);
  }, [notes]);

  // Start a new note from a template
  const handleStartNewNote = (tplKey: JournalCategory = "DAILY_PREP") => {
    const tpl = TEMPLATES[tplKey];
    const today = new Date().toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

    setSelectedNoteId(null);
    setTitle(tpl.title(today));
    setCategory(tpl.category);
    setMood(tpl.mood);
    setSession(tpl.session);
    setTagsInput("");
    setContent(tpl.content);
    setChecklist(tpl.checklist);
    setChartUrl("");
    setKeyLesson(tpl.keyLesson);
    setRating(8);
    setIsPinned(false);
    setEntryDate(new Date().toISOString().split("T")[0]);
    setIsEditing(true);
  };

  // Save or Update note
  const handleSaveNote = async () => {
    if (!title.trim()) {
      alert("Please give your journal entry a title.");
      return;
    }

    const tagsArray = tagsInput
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const payload: Partial<JournalNote> = {
      userId: user?.id,
      title: title.trim(),
      category,
      mood,
      session,
      tags: tagsArray,
      content,
      checklist,
      chartUrl: chartUrl.trim() || null,
      keyLesson: keyLesson.trim() || null,
      rating,
      isPinned,
      entryDate,
    };

    try {
      setIsSaving(true);
      if (selectedNoteId) {
        const updated = await api.updateJournalNote(selectedNoteId, payload);
        setNotes((prev) => prev.map((n) => (n.id === selectedNoteId ? updated : n)));
      } else {
        const created = await api.createJournalNote(payload);
        setNotes((prev) => [created, ...prev]);
        setSelectedNoteId(created.id);
      }
      setIsEditing(false);
      // Reload lessons in background
      const updatedLessons = await api.getJournalLessons(user?.id);
      setLessons(updatedLessons || []);
    } catch (err: any) {
      console.error("[JournalDiary] Save error:", err);
      alert(err.message || "Failed to save journal note.");
    } finally {
      setIsSaving(false);
    }
  };

  // Toggle Pin
  const handleTogglePin = async (noteId: string) => {
    try {
      const updated = await api.togglePinJournalNote(noteId, user?.id);
      setNotes((prev) => prev.map((n) => (n.id === noteId ? updated : n)));
      if (selectedNoteId === noteId) {
        setIsPinned(updated.isPinned);
      }
    } catch (err) {
      console.error("[JournalDiary] Pin toggle error:", err);
    }
  };

  // Delete note
  const handleDeleteNote = async (noteId: string) => {
    if (!window.confirm("Are you sure you want to delete this journal entry?")) return;
    try {
      await api.deleteJournalNote(noteId, user?.id);
      const remaining = notes.filter((n) => n.id !== noteId);
      setNotes(remaining);
      if (selectedNoteId === noteId) {
        setSelectedNoteId(remaining.length > 0 ? remaining[0].id : null);
      }
      const updatedLessons = await api.getJournalLessons(user?.id);
      setLessons(updatedLessons || []);
    } catch (err) {
      console.error("[JournalDiary] Delete error:", err);
    }
  };

  // Toggle checklist item in Reading or Edit mode
  const handleToggleChecklist = async (index: number) => {
    const updated = checklist.map((item, i) =>
      i === index ? { ...item, checked: !item.checked } : item
    );
    setChecklist(updated);

    // If currently viewing a saved note and not in full edit mode, save checklist state automatically
    if (selectedNoteId && !isEditing) {
      try {
        const saved = await api.updateJournalNote(selectedNoteId, { checklist: updated, userId: user?.id });
        setNotes((prev) => prev.map((n) => (n.id === selectedNoteId ? saved : n)));
      } catch (err) {
        console.error("[JournalDiary] Auto-save checklist failed:", err);
      }
    }
  };

  // Add rule to checklist
  const handleAddChecklistRule = (e: React.KeyboardEvent | React.MouseEvent) => {
    if ("key" in e && e.key !== "Enter") return;
    if (!newChecklistText.trim()) return;
    setChecklist((prev) => [...prev, { text: newChecklistText.trim(), checked: false }]);
    setNewChecklistText("");
  };

  // Remove checklist item
  const handleRemoveChecklistRule = (index: number) => {
    setChecklist((prev) => prev.filter((_, i) => i !== index));
  };

  // Seed sample starter playbook
  const handleSeedStarterEntries = async () => {
    try {
      setIsLoading(true);
      const samples: Partial<JournalNote>[] = [
        {
          userId: user?.id,
          title: "Pre-Market Gameplan: BTC 64k Sweep & Monday Lows",
          category: "DAILY_PREP",
          mood: "FOCUSED",
          session: "PRE_MARKET",
          tags: ["BTC", "KeyLevel", "Patience"],
          content: `### 🎯 Macro Context & Bias
- Equities showing strength after tech earnings; DXY flat.
- BTC swept the $63,800 Monday low during London session.
- Bias: Look for bullish reclamation of $64,200 VWAP.

### 🔑 Key Levels & Interest Zones
- Key Support: $63,800 (Prior sweep low)
- Invalidation / Stop: $63,200
- Target: $66,000 Daily resistance

### 📋 Today's Boundaries
- Max 2 trades today.
- No market orders — limit orders only on retests.`,
          checklist: [
            { text: "Checked economic calendar (No high impact data today)", checked: true },
            { text: "Marked 4H Key Level and VWAP", checked: true },
            { text: "Defined max risk <= 2% before entering", checked: true },
            { text: "Walked away after hitting trading target", checked: false },
          ],
          chartUrl: "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=1200&q=80",
          keyLesson: "When everyone is panicking on a sweep, wait for the reclaim candle close before taking action.",
          rating: 9,
          isPinned: true,
          entryDate: new Date().toISOString().split("T")[0],
        },
        {
          userId: user?.id,
          title: "Mid-Day Tilt Check: Caught Myself Bored in Consolidation",
          category: "PSYCHOLOGY",
          mood: "FOMO",
          session: "NEW_YORK",
          tags: ["Psychology", "TiltCheck", "Discipline"],
          content: `### 🌡️ Emotional State Check-In
- BTC was chopping in a $150 tight box between 11:00 AM and 1:00 PM.
- Felt the itch to click 'Buy' on 1m chart just to have action.
- Physical tell: Leaning too close into screen, tapping foot.

### 🛑 Intervention
- Recognized this is classic boredom gambling, not a trading edge.
- Closed TradingView, set alert at $64,500, and stepped outside for a 20-minute walk.`,
          checklist: [
            { text: "Caught myself before placing an impulsive order", checked: true },
            { text: "Walked away from screens for 15+ minutes", checked: true },
            { text: "Respected the no-trade zone", checked: true },
          ],
          chartUrl: null,
          keyLesson: "Boredom is the #1 account killer. The best traders are comfortable sitting in cash for hours.",
          rating: 10,
          isPinned: false,
          entryDate: new Date().toISOString().split("T")[0],
        },
        {
          userId: user?.id,
          title: "EOD Debrief: Followed Plan, Accepted Normal Stop Out",
          category: "WEEKLY_REVIEW",
          mood: "DISCIPLINED",
          session: "POST_MARKET",
          tags: ["Debrief", "DisciplineScore", "RiskManagement"],
          content: `### 🏆 Execution Summary
- Took 1 trade on ETH retest at $1,880. Stop loss was $1,860.
- Price swept lower and hit stop loss at -$80.
- Did not move stop, did not revenge trade.
- Sized correctly so the loss was negligible.

### 🎯 Score for the Day
- Execution Quality: 9/10
- Emotional Control: 10/10`,
          checklist: [
            { text: "Followed stop loss strictly", checked: true },
            { text: "Zero revenge clicks", checked: true },
            { text: "Logged reflections before ending day", checked: true },
          ],
          chartUrl: null,
          keyLesson: "Losing a trade while following your rules is a successful day. Never confuse an outcome with execution.",
          rating: 9,
          isPinned: false,
          entryDate: new Date().toISOString().split("T")[0],
        },
      ];

      for (const s of samples) {
        await api.createJournalNote(s);
      }
      await loadData();
    } catch (err) {
      console.error("[JournalDiary] Seed error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const activeMoodObj = MOODS.find((m) => m.id === mood) || MOODS[0];
  const activeCategoryObj = CATEGORIES.find((c) => c.id === category) || CATEGORIES[1];

  return (
    <div className="flex flex-col gap-5">
      {/* ── Top Bar: Pinned Commandments & Tab Switcher ─────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
        {/* Left: View Switcher */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab("diary")}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === "diary"
                ? "bg-indigo-500 text-white shadow-lg shadow-indigo-500/25"
                : "bg-slate-900/60 text-slate-400 hover:bg-white/[0.04] hover:text-white"
            }`}
          >
            <span>📔</span>
            <span>Trader's Daily Journal</span>
            <span className="rounded-full bg-white/20 px-1.5 py-0.2 text-[10px] font-bold">
              {notes.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("lessons")}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === "lessons"
                ? "bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/25"
                : "bg-slate-900/60 text-slate-400 hover:bg-white/[0.04] hover:text-white"
            }`}
          >
            <span>💡</span>
            <span>Trader's Lessons Bank</span>
            <span className="rounded-full bg-black/20 px-1.5 py-0.2 text-[10px] font-bold">
              {lessons.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("tracker")}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === "tracker"
                ? "bg-slate-800 text-white border border-white/[0.15] shadow-lg shadow-black/40"
                : "bg-slate-900/60 text-slate-400 hover:bg-white/[0.04] hover:text-white"
            }`}
          >
            <span>📊</span>
            <span>Execution Ledger</span>
          </button>
        </div>

        {/* Right: Quick Template Launcher */}
        <div className="flex items-center gap-2">
          <div className="group relative">
            <button className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 px-4 py-2 text-xs font-bold text-white shadow-lg shadow-indigo-500/20 hover:from-indigo-400 hover:to-purple-500 transition hover:scale-[1.02]">
              <span>+</span>
              <span>New Journal Entry</span>
              <span className="text-[10px]">▼</span>
            </button>

            {/* Dropdown Menu */}
            <div className="absolute right-0 top-full mt-1.5 hidden w-64 rounded-xl border border-white/[0.1] bg-slate-950/95 p-1.5 shadow-2xl backdrop-blur-xl group-hover:block z-50">
              <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Choose a Journal Template
              </div>
              {CATEGORIES.filter((c) => c.id !== "ALL").map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => handleStartNewNote(cat.id as JournalCategory)}
                  className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition hover:bg-white/[0.06]"
                >
                  <span className="text-base">{cat.icon}</span>
                  <div>
                    <div className="font-semibold text-white">{cat.label}</div>
                    <div className="text-[10px] text-slate-400">{cat.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Pinned Trading Commandments Bar ──────────────────────────────────── */}
      {pinnedNotes.length > 0 && (
        <div className="flex flex-col gap-2 rounded-2xl border border-amber-500/20 bg-amber-950/10 p-3.5 backdrop-blur-xl">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-amber-300">
            <span className="flex items-center gap-1.5">
              <span>📌</span> Pinned Trading Commandments & Golden Rules
            </span>
            <span className="text-[10px] text-amber-400/80 font-mono">
              {pinnedNotes.length} pinned
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 mt-1">
            {pinnedNotes.map((pn) => (
              <div
                key={pn.id}
                onClick={() => {
                  setSelectedNoteId(pn.id);
                  setActiveTab("diary");
                }}
                className="cursor-pointer rounded-xl border border-amber-500/30 bg-slate-950/60 p-2.5 transition hover:border-amber-400 hover:bg-slate-900/80"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-bold text-white truncate max-w-[200px]">
                    {pn.title}
                  </span>
                  <span className="text-[10px] font-mono text-amber-400/80">
                    {pn.entryDate}
                  </span>
                </div>
                {pn.keyLesson ? (
                  <p className="text-[11px] text-amber-200/90 line-clamp-2 italic font-medium">
                    "{pn.keyLesson}"
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-400 line-clamp-2">
                    {pn.content}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Main Workspace ──────────────────────────────────────────────────── */}
      {activeTab === "tracker" ? (
        <JournalPanel user={user} />
      ) : activeTab === "lessons" ? (
        /* ── Lessons Bank View ───────────────────────────────────────────────── */
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.08] bg-slate-950/60 p-4">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span>💡</span> Trader's Accumulated Wisdom & Lessons
              </h3>
              <p className="text-xs text-slate-400">
                Every hard-learned lesson extracted from past pre-market plans, debriefs, and tilt checks
              </p>
            </div>
            <div className="text-xs font-bold text-amber-400 bg-amber-500/10 border border-amber-500/30 px-3 py-1.5 rounded-lg">
              {lessons.length} Golden Lessons Cataloged
            </div>
          </div>

          {lessons.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.1] bg-slate-950/40 p-12 text-center">
              <div className="text-3xl mb-2">💡</div>
              <h4 className="text-sm font-bold text-white mb-1">No Key Lessons Cataloged Yet</h4>
              <p className="text-xs text-slate-400 max-w-sm mb-4">
                Whenever you write in your journal, add a note in the "Golden Lesson" box. It will automatically populate your wisdom playbook here!
              </p>
              <button
                onClick={() => handleStartNewNote("DAILY_PREP")}
                className="rounded-lg bg-indigo-500 px-4 py-2 text-xs font-bold text-white shadow"
              >
                + Write a Reflection
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {lessons.map((item) => (
                <div
                  key={item.id}
                  onClick={() => {
                    setSelectedNoteId(item.id);
                    setActiveTab("diary");
                  }}
                  className="cursor-pointer group relative rounded-2xl border border-white/[0.08] bg-slate-950/70 p-5 shadow-xl backdrop-blur-xl transition hover:border-amber-500/40 hover:bg-slate-900/60 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2.5">
                      <span className="font-semibold text-indigo-300">
                        {item.category.replace("_", " ")}
                      </span>
                      <span className="font-mono text-slate-500">{item.entryDate}</span>
                    </div>

                    <div className="relative mb-3 pl-3.5 border-l-2 border-amber-400">
                      <p className="text-sm font-semibold text-white leading-relaxed italic">
                        "{item.keyLesson}"
                      </p>
                    </div>

                    <div className="text-xs text-slate-400 line-clamp-1">
                      From: <span className="text-slate-200 font-medium">{item.title}</span>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-white/[0.05] flex items-center justify-between text-[10px] text-slate-500">
                    <span>Execution: {item.rating}/10</span>
                    <span className="text-indigo-400 group-hover:text-indigo-300 transition font-medium">
                      Open in Journal →
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* ── Dual-Pane Diary View ────────────────────────────────────────────── */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[680px]">
          {/* ── Left Pane: Timeline & Notes Navigator (4 Cols) ────────────────── */}
          <div className="lg:col-span-4 flex flex-col rounded-2xl border border-white/[0.08] bg-slate-950/70 shadow-2xl backdrop-blur-xl overflow-hidden">
            {/* Search and Category Filters */}
            <div className="border-b border-white/[0.08] p-3 space-y-2.5 bg-slate-900/40">
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search entries, thoughts, #tags..."
                  className="w-full rounded-lg border border-white/[0.08] bg-slate-950/80 pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-indigo-400 focus:outline-none"
                />
                <span className="absolute left-2.5 top-2 text-xs text-slate-500">🔍</span>
              </div>

              {/* Category pill scroller */}
              <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-none">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                      categoryFilter === cat.id
                        ? "bg-indigo-500 text-white"
                        : "bg-white/[0.04] text-slate-400 hover:bg-white/[0.08] hover:text-white"
                    }`}
                  >
                    <span className="mr-1">{cat.icon}</span>
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Note Cards List */}
            <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
              {isLoading ? (
                <div className="flex h-48 items-center justify-center">
                  <div className="h-6 w-6 animate-spin rounded-full border-2 border-indigo-400 border-t-transparent" />
                </div>
              ) : filteredNotes.length === 0 ? (
                <div className="py-12 text-center text-slate-500 px-4">
                  <span className="text-2xl block mb-2">📓</span>
                  <p className="text-xs font-semibold text-slate-400 mb-1">
                    {notes.length === 0 ? "Your Journal is Empty" : "No Matching Entries"}
                  </p>
                  <p className="text-[11px] text-slate-500 mb-3">
                    {notes.length === 0
                      ? "Start journaling your market thoughts or click below to populate a starter playbook."
                      : "Try clearing your search or category filter."}
                  </p>
                  {notes.length === 0 && (
                    <button
                      onClick={handleSeedStarterEntries}
                      className="rounded-lg bg-indigo-500/20 border border-indigo-500/30 px-3 py-1.5 text-xs font-bold text-indigo-300 hover:bg-indigo-500/30 transition"
                    >
                      ⚡ Populate Starter Playbook
                    </button>
                  )}
                </div>
              ) : (
                filteredNotes.map((note) => {
                  const isSelected = selectedNoteId === note.id;
                  const catObj = CATEGORIES.find((c) => c.id === note.category) || CATEGORIES[1];
                  const moodObj = MOODS.find((m) => m.id === note.mood) || MOODS[0];
                  const checkedCount = (note.checklist || []).filter((c) => c.checked).length;
                  const totalRules = (note.checklist || []).length;

                  return (
                    <div
                      key={note.id}
                      onClick={() => {
                        setSelectedNoteId(note.id);
                        setIsEditing(false);
                      }}
                      className={`cursor-pointer rounded-xl p-3 border transition text-left flex flex-col gap-1.5 ${
                        isSelected
                          ? "border-indigo-500/60 bg-indigo-950/25 shadow-lg shadow-indigo-500/10"
                          : "border-white/[0.05] bg-slate-900/30 hover:border-white/[0.12] hover:bg-slate-900/60"
                      }`}
                    >
                      {/* Top Header */}
                      <div className="flex items-center justify-between text-[10px] text-slate-400">
                        <div className="flex items-center gap-1.5">
                          {note.isPinned && <span className="text-amber-400 font-bold">📌</span>}
                          <span className="font-mono text-slate-400">{note.entryDate}</span>
                          <span>•</span>
                          <span className="font-semibold text-indigo-300">
                            {catObj.icon} {catObj.label}
                          </span>
                        </div>
                        <span title={moodObj.label}>{moodObj.icon}</span>
                      </div>

                      {/* Title */}
                      <h4
                        className={`text-xs font-bold line-clamp-1 ${
                          isSelected ? "text-white" : "text-slate-200"
                        }`}
                      >
                        {note.title}
                      </h4>

                      {/* Preview Snippet */}
                      <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                        {note.content.replace(/###/g, "").replace(/\n/g, " ").slice(0, 100)}
                      </p>

                      {/* Footer Badge / Checklist meter */}
                      <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-white/[0.03]">
                        {totalRules > 0 ? (
                          <span className="font-mono text-slate-400">
                            ✓ {checkedCount}/{totalRules} rules obeyed
                          </span>
                        ) : (
                          <span>Rating: {note.rating}/10</span>
                        )}
                        {note.chartUrl && (
                          <span className="text-indigo-400 flex items-center gap-1 font-medium">
                            <span>📸</span> Chart Attached
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* ── Right Pane: Active Journal Canvas (8 Cols) ───────────────────── */}
          <div className="lg:col-span-8 flex flex-col rounded-2xl border border-white/[0.08] bg-slate-950/70 shadow-2xl backdrop-blur-xl overflow-hidden">
            {isEditing || !activeNote ? (
              /* ── Editor Mode ───────────────────────────────────────────────── */
              <div className="flex-1 flex flex-col p-5 overflow-y-auto space-y-5">
                {/* Editor Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">✍️</span>
                    <div>
                      <h3 className="text-sm font-bold text-white">
                        {selectedNoteId ? "Edit Journal Entry" : "New Journal Entry"}
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Capture your market observations, state of mind & rules for this session
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {selectedNoteId && (
                      <button
                        type="button"
                        onClick={() => setIsEditing(false)}
                        className="rounded-lg border border-white/[0.1] px-3 py-1.5 text-xs font-semibold text-slate-400 hover:text-white transition"
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleSaveNote}
                      disabled={isSaving}
                      className="rounded-lg bg-gradient-to-r from-indigo-500 to-purple-600 px-4 py-1.5 text-xs font-bold text-white shadow-lg shadow-indigo-500/25 hover:from-indigo-400 hover:to-purple-500 transition disabled:opacity-50"
                    >
                      {isSaving ? "Saving..." : selectedNoteId ? "Save Changes" : "Create Entry"}
                    </button>
                  </div>
                </div>

                {/* Title */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Entry Title
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Pre-Market Plan: BTC 64k Key Sweep..."
                    className="w-full rounded-xl border border-white/[0.1] bg-slate-900/80 px-4 py-2 text-sm font-bold text-white placeholder-slate-500 focus:border-indigo-400 focus:outline-none"
                  />
                </div>

                {/* Metadata Row: Category, Session, Date */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Journal Category
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as JournalCategory)}
                      className="w-full rounded-lg border border-white/[0.1] bg-slate-900 px-3 py-1.5 text-xs text-white focus:border-indigo-400 focus:outline-none"
                    >
                      {CATEGORIES.filter((c) => c.id !== "ALL").map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.icon} {c.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Market Session
                    </label>
                    <select
                      value={session}
                      onChange={(e) => setSession(e.target.value as JournalSession)}
                      className="w-full rounded-lg border border-white/[0.1] bg-slate-900 px-3 py-1.5 text-xs text-white focus:border-indigo-400 focus:outline-none"
                    >
                      {SESSIONS.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Date
                    </label>
                    <input
                      type="date"
                      value={entryDate}
                      onChange={(e) => setEntryDate(e.target.value)}
                      className="w-full rounded-lg border border-white/[0.1] bg-slate-900 px-3 py-1.5 text-xs text-white focus:border-indigo-400 focus:outline-none font-mono"
                    >
                    </input>
                  </div>
                </div>

                {/* Mood / Mindset Selector */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">
                    How is your mind feeling right now?
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {MOODS.map((m) => {
                      const isSelected = mood === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setMood(m.id)}
                          className={`flex items-center gap-2 rounded-xl p-2 text-left text-xs font-semibold border transition ${
                            isSelected
                              ? m.color
                              : "border-white/[0.06] bg-slate-900/40 text-slate-400 hover:bg-white/[0.04]"
                          }`}
                        >
                          <span className="text-base">{m.icon}</span>
                          <span className="truncate">{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Interactive Discipline Checklist Editor */}
                <div className="rounded-xl border border-white/[0.08] bg-slate-900/40 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      <span>📋</span> Session Rules & Discipline Checklist
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Check off your rules as you execute
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {checklist.map((item, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between gap-2 rounded-lg bg-slate-950/60 px-3 py-1.5 border border-white/[0.05]"
                      >
                        <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer flex-1">
                          <input
                            type="checkbox"
                            checked={item.checked}
                            onChange={() => handleToggleChecklist(index)}
                            className="rounded border-white/20 bg-slate-900 text-indigo-500 focus:ring-0 cursor-pointer"
                          />
                          <span className={item.checked ? "line-through text-slate-500" : ""}>
                            {item.text}
                          </span>
                        </label>
                        <button
                          type="button"
                          onClick={() => handleRemoveChecklistRule(index)}
                          className="text-slate-500 hover:text-rose-400 text-xs p-0.5"
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Add rule input */}
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={newChecklistText}
                      onChange={(e) => setNewChecklistText(e.target.value)}
                      onKeyDown={handleAddChecklistRule}
                      placeholder="Add a personal rule for today (e.g. Wait for 15m candle close)..."
                      className="flex-1 rounded-lg border border-white/[0.08] bg-slate-950 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-indigo-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddChecklistRule}
                      className="rounded-lg bg-indigo-500/20 border border-indigo-500/30 px-3 py-1.5 text-xs font-semibold text-indigo-300 hover:bg-indigo-500/30 transition"
                    >
                      Add Rule
                    </button>
                  </div>
                </div>

                {/* Main Written Content */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Journal Thoughts & Market Reflection
                  </label>
                  <textarea
                    rows={8}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="Write your market observations, plan, execution thoughts, or what you felt during the session..."
                    className="w-full rounded-xl border border-white/[0.08] bg-slate-900/80 p-3.5 text-xs text-white placeholder-slate-500 leading-relaxed font-sans focus:border-indigo-400 focus:outline-none"
                  />
                </div>

                {/* Golden Lesson Box */}
                <div className="rounded-xl border border-amber-500/30 bg-amber-950/15 p-3.5">
                  <label className="block text-xs font-bold text-amber-300 mb-1 flex items-center gap-1.5">
                    <span>💡</span> Golden Lesson for Future Self
                  </label>
                  <p className="text-[11px] text-amber-200/70 mb-2">
                    What is the #1 takeaway from today? This will be saved to your personal Lessons Bank.
                  </p>
                  <input
                    type="text"
                    value={keyLesson}
                    onChange={(e) => setKeyLesson(e.target.value)}
                    placeholder="e.g. Never short into major HTF support without confirmed breakdown..."
                    className="w-full rounded-lg border border-amber-500/30 bg-slate-950 px-3.5 py-2 text-xs font-semibold text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                {/* Chart Markup URL & Tags */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Chart Markup Screenshot / Image URL
                    </label>
                    <input
                      type="url"
                      value={chartUrl}
                      onChange={(e) => setChartUrl(e.target.value)}
                      placeholder="https://tradingview.com/x/... or image link"
                      className="w-full rounded-lg border border-white/[0.08] bg-slate-900 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-indigo-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Tags (comma separated)
                    </label>
                    <input
                      type="text"
                      value={tagsInput}
                      onChange={(e) => setTagsInput(e.target.value)}
                      placeholder="BTC, KeyLevel, Patience, FOMO"
                      className="w-full rounded-lg border border-white/[0.08] bg-slate-900 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-indigo-400 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Pinned & Rating Footer */}
                <div className="flex items-center justify-between pt-2 border-t border-white/[0.06]">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isPinned}
                      onChange={(e) => setIsPinned(e.target.checked)}
                      className="rounded border-white/20 bg-slate-900 text-amber-500 focus:ring-0 cursor-pointer"
                    />
                    <span>📌 Pin to Golden Commandments</span>
                  </label>

                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
                    <span>Execution Grade:</span>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={rating}
                      onChange={(e) => setRating(parseInt(e.target.value, 10))}
                      className="w-14 rounded border border-white/[0.1] bg-slate-900 px-2 py-1 text-center font-mono font-bold text-white text-xs"
                    />
                    <span>/ 10</span>
                  </div>
                </div>
              </div>
            ) : (
              /* ── Reading Canvas Mode ───────────────────────────────────────── */
              <div className="flex-1 flex flex-col p-6 overflow-y-auto space-y-5">
                {/* Canvas Top Controls */}
                <div className="flex items-start justify-between border-b border-white/[0.08] pb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="font-mono text-xs text-slate-400">{activeNote.entryDate}</span>
                      <span>•</span>
                      <span className="rounded bg-indigo-500/10 border border-indigo-500/20 px-2 py-0.5 text-[10px] font-bold text-indigo-300">
                        {activeCategoryObj.icon} {activeCategoryObj.label}
                      </span>
                      <span className="rounded bg-white/[0.05] border border-white/[0.08] px-2 py-0.5 text-[10px] font-medium text-slate-300">
                        {activeNote.session.replace("_", " ")}
                      </span>
                    </div>
                    <h2 className="text-xl font-black text-white tracking-wide">
                      {activeNote.title}
                    </h2>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleTogglePin(activeNote.id)}
                      className={`rounded-lg p-2 text-xs font-bold transition border ${
                        activeNote.isPinned
                          ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                          : "bg-white/[0.04] text-slate-400 border-white/[0.06] hover:text-white"
                      }`}
                      title={activeNote.isPinned ? "Unpin entry" : "Pin entry to top"}
                    >
                      📌 {activeNote.isPinned ? "Pinned" : "Pin"}
                    </button>
                    <button
                      onClick={() => setIsEditing(true)}
                      className="rounded-lg bg-indigo-500/20 border border-indigo-500/40 px-3 py-1.5 text-xs font-bold text-indigo-300 hover:bg-indigo-500/30 transition flex items-center gap-1"
                    >
                      <span>✏️</span> Edit
                    </button>
                    <button
                      onClick={() => handleDeleteNote(activeNote.id)}
                      className="rounded-lg bg-rose-500/10 border border-rose-500/20 p-2 text-xs text-rose-300 hover:bg-rose-500/20 transition"
                      title="Delete entry"
                    >
                      🗑️
                    </button>
                  </div>
                </div>

                {/* Mindset & Execution Quality Badges */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold ${activeMoodObj.color}`}>
                    <span className="text-base">{activeMoodObj.icon}</span>
                    <span>Mindset: {activeMoodObj.label}</span>
                  </div>

                  <div className="rounded-xl border border-white/[0.08] bg-slate-900/60 px-3 py-1.5 text-xs font-bold text-slate-300">
                    Execution Score: <span className="font-mono text-white">{activeNote.rating} / 10</span>
                  </div>

                  {activeNote.tags && activeNote.tags.length > 0 && (
                    <div className="flex items-center gap-1">
                      {activeNote.tags.map((t, i) => (
                        <span
                          key={i}
                          className="rounded-md bg-white/[0.04] border border-white/[0.06] px-2 py-0.5 text-[10px] font-medium text-slate-400"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Interactive Discipline Checklist Card */}
                {activeNote.checklist && activeNote.checklist.length > 0 && (
                  <div className="rounded-2xl border border-white/[0.08] bg-slate-900/40 p-4 space-y-3">
                    <div className="flex items-center justify-between text-xs font-bold text-white">
                      <span className="flex items-center gap-1.5">
                        <span>📋</span> Session Discipline Checklist
                      </span>
                      <span className="text-[11px] font-mono text-indigo-400 font-bold">
                        {activeNote.checklist.filter((c) => c.checked).length} of {activeNote.checklist.length} Obeyed
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {activeNote.checklist.map((item, idx) => (
                        <div
                          key={idx}
                          onClick={() => handleToggleChecklist(idx)}
                          className={`flex items-center gap-2.5 rounded-lg px-3 py-2 cursor-pointer transition border ${
                            item.checked
                              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-200"
                              : "bg-slate-950/60 border-white/[0.05] text-slate-300 hover:bg-slate-900"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={item.checked}
                            onChange={() => handleToggleChecklist(idx)}
                            className="rounded border-white/20 bg-slate-900 text-emerald-400 focus:ring-0 cursor-pointer"
                          />
                          <span className={`text-xs font-medium ${item.checked ? "line-through text-slate-400" : ""}`}>
                            {item.text}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Main Written Reflection */}
                <div className="prose prose-invert max-w-none text-xs leading-relaxed text-slate-300 bg-slate-900/25 p-5 rounded-2xl border border-white/[0.04] whitespace-pre-wrap font-sans">
                  {activeNote.content}
                </div>

                {/* Golden Lesson Box */}
                {activeNote.keyLesson && (
                  <div className="rounded-2xl border border-amber-500/40 bg-amber-950/20 p-4 relative overflow-hidden">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-300 mb-1.5">
                      <span>💡</span> Golden Lesson for Future Self
                    </div>
                    <p className="text-sm font-semibold text-amber-100 italic leading-relaxed">
                      "{activeNote.keyLesson}"
                    </p>
                  </div>
                )}

                {/* Chart Markup Preview */}
                {activeNote.chartUrl && (
                  <div className="rounded-2xl border border-white/[0.08] bg-slate-900/40 p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-white">
                      <span className="flex items-center gap-1.5">
                        <span>📸</span> Attached Chart Markup
                      </span>
                      <a
                        href={activeNote.chartUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[11px] text-indigo-400 hover:text-indigo-300 transition"
                      >
                        Open Full Size ↗
                      </a>
                    </div>
                    <div className="relative overflow-hidden rounded-xl border border-white/[0.06] bg-slate-950 max-h-[380px] flex items-center justify-center">
                      <img
                        src={activeNote.chartUrl}
                        alt="Trade Chart Markup"
                        className="w-full h-auto object-cover rounded-xl"
                        onError={(e) => {
                          (e.target as HTMLElement).style.display = "none";
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
