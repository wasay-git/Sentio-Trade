// ============================================================================
// SENTIO TRADE — TRADER REVIEWS & COMMUNITY FEEDBACK
// Clean, streamlined review submission and community ratings
// ============================================================================

"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Logo } from "@/components/layout/Logo";
import { RiskDisclaimer } from "@/components/layout/RiskDisclaimer";
import { SupportModal } from "@/components/layout/SupportModal";
import { api } from "@/lib/api";

interface UserReview {
  id?: string;
  user_name: string;
  trading_style?: string;
  rating: number;
  review_text: string;
  created_at?: string;
}

export default function ReviewPage() {
  const [reviews, setReviews] = useState<UserReview[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [userName, setUserName] = useState("");
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSupportOpen, setIsSupportOpen] = useState(false);

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);

    api.getReviews()
      .then((fetched) => {
        if (!isMounted) return;
        if (Array.isArray(fetched)) {
          setReviews(fetched);
        }
      })
      .catch((err) => {
        console.warn("[Reviews] Fetch notice:", err?.message || err);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName.trim()) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    const cleanReviewText = reviewText.trim();

    try {
      const res = await api.submitReview({
        userName: userName.trim(),
        rating,
        reviewText: cleanReviewText,
        allowDisplay: true,
      });

      const newEntry: UserReview = {
        id: res?.data?.id || `rev-${Date.now()}`,
        user_name: userName.trim(),
        rating,
        review_text: cleanReviewText,
        created_at: new Date().toISOString(),
      };

      setReviews((prev) => [newEntry, ...prev]);
      setIsSubmitted(true);
      setUserName("");
      setReviewText("");
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to submit review. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const averageRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + (r.rating || 5), 0) / reviews.length).toFixed(1)
      : null;

  return (
    <div className="min-h-screen bg-[#030712] text-[#cbd5e1] font-sans antialiased overflow-x-hidden selection:bg-indigo-500/30 selection:text-indigo-400 flex flex-col justify-between">
      {/* Ambient Subtle Indigo Glow */}
      <div className="absolute inset-0 bg-gradient-to-b from-indigo-950/20 via-transparent to-transparent pointer-events-none" />

      {/* ── Top Header ───────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 w-full border-b border-slate-800/80 bg-[#030712]/95 px-6 py-4 backdrop-blur">
        <div className="mx-auto max-w-7xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Logo className="h-9 w-9" />
            <div>
              <Link href="/" className="text-md font-black text-white leading-none hover:text-indigo-300 transition">
                Sentio Trade
              </Link>
              <span className="block text-[9px] font-bold text-indigo-400 tracking-widest uppercase font-mono mt-0.5">
                Trader Reviews
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-[11px] font-bold uppercase tracking-wider text-slate-300">
            <Link href="/#problems" className="hover:text-white transition">Pain Points</Link>
            <Link href="/#pricing" className="hover:text-white transition">Pricing</Link>
            <Link href="/review" className="text-indigo-400 font-extrabold transition">Reviews</Link>
            <Link href="/breakthrough" className="hover:text-white transition">18 Indicators</Link>
            <button
              onClick={() => setIsSupportOpen(true)}
              className="text-slate-400 hover:text-white transition uppercase font-semibold"
            >
              Support
            </button>
          </nav>

          <div className="flex items-center gap-4">
            <Link
              href="/signup"
              className="rounded-full bg-indigo-600 px-5 py-2 text-[11px] font-extrabold text-white uppercase tracking-wider hover:bg-indigo-500 transition shadow-sm"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Non-Custodial Transparency Banner */}
      <RiskDisclaimer variant="banner" />

      {/* ── Hero Section ─────────────────────────────────────────────────────── */}
      <section className="relative mx-auto max-w-7xl px-6 pt-14 pb-8 text-center border-b border-slate-800/80">
        <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-[9px] font-bold uppercase text-indigo-400 tracking-widest font-mono">
          Community Feedback &amp; Ratings
        </span>
        <h1 className="mx-auto max-w-4xl text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.2] mb-4 mt-6">
          Trader Reviews &amp; Execution Experiences
        </h1>
        <p className="mx-auto max-w-2xl text-xs sm:text-sm text-slate-300 leading-relaxed font-sans">
          Honest feedback from active traders using Sentio Trade to enforce multi-timeframe confluence, eliminate screen fatigue, and audit execution discipline.
        </p>
      </section>

      {/* ── Main Content Grid ─────────────────────────────────────────────────── */}
      <main className="relative z-10 flex-1 max-w-7xl mx-auto w-full px-6 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          
          {/* Submission Form (5 cols) */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-800/80 bg-slate-900/60 p-6 sm:p-8 backdrop-blur shadow-xl">
            <h2 className="text-base font-bold text-white mb-1">
              Leave Us a Review
            </h2>
            <p className="text-xs text-slate-400 mb-6 leading-relaxed">
              Rate your experience with Sentio Trade. Comments are completely optional.
            </p>

            {isSubmitted ? (
              <div className="p-6 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-center space-y-3">
                <div className="h-9 w-9 mx-auto rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-base">
                  ✓
                </div>
                <h3 className="text-sm font-bold text-white">Review Submitted</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Thank you for contributing your rating to the Sentio trading community.
                </p>
                <button
                  onClick={() => setIsSubmitted(false)}
                  className="rounded-xl border border-slate-700 bg-slate-800/60 px-4 py-2 text-xs font-semibold text-slate-200 hover:text-white hover:bg-slate-700 transition"
                >
                  Write Another Review
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {errorMessage && (
                  <div className="p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-xs text-rose-400 font-mono">
                    {errorMessage}
                  </div>
                )}

                <div>
                  <label className="text-[10px] font-mono uppercase text-slate-400 font-semibold block mb-1.5">
                    Your Name or Handle
                  </label>
                  <input
                    type="text"
                    required
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    placeholder="e.g. Alex M. or @pro_trader"
                    className="w-full rounded-xl border border-slate-700/80 bg-[#030712] px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none transition"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase text-slate-400 font-semibold block mb-1.5">
                    Rating
                  </label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className={`h-9 w-9 rounded-xl border flex items-center justify-center text-sm font-bold transition ${
                          star <= rating
                            ? "border-amber-400/50 bg-amber-400/15 text-amber-400 shadow-sm"
                            : "border-slate-800 bg-[#030712] text-slate-500 hover:text-slate-300 hover:border-slate-700"
                        }`}
                      >
                        ★
                      </button>
                    ))}
                    <span className="ml-2 text-xs font-mono text-slate-400">
                      {rating} of 5 Stars
                    </span>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase text-slate-400 font-semibold block mb-1.5">
                    Your Review &amp; Experience <span className="text-slate-500 font-normal lowercase">(optional)</span>
                  </label>
                  <textarea
                    rows={4}
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder="Optional: Tell us what you think about the confluence rules, alert speed, or journal..."
                    className="w-full rounded-xl border border-slate-700/80 bg-[#030712] p-3.5 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none leading-relaxed transition"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full rounded-xl bg-indigo-600 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-indigo-500 transition shadow-lg shadow-indigo-600/25 font-mono disabled:opacity-50"
                >
                  {isSubmitting ? "Submitting..." : "Submit Review"}
                </button>
              </form>
            )}
          </div>

          {/* Testimonial Stream (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-300">
                Community Feedback ({reviews.length})
              </span>
              {averageRating && (
                <span className="text-xs font-mono text-emerald-400 font-semibold">
                  Average Rating: {averageRating} / 5.0
                </span>
              )}
            </div>

            {isLoading ? (
              <div className="space-y-3">
                {[1, 2].map((i) => (
                  <div
                    key={i}
                    className="h-24 rounded-2xl border border-slate-800/60 bg-slate-900/40 animate-pulse"
                  />
                ))}
              </div>
            ) : reviews.length === 0 ? (
              <div className="rounded-2xl border border-slate-800/80 bg-slate-900/40 p-12 text-center space-y-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-indigo-500/20 bg-indigo-500/10 text-indigo-400">
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-sm font-bold text-white">No Reviews Published Yet</h3>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                    Be the first trader to share your rating or feedback with Sentio Trade.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {reviews.map((rev, idx) => (
                  <div
                    key={rev.id || idx}
                    className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-5 backdrop-blur space-y-2.5 hover:border-slate-700/80 transition shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="text-xs font-bold text-white">
                          {rev.user_name}
                        </span>
                        {rev.trading_style && (
                          <span className="rounded-md border border-indigo-500/20 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-mono text-indigo-400">
                            {rev.trading_style}
                          </span>
                        )}
                      </div>
                      <div className="flex text-amber-400 text-xs tracking-wider">
                        {Array.from({ length: rev.rating || 5 }).map((_, i) => (
                          <span key={i}>★</span>
                        ))}
                      </div>
                    </div>

                    {rev.review_text && rev.review_text.trim() && (
                      <p className="text-xs text-slate-300 leading-relaxed font-sans">
                        &ldquo;{rev.review_text}&rdquo;
                      </p>
                    )}

                    {rev.created_at && (
                      <div className="text-[10px] font-mono text-slate-500 pt-0.5">
                        {new Date(rev.created_at).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* ── Footer ───────────────────────────────────────────────────────────── */}
      <footer className="py-10 text-[11px] text-slate-500 bg-[#030712] border-t border-slate-800/80">
        <div className="mx-auto max-w-7xl px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <Logo className="h-6 w-6" />
            <span>&copy; {new Date().getFullYear()} Sentio Trade. All rights reserved.</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6">
            <Link href="/review" className="text-indigo-400 hover:text-white transition">
              Leave a Review
            </Link>
            <Link href="/breakthrough" className="hover:text-white transition">
              18 Indicators
            </Link>
            <Link href="/terms" className="hover:text-white transition">
              Terms of Service
            </Link>
            <Link href="/privacy" className="hover:text-white transition">
              Privacy Policy
            </Link>
            <button
              onClick={() => setIsSupportOpen(true)}
              className="text-indigo-400 hover:text-indigo-300 font-semibold transition"
            >
              Support Channel
            </button>
          </div>
        </div>

        <div className="mx-auto max-w-5xl px-6 mt-6 pt-6 border-t border-slate-800/60 text-center">
          <RiskDisclaimer variant="compact" />
        </div>
      </footer>

      {/* Support Channel Modal */}
      <SupportModal
        isOpen={isSupportOpen}
        onClose={() => setIsSupportOpen(false)}
      />
    </div>
  );
}
