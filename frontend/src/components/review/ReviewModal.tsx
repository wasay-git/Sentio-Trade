// ============================================================================
// SENTIO TRADE — IN-WORKSTATION REVIEW MODAL
// Dedicated modal for registered traders to submit and view community reviews
// ============================================================================

"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";

interface ReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: any;
}

interface UserReview {
  id?: string;
  user_name: string;
  rating: number;
  review_text: string;
  created_at?: string;
}

export function ReviewModal({ isOpen, onClose, user }: ReviewModalProps) {
  const [reviews, setReviews] = useState<UserReview[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [userName, setUserName] = useState("");
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      if (user?.fullName) {
        setUserName(user.fullName);
      } else if (user?.email) {
        setUserName(user.email.split("@")[0]);
      }
      loadReviews();
    }
  }, [isOpen, user]);

  const loadReviews = async () => {
    setIsLoading(true);
    try {
      const fetched = await api.getReviews();
      if (Array.isArray(fetched)) {
        setReviews(fetched);
      }
    } catch (err) {
      console.warn("[Reviews] Failed to load reviews:", err);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName.trim()) return;

    setIsSubmitting(true);
    setErrorMessage(null);

    const cleanText = reviewText.trim();

    try {
      const res = await api.submitReview({
        userName: userName.trim(),
        rating,
        reviewText: cleanText,
        allowDisplay: true,
      });

      const newEntry: UserReview = {
        id: res?.data?.id || `rev-${Date.now()}`,
        user_name: userName.trim(),
        rating,
        review_text: cleanText,
        created_at: new Date().toISOString(),
      };

      setReviews((prev) => [newEntry, ...prev]);
      setIsSubmitted(true);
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="relative flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl border border-white/[0.1] bg-slate-950/95 shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4 bg-slate-900/60">
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 text-indigo-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
            </svg>
            <h3 className="font-bold text-white text-sm">
              Trader Reviews &amp; Community Feedback
            </h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.06] hover:text-white transition"
          >
            ✕
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          
          {/* Submission Form Section */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-white">Leave Your Review</h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  Share your experience with rule confluence, alert timing, or execution.
                </p>
              </div>
              <span className="rounded-full bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 text-[10px] font-mono text-emerald-400 font-semibold">
                Verified Trader
              </span>
            </div>

            {isSubmitted ? (
              <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-center space-y-2">
                <div className="flex items-center justify-center gap-1.5 text-emerald-400 font-bold text-xs">
                  <span>✓</span> Review Published
                </div>
                <p className="text-xs text-slate-300">
                  Thank you for contributing to the Sentio Trade community feedback.
                </p>
                <button
                  type="button"
                  onClick={() => setIsSubmitted(false)}
                  className="text-xs text-indigo-400 hover:text-indigo-300 underline font-mono"
                >
                  Write another review
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5">
                {errorMessage && (
                  <div className="p-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-xs text-rose-400 font-mono">
                    {errorMessage}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-end">
                  <div>
                    <label className="text-[10px] font-mono uppercase text-slate-400 font-semibold block mb-1">
                      Your Name / Handle
                    </label>
                    <input
                      type="text"
                      required
                      value={userName}
                      onChange={(e) => setUserName(e.target.value)}
                      placeholder="e.g. Alex M."
                      className="w-full rounded-xl border border-slate-700/80 bg-[#030712] px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none transition"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-mono uppercase text-slate-400 font-semibold block mb-1">
                      Rating ({rating} of 5)
                    </label>
                    <div className="flex items-center gap-1.5 h-9">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          className={`h-8 w-8 rounded-lg border flex items-center justify-center text-xs font-bold transition ${
                            star <= rating
                              ? "border-amber-400/50 bg-amber-400/15 text-amber-400"
                              : "border-slate-800 bg-[#030712] text-slate-600 hover:text-slate-400"
                          }`}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase text-slate-400 font-semibold block mb-1">
                    Your Review &amp; Experience <span className="text-slate-500 font-normal lowercase">(optional)</span>
                  </label>
                  <textarea
                    rows={3}
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder="Optional: How has Sentio Trade impacted your screen time or rule execution?"
                    className="w-full rounded-xl border border-slate-700/80 bg-[#030712] p-3 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none resize-none leading-relaxed transition"
                  />
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-indigo-500 transition shadow-md shadow-indigo-600/20 font-mono disabled:opacity-50 flex items-center gap-2"
                  >
                    {isSubmitting && <LoadingSpinner size="xs" />}
                    <span>{isSubmitting ? "Publishing..." : "Submit Review"}</span>
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Community Reviews List */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400">
                Community Feedback ({reviews.length})
              </span>
              {averageRating && (
                <span className="text-xs font-mono text-emerald-400 font-semibold">
                  Average: {averageRating} / 5.0
                </span>
              )}
            </div>

            {isLoading ? (
              <div className="py-8 text-center">
                <LoadingSpinner size="md" label="Loading reviews..." />
              </div>
            ) : reviews.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-500">
                No reviews published yet. Be the first to share your rating above!
              </div>
            ) : (
              <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                {reviews.map((rev, idx) => (
                  <div
                    key={rev.id || idx}
                    className="rounded-xl border border-slate-800/80 bg-slate-900/40 p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white">
                        {rev.user_name}
                      </span>
                      <div className="flex text-amber-400 text-xs">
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
                      <div className="text-[10px] font-mono text-slate-500">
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

      </div>
    </div>
  );
}
