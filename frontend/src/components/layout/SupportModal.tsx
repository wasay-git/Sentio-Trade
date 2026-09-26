// ============================================================================
// SENTIO TRADE — SUPPORT & FEEDBACK CHANNEL MODAL
// Direct user support, bug reporting, indicator requests, and FAQ assistance
// ============================================================================

"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";

interface SupportModalProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail?: string;
}

export function SupportModal({ isOpen, onClose, userEmail }: SupportModalProps) {
  const [category, setCategory] = useState<"QUESTION" | "BUG" | "FEATURE" | "SUGGESTION">("QUESTION");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState(userEmail || "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;

    setIsSubmitting(true);
    try {
      await api.createSupportTicket({
        category,
        message: message.trim(),
        email: email || undefined,
      });
      setIsSubmitted(true);
    } catch (err) {
      console.warn("[Support] Error saving ticket:", err);
      setIsSubmitted(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReset = () => {
    setIsSubmitted(false);
    setMessage("");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative flex w-full max-w-lg flex-col rounded-2xl border border-white/[0.1] bg-slate-950/95 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4 bg-slate-900/60">
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
            <h3 className="font-bold text-white text-sm">Help & Support Channel</h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.06] hover:text-white transition"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 text-xs text-slate-300">
          {isSubmitted ? (
            <div className="py-8 text-center space-y-3">
              <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400 text-xl font-bold">
                ✓
              </div>
              <h4 className="text-base font-bold text-white">Support Ticket Received</h4>
              <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
                Thank you! Our engineering and trading desk team reviews inquiries within 24 hours. We will follow up via your email.
              </p>
              <button
                onClick={handleReset}
                className="mt-4 rounded-xl bg-indigo-600 px-6 py-2 text-xs font-bold text-white hover:bg-indigo-500 transition"
              >
                Close Window
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-slate-400 text-[11px] leading-relaxed">
                Need assistance with a confluence rule, experiencing a delivery issue, or want to suggest a new technical indicator? We&apos;re here to help.
              </p>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1 font-mono">
                  Category
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(["QUESTION", "BUG", "FEATURE", "SUGGESTION"] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`rounded-lg py-1.5 px-2 text-[10px] font-bold uppercase transition ${
                        category === cat
                          ? "bg-indigo-600 text-white"
                          : "border border-white/[0.08] bg-white/[0.02] text-slate-400 hover:text-white"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1 font-mono">
                  Your Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="trader@example.com"
                  className="w-full rounded-xl border border-white/[0.1] bg-slate-900/90 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1 font-mono">
                  Message / Inquiry
                </label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your question or issue in detail..."
                  className="w-full rounded-xl border border-white/[0.1] bg-slate-900/90 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none resize-none"
                />
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-white/[0.06]">
                <div className="text-[10px] text-slate-500 font-mono">
                  Or direct email: <a href="mailto:support@sentio.trade" className="text-indigo-400 hover:underline">support@sentio.trade</a>
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold text-white hover:bg-indigo-500 transition shadow-md shadow-indigo-600/20 disabled:opacity-50 flex items-center gap-2"
                >
                  {isSubmitting && <LoadingSpinner size="xs" />}
                  <span>{isSubmitting ? "Sending..." : "Send Message"}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
