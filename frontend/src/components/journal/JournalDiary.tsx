// ============================================================================
// SENTIO TRADE — TRADER'S JOURNAL & NOTEBOOK
// Minimalist, distraction-free trading diary, session prep, and discipline checklists
// ============================================================================

"use client";

import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { api } from "@/lib/api";
import type {
  JournalNote,
  JournalCategory,
  JournalMood,
  JournalSession,
  JournalChecklistItem,
} from "@/lib/types";

interface JournalDiaryProps {
  user: any;
}

const CATEGORIES: { id: JournalCategory | "ALL"; label: string }[] = [
  { id: "ALL", label: "All" },
  { id: "DAILY_PREP", label: "Pre-Market" },
  { id: "SESSION_NOTES", label: "Session" },
  { id: "TRADE_REFLECT", label: "Trade Review" },
  { id: "PSYCHOLOGY", label: "Mindset" },
  { id: "WEEKLY_REVIEW", label: "Weekly Debrief" },
  { id: "FREEFORM", label: "Notes" },
];


const formatEntryDate = (dateStr: string) => {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    const d = new Date(year, month, day);
    return d.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  }
  return dateStr;
};

const TEMPLATES: Record<
  JournalCategory,
  {
    title: (dateStr: string) => string;
    category: JournalCategory;
    session: JournalSession;
    content: string;
    checklist: JournalChecklistItem[];
    keyLesson: string;
  }
> = {
  DAILY_PREP: {
    title: (d) => `Pre-Market Plan • ${d}`,
    category: "DAILY_PREP",
    session: "PRE_MARKET",
    content: "",
    checklist: [
      { text: "Checked economic calendar for high-impact news", checked: false },
      { text: "Marked structural support and resistance levels", checked: false },
      { text: "Defined stop loss and max risk before entering", checked: false },
      { text: "Committed to wait for setups to come to me", checked: false },
    ],
    keyLesson: "",
  },
  SESSION_NOTES: {
    title: (d) => `Session Notes • ${d}`,
    category: "SESSION_NOTES",
    session: "NEW_YORK",
    content: "",
    checklist: [
      { text: "Avoided entering on lower-timeframe noise", checked: false },
      { text: "Waited for candle close confirmation", checked: false },
      { text: "Maintained patience during choppy price action", checked: false },
    ],
    keyLesson: "",
  },
  TRADE_REFLECT: {
    title: (d) => `Trade Review • ${d}`,
    category: "TRADE_REFLECT",
    session: "NEW_YORK",
    content: "",
    checklist: [
      { text: "Risked predefined amount (<= 2%)", checked: false },
      { text: "Set stop loss immediately upon entry", checked: false },
      { text: "Did not move stop loss wider", checked: false },
      { text: "Followed target exit strategy without panic", checked: false },
    ],
    keyLesson: "",
  },
  PSYCHOLOGY: {
    title: (d) => `Mindset Check • ${d}`,
    category: "PSYCHOLOGY",
    session: "NEW_YORK",
    content: "",
    checklist: [
      { text: "Identified emotional impulse before clicking order", checked: false },
      { text: "Took a 15-minute break away from screens", checked: false },
      { text: "Zero revenge or boredom trades taken", checked: false },
      { text: "Accepted that losses are simply business expenses", checked: false },
    ],
    keyLesson: "",
  },
  WEEKLY_REVIEW: {
    title: (d) => `Weekly Debrief • ${d}`,
    category: "WEEKLY_REVIEW",
    session: "POST_MARKET",
    content: "",
    checklist: [
      { text: "Reviewed all journaled entries and charts", checked: false },
      { text: "Documented the primary lesson from this week", checked: false },
      { text: "Previewed upcoming macroeconomic events", checked: false },
      { text: "Calculated weekly rule adherence percentage", checked: false },
    ],
    keyLesson: "",
  },
  FREEFORM: {
    title: (d) => `Notes • ${d}`,
    category: "FREEFORM",
    session: "NEW_YORK",
    content: "",
    checklist: [
      { text: "Reviewed daily trading rules and principles", checked: false },
    ],
    keyLesson: "",
  },
};

export function JournalDiary({ user }: JournalDiaryProps) {
  const [notes, setNotes] = useState<JournalNote[]>([]);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const isCreatingNewRef = useRef(false);
  isCreatingNewRef.current = isCreatingNew;
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<JournalCategory | "ALL">("ALL");
  const [showTemplateDropdown, setShowTemplateDropdown] = useState(false);

  // Editable form state
  const initialDateStr = useMemo(() => new Date().toISOString().split("T")[0], []);
  const initialFormattedDate = useMemo(() => formatEntryDate(initialDateStr), [initialDateStr]);

  const [title, setTitle] = useState(() => TEMPLATES.DAILY_PREP.title(initialFormattedDate));
  const [category, setCategory] = useState<JournalCategory>("DAILY_PREP");
  const [session, setSession] = useState<JournalSession>(TEMPLATES.DAILY_PREP.session);
  const [content, setContent] = useState("");
  const [checklist, setChecklist] = useState<JournalChecklistItem[]>(() =>
    TEMPLATES.DAILY_PREP.checklist.map((c) => ({ ...c, checked: false }))
  );
  const [newChecklistText, setNewChecklistText] = useState("");
  const [chartUrl, setChartUrl] = useState("");
  const [keyLesson, setKeyLesson] = useState("");
  const [entryDate, setEntryDate] = useState(initialDateStr);

  // Load notes
  const loadNotes = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await api.getJournalNotes({ userId: user?.id });
      setNotes(data || []);

      setSelectedNoteId((curr) => {
        // If the user is currently writing a brand-new entry, don't force select an existing note
        if (isCreatingNewRef.current) {
          return null;
        }
        // If previously selected note still exists in the fetched list, keep it
        if (curr && (data || []).some((n) => n.id === curr)) {
          return curr;
        }
        return data && data.length > 0 ? data[0].id : null;
      });
    } catch (err) {
      console.error("[JournalDiary] Failed to load notes:", err);
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadNotes();
  }, [loadNotes]);

  // Selected note
  const activeNote = useMemo(() => {
    return notes.find((n) => n.id === selectedNoteId) || null;
  }, [notes, selectedNoteId]);

  // Populate editor when active note changes (only when not drafting a new entry)
  useEffect(() => {
    if (activeNote && !isCreatingNew) {
      setTitle(activeNote.title);
      setCategory(activeNote.category);
      setSession(activeNote.session);
      setContent(activeNote.content || "");
      setChecklist(activeNote.checklist || []);
      setChartUrl(activeNote.chartUrl || "");
      setKeyLesson(activeNote.keyLesson || "");
      setEntryDate(activeNote.entryDate || new Date().toISOString().split("T")[0]);
      setIsEditing(false);
    }
  }, [activeNote, isCreatingNew]);

  // Filtered notes list
  const filteredNotes = useMemo(() => {
    return notes.filter((n) => {
      const matchCat = categoryFilter === "ALL" || n.category === categoryFilter;
      const query = searchQuery.trim().toLowerCase();
      const matchSearch =
        query === "" ||
        n.title.toLowerCase().includes(query) ||
        n.content.toLowerCase().includes(query) ||
        (n.keyLesson && n.keyLesson.toLowerCase().includes(query));

      return matchCat && matchSearch;
    });
  }, [notes, categoryFilter, searchQuery]);

  // Handle category change from dropdown (switches template checklist, session & default title)
  const handleCategoryChange = (newCat: JournalCategory) => {
    setCategory(newCat);
    const tpl = TEMPLATES[newCat];
    if (!tpl) return;

    setSession(tpl.session);
    setChecklist(tpl.checklist.map((c) => ({ ...c, checked: false })));

    const formatted = formatEntryDate(entryDate);
    const isDefaultOrEmptyTitle =
      !title.trim() ||
      Object.values(TEMPLATES).some((t) => {
        const prefix = t.title("").split("•")[0].trim().toLowerCase();
        return title.toLowerCase().startsWith(prefix);
      });

    if (isDefaultOrEmptyTitle) {
      setTitle(tpl.title(formatted));
    }
  };

  // Handle date change in form
  const handleDateChange = (newDateStr: string) => {
    setEntryDate(newDateStr);
    const tpl = TEMPLATES[category];
    if (tpl) {
      const formatted = formatEntryDate(newDateStr);
      const isDefaultOrEmptyTitle =
        !title.trim() ||
        Object.values(TEMPLATES).some((t) => {
          const prefix = t.title("").split("•")[0].trim().toLowerCase();
          return title.toLowerCase().startsWith(prefix);
        });
      if (isDefaultOrEmptyTitle) {
        setTitle(tpl.title(formatted));
      }
    }
  };

  // Start new entry with template
  const handleStartNewNote = (tplKey: JournalCategory = "DAILY_PREP") => {
    const tpl = TEMPLATES[tplKey] || TEMPLATES.DAILY_PREP;
    const todayStr = new Date().toISOString().split("T")[0];
    const formattedToday = formatEntryDate(todayStr);

    setIsCreatingNew(true);
    setSelectedNoteId(null);
    setTitle(tpl.title(formattedToday));
    setCategory(tpl.category);
    setSession(tpl.session);
    setContent("");
    setChecklist(tpl.checklist.map((c) => ({ ...c, checked: false })));
    setChartUrl("");
    setKeyLesson("");
    setEntryDate(todayStr);
    setIsEditing(true);
    setShowTemplateDropdown(false);
  };

  // Cancel editing or drafting
  const handleCancel = () => {
    setIsCreatingNew(false);
    setIsEditing(false);
    if (!selectedNoteId && notes.length > 0) {
      setSelectedNoteId(notes[0].id);
    }
  };

  // Save entry
  const handleSaveNote = async () => {
    if (!title.trim()) {
      alert("Please enter a title for your journal entry.");
      return;
    }

    const payload: Partial<JournalNote> = {
      userId: user?.id,
      title: title.trim(),
      category,
      mood: "FOCUSED",
      session,
      tags: [],
      content,
      checklist,
      chartUrl: chartUrl.trim() || null,
      keyLesson: keyLesson.trim() || null,
      rating: 8,
      isPinned: false,
      entryDate,
    };

    try {
      setIsSaving(true);
      if (selectedNoteId && !isCreatingNew) {
        const updated = await api.updateJournalNote(selectedNoteId, payload);
        setNotes((prev) => prev.map((n) => (n.id === selectedNoteId ? updated : n)));
        setIsEditing(false);
      } else {
        const created = await api.createJournalNote(payload);
        setNotes((prev) => [created, ...prev]);
        setSelectedNoteId(created.id);
        setIsCreatingNew(false);
        setIsEditing(false);
      }
    } catch (err: any) {
      console.error("[JournalDiary] Save error:", err);
      alert(err.message || "Failed to save journal entry.");
    } finally {
      setIsSaving(false);
    }
  };

  // Delete entry
  const handleDeleteNote = async (noteId: string) => {
    if (!window.confirm("Delete this journal entry?")) return;
    try {
      await api.deleteJournalNote(noteId, user?.id);
      const remaining = notes.filter((n) => n.id !== noteId);
      setNotes(remaining);
      if (selectedNoteId === noteId) {
        setIsCreatingNew(false);
        setSelectedNoteId(remaining.length > 0 ? remaining[0].id : null);
        setIsEditing(false);
      }
    } catch (err) {
      console.error("[JournalDiary] Delete error:", err);
    }
  };

  // Toggle checklist item
  const handleToggleChecklist = async (index: number) => {
    const updated = checklist.map((item, i) =>
      i === index ? { ...item, checked: !item.checked } : item
    );
    setChecklist(updated);

    if (selectedNoteId && !isEditing && !isCreatingNew) {
      try {
        const saved = await api.updateJournalNote(selectedNoteId, {
          checklist: updated,
          userId: user?.id,
        });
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

  const getCategoryLabel = (cat: JournalCategory) => {
    const found = CATEGORIES.find((c) => c.id === cat);
    return found ? found.label : cat;
  };


  return (
    <div className="flex flex-col gap-4">
      {/* ── Top Bar: Filter Pills, Search, New Entry ──────────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-3.5">
        {/* Category Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setCategoryFilter(cat.id)}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                categoryFilter === cat.id
                  ? "bg-white/[0.12] text-white font-semibold"
                  : "text-slate-400 hover:text-white hover:bg-white/[0.04]"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Search & Actions */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search notes..."
              className="w-44 sm:w-56 rounded-lg border border-white/[0.08] bg-slate-900/80 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-indigo-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-2 text-[10px] text-slate-500 hover:text-white"
              >
                ✕
              </button>
            )}
          </div>

          {/* Split button: Instant 1-click "+ New Entry" + template chooser dropdown */}
          <div className="relative inline-flex rounded-lg shadow-sm">
            <button
              type="button"
              onClick={() => handleStartNewNote("DAILY_PREP")}
              className="flex items-center gap-1.5 rounded-l-lg bg-indigo-600 hover:bg-indigo-500 px-3.5 py-1.5 text-xs font-semibold text-white transition active:bg-indigo-700"
            >
              <span>+ New Entry</span>
            </button>
            <button
              type="button"
              onClick={() => setShowTemplateDropdown((prev) => !prev)}
              className="flex items-center justify-center rounded-r-lg border-l border-indigo-700/60 bg-indigo-600 hover:bg-indigo-500 px-2 py-1.5 text-xs text-white transition hover:bg-indigo-500/90"
              title="Select Template"
              aria-label="Select Template"
            >
              <span className="text-[9px]">▼</span>
            </button>

            {showTemplateDropdown && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowTemplateDropdown(false)}
                />
                <div className="absolute right-0 top-full mt-1.5 w-52 rounded-xl border border-white/[0.1] bg-slate-900 p-1 shadow-xl z-50">
                  <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Templates
                  </div>
                  {CATEGORIES.filter((c) => c.id !== "ALL").map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => handleStartNewNote(cat.id as JournalCategory)}
                      className="w-full rounded-lg px-2.5 py-1.5 text-left text-xs text-slate-200 hover:bg-white/[0.06] hover:text-white transition flex items-center justify-between"
                    >
                      <span>{cat.label}</span>
                      {cat.id === "DAILY_PREP" && (
                        <span className="text-[10px] text-indigo-400 font-mono">Default</span>
                      )}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ── Dual-Pane Layout ────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[640px]">
        {/* ── Left Sidebar: Notes List (4 Cols) ─────────────────────────────── */}
        <div className="lg:col-span-4 flex flex-col rounded-xl border border-white/[0.08] bg-slate-900/40 overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-2.5 text-xs font-semibold text-slate-400">
            <div className="flex items-center gap-2">
              <span>Entries</span>
              <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] text-slate-400">
                {filteredNotes.length}
              </span>
            </div>
            <button
              type="button"
              onClick={() => handleStartNewNote("DAILY_PREP")}
              className="flex items-center gap-1 rounded bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-400 hover:text-indigo-300 px-2 py-0.5 text-[11px] font-medium transition"
              title="Create new entry"
            >
              <span>+ New</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {isCreatingNew && (
              <div className="rounded-lg p-3 bg-indigo-500/10 border border-indigo-500/30 text-white">
                <div className="flex items-center justify-between text-[10px] text-indigo-300">
                  <span className="font-mono">{entryDate}</span>
                  <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-200">
                    Draft
                  </span>
                </div>
                <h4 className="text-xs font-semibold text-white mt-1 line-clamp-1">
                  {title || "Untitled Draft"}
                </h4>
                <p className="text-[10px] text-slate-400 mt-0.5">Editing new entry...</p>
              </div>
            )}

            {isLoading ? (
              <div className="flex h-40 items-center justify-center">
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-slate-400 border-t-transparent" />
              </div>
            ) : filteredNotes.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center px-4">
                <p className="text-xs font-medium text-slate-300 mb-1">
                  {notes.length === 0 ? "No journal entries yet" : "No matching entries"}
                </p>
                <p className="text-[11px] text-slate-500 mb-3 max-w-[220px]">
                  {notes.length === 0
                    ? "Start writing your pre-market plans, execution debriefs, or reflections."
                    : "Try clearing your search filter."}
                </p>
                {notes.length === 0 && (
                  <button
                    onClick={() => handleStartNewNote("DAILY_PREP")}
                    className="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3 py-1.5 text-xs font-medium text-white transition"
                  >
                    + New Entry
                  </button>
                )}
              </div>
            ) : (
              filteredNotes.map((note) => {
                const isSelected = selectedNoteId === note.id && !isEditing;
                const totalRules = (note.checklist || []).length;
                const checkedRules = (note.checklist || []).filter((c) => c.checked).length;

                return (
                  <div
                    key={note.id}
                    onClick={() => {
                      setIsCreatingNew(false);
                      setSelectedNoteId(note.id);
                      setIsEditing(false);
                    }}
                    className={`cursor-pointer rounded-lg p-3 transition text-left flex flex-col gap-1 border ${
                      isSelected
                        ? "bg-white/[0.06] border-white/[0.15] text-white"
                        : "border-transparent text-slate-300 hover:bg-white/[0.03] hover:border-white/[0.05]"
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span className="font-mono">{note.entryDate}</span>
                      <span className="rounded bg-white/[0.05] px-1.5 py-0.5 text-[10px] text-slate-300">
                        {getCategoryLabel(note.category)}
                      </span>
                    </div>

                    <h4
                      className={`text-xs font-semibold line-clamp-1 ${
                        isSelected ? "text-white" : "text-slate-200"
                      }`}
                    >
                      {note.title}
                    </h4>

                    {note.content && (
                      <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                        {note.content.replace(/###/g, "").replace(/\n/g, " ").slice(0, 90)}
                      </p>
                    )}

                    {totalRules > 0 && (
                      <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-white/[0.04]">
                        <span className="font-mono text-slate-400">
                          {checkedRules}/{totalRules} rules followed
                        </span>
                        {note.chartUrl && (
                          <span className="text-slate-400 font-mono">Chart attached</span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* ── Right Canvas: Active Note Reader / Editor (8 Cols) ───────────── */}
        <div className="lg:col-span-8 flex flex-col rounded-xl border border-white/[0.08] bg-slate-900/40 overflow-hidden">
          {isEditing || isCreatingNew || !activeNote ? (
            /* ── Edit Mode ─────────────────────────────────────────────────── */
            <div className="flex-1 flex flex-col p-5 overflow-y-auto space-y-4">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-300">
                    {isCreatingNew || !selectedNoteId ? "New Entry" : "Edit Entry"}
                  </span>
                  {isCreatingNew && (
                    <span className="rounded bg-indigo-500/20 px-2 py-0.5 text-[10px] font-medium text-indigo-300">
                      Draft
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {(isCreatingNew || isEditing) && (
                    <button
                      type="button"
                      onClick={handleCancel}
                      className="rounded-lg border border-white/[0.1] px-3 py-1 text-xs font-medium text-slate-400 hover:text-white transition"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleSaveNote}
                    disabled={isSaving}
                    className="rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3.5 py-1 text-xs font-semibold text-white transition disabled:opacity-50"
                  >
                    {isSaving ? "Saving..." : "Save"}
                  </button>
                </div>
              </div>

              {/* Title input */}
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  autoComplete="off"
                  placeholder="e.g. Pre-Market Plan • Sep 19, 2026"
                  className="w-full rounded-lg border border-white/[0.08] bg-slate-950 px-3.5 py-2 text-sm font-semibold text-white placeholder-slate-600 focus:border-indigo-400 focus:outline-none"
                />
              </div>

              {/* Metadata Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => handleCategoryChange(e.target.value as JournalCategory)}
                    className="w-full rounded-lg border border-white/[0.08] bg-slate-950 px-3 py-1.5 text-xs text-white focus:border-indigo-400 focus:outline-none"
                  >
                    {CATEGORIES.filter((c) => c.id !== "ALL").map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1">Date</label>
                  <input
                    type="date"
                    value={entryDate}
                    onChange={(e) => handleDateChange(e.target.value)}
                    className="w-full rounded-lg border border-white/[0.08] bg-slate-950 px-3 py-1.5 text-xs text-white focus:border-indigo-400 focus:outline-none font-mono"
                  />
                </div>
              </div>

              {/* Checklist editor */}
              <div className="rounded-lg border border-white/[0.06] bg-slate-950/60 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                  <span>Session Rules & Discipline Checklist</span>
                  <span className="text-[10px] text-slate-500 font-normal">
                    {checklist.length} rules
                  </span>
                </div>

                <div className="space-y-1.5">
                  {checklist.map((item, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between gap-2 rounded bg-slate-900/80 px-2.5 py-1.5 border border-white/[0.04]"
                    >
                      <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer flex-1">
                        <input
                          type="checkbox"
                          checked={item.checked}
                          onChange={() => handleToggleChecklist(index)}
                          className="rounded border-slate-700 bg-slate-900 text-indigo-500 focus:ring-0 cursor-pointer"
                        />
                        <span className={item.checked ? "line-through text-slate-500" : ""}>
                          {item.text}
                        </span>
                      </label>
                      <button
                        type="button"
                        onClick={() => handleRemoveChecklistRule(index)}
                        className="text-slate-500 hover:text-rose-400 text-xs px-1"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={newChecklistText}
                    onChange={(e) => setNewChecklistText(e.target.value)}
                    onKeyDown={handleAddChecklistRule}
                    autoComplete="off"
                    placeholder="Add rule for this session..."
                    className="flex-1 rounded-lg border border-white/[0.08] bg-slate-900 px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-indigo-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddChecklistRule}
                    className="rounded-lg border border-white/[0.1] px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/[0.05] transition"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* Notes content */}
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                  Reflection Notes
                </label>
                <textarea
                  rows={9}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  autoComplete="off"
                  spellCheck="false"
                  placeholder="Record your market bias, structural observations, execution thoughts, or mindset..."
                  className="w-full rounded-lg border border-white/[0.08] bg-slate-950 p-3 text-xs text-white placeholder-slate-600 leading-relaxed font-sans focus:border-indigo-400 focus:outline-none"
                />
              </div>

              {/* Key takeaway */}
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                  Key Takeaway / Lesson Learned
                </label>
                <input
                  type="text"
                  value={keyLesson}
                  onChange={(e) => setKeyLesson(e.target.value)}
                  autoComplete="off"
                  placeholder="The primary lesson or reminder from this session..."
                  className="w-full rounded-lg border border-white/[0.08] bg-slate-950 px-3.5 py-1.5 text-xs text-white placeholder-slate-600 focus:border-indigo-400 focus:outline-none"
                />
              </div>

              {/* Chart URL */}
              <div>
                <label className="block text-[11px] font-medium text-slate-400 mb-1">
                  Chart Screenshot Link (optional)
                </label>
                <input
                  type="url"
                  value={chartUrl}
                  onChange={(e) => setChartUrl(e.target.value)}
                  autoComplete="off"
                  placeholder="https://tradingview.com/x/... or image link"
                  className="w-full rounded-lg border border-white/[0.08] bg-slate-950 px-3 py-1.5 text-xs text-white placeholder-slate-600 focus:border-indigo-400 focus:outline-none"
                />
              </div>
            </div>
          ) : (
            /* ── Reading Mode ──────────────────────────────────────────────── */
            <div className="flex-1 flex flex-col p-6 overflow-y-auto space-y-4">
              {/* Top controls */}
              <div className="flex items-start justify-between border-b border-white/[0.06] pb-3.5">
                <div>
                  <div className="flex items-center gap-2 mb-1 text-[11px] text-slate-400">
                    <span className="font-mono">{activeNote.entryDate}</span>
                    <span>•</span>
                    <span className="rounded bg-white/[0.05] px-1.5 py-0.5 text-[10px] text-slate-300 font-medium">
                      {getCategoryLabel(activeNote.category)}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-white tracking-tight">
                    {activeNote.title}
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsEditing(true)}
                    className="rounded-lg border border-white/[0.1] px-3 py-1 text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.05] transition"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDeleteNote(activeNote.id)}
                    className="rounded-lg border border-rose-500/20 text-rose-400 hover:bg-rose-500/10 px-2.5 py-1 text-xs font-medium transition"
                  >
                    Delete
                  </button>
                </div>
              </div>

              {/* Checklist Card */}
              {activeNote.checklist && activeNote.checklist.length > 0 && (
                <div className="rounded-lg border border-white/[0.06] bg-slate-950/50 p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-300">
                    <span>Session Rules Checklist</span>
                    <span className="font-mono text-[11px] text-slate-400">
                      {activeNote.checklist.filter((c) => c.checked).length} of{" "}
                      {activeNote.checklist.length} followed
                    </span>
                  </div>

                  <div className="space-y-1">
                    {activeNote.checklist.map((item, idx) => (
                      <div
                        key={idx}
                        onClick={() => handleToggleChecklist(idx)}
                        className={`flex items-center gap-2 rounded px-2.5 py-1.5 cursor-pointer transition ${
                          item.checked
                            ? "text-slate-400 bg-white/[0.02]"
                            : "text-slate-200 hover:bg-white/[0.03]"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={item.checked}
                          onChange={() => handleToggleChecklist(idx)}
                          className="rounded border-slate-700 bg-slate-900 text-indigo-500 focus:ring-0 cursor-pointer"
                        />
                        <span className={`text-xs ${item.checked ? "line-through text-slate-500" : ""}`}>
                          {item.text}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Main Content */}
              {activeNote.content && (
                <div className="text-xs leading-relaxed text-slate-300 whitespace-pre-wrap font-sans bg-slate-950/30 p-4 rounded-lg border border-white/[0.04]">
                  {activeNote.content}
                </div>
              )}

              {/* Key Takeaway */}
              {activeNote.keyLesson && (
                <div className="border-l-2 border-indigo-400 bg-white/[0.02] p-3.5 rounded-r-lg">
                  <span className="text-[11px] font-semibold text-indigo-300 block mb-1">
                    Key Takeaway
                  </span>
                  <p className="text-xs text-slate-200 italic leading-relaxed">
                    "{activeNote.keyLesson}"
                  </p>
                </div>
              )}

              {/* Chart screenshot */}
              {activeNote.chartUrl && (
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span className="font-medium text-slate-300">Attached Chart</span>
                    <a
                      href={activeNote.chartUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-indigo-400 hover:underline"
                    >
                      View full size
                    </a>
                  </div>
                  <div className="rounded-lg border border-white/[0.06] bg-slate-950 overflow-hidden max-h-80 flex items-center justify-center">
                    <img
                      src={activeNote.chartUrl}
                      alt="Trade Chart"
                      className="w-full h-auto object-cover"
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
    </div>
  );
}
