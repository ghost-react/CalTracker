"use client";

import { useState, useEffect, useRef } from "react";
import { MessageSquare, Star, Upload, X, CheckCircle2, AlertCircle } from "lucide-react";

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const ACTIVITIES = [
  "Scanning a meal photo",
  "Reviewing calories & macros",
  "Editing food portions",
  "Manual search & custom foods",
  "Viewing daily diary",
  "General feedback / bug report",
];

export function FeedbackModal({ isOpen, onClose }: FeedbackModalProps) {
  const [activity, setActivity] = useState(ACTIVITIES[0]);
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [screenshot, setScreenshot] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const modalRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Close on Escape key and trap focus
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    } else {
      document.body.style.overflow = "";
    }

    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleScreenshotChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setError("Screenshot must be under 5 MB");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setScreenshot(reader.result as string);
      setError(null);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (comment.trim().length < 3) {
      setError("Please write at least a few words describing your experience.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          activity,
          rating,
          comment: comment.trim(),
          screenshotData: screenshot || undefined,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to submit feedback");
      }

      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        setComment("");
        setScreenshot(null);
        onClose();
      }, 1500);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to send feedback");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs transition-opacity animate-in fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="feedback-title"
      ref={modalRef}
    >
      <div className="relative w-full max-w-[440px] rounded-[24px] border border-glass-border bg-card p-6 shadow-2xl backdrop-blur-md">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-track">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/20 text-ink">
              <MessageSquare className="h-4 w-4" />
            </div>
            <h2 id="feedback-title" className="text-[17px] font-bold text-ink">
              Beta Feedback
            </h2>
          </div>
          <button
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-full text-muted transition-colors hover:bg-track hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
            aria-label="Close feedback dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {success ? (
          <div className="my-8 flex flex-col items-center justify-center gap-3 text-center">
            <CheckCircle2 className="h-12 w-12 text-accent" />
            <h3 className="text-[16px] font-bold text-ink">Thank you!</h3>
            <p className="text-[13px] text-muted">Your feedback helps shape CalTracker.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
            {/* Context / Activity */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="fb-activity" className="text-[12px] font-medium text-muted">
                What were you doing?
              </label>
              <select
                id="fb-activity"
                value={activity}
                onChange={(e) => setActivity(e.target.value)}
                className="h-[44px] rounded-pill border border-track bg-bg px-3.5 text-[13px] text-ink focus:border-ink focus:outline-none"
              >
                {ACTIVITIES.map((act) => (
                  <option key={act} value={act}>
                    {act}
                  </option>
                ))}
              </select>
            </div>

            {/* Rating Stars */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-muted">How was your experience?</span>
              <div className="flex items-center gap-2" role="radiogroup" aria-label="Rating out of 5 stars">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(null)}
                    aria-label={`${star} star${star > 1 ? "s" : ""}`}
                    className="flex h-11 w-11 items-center justify-center rounded-full transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
                  >
                    <Star
                      className={`h-6 w-6 transition-colors ${
                        (hoverRating !== null ? star <= hoverRating : star <= rating)
                          ? "fill-accent text-accent"
                          : "text-muted"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Comment */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="fb-comment" className="text-[12px] font-medium text-muted">
                Tell us what worked or what went wrong
              </label>
              <textarea
                id="fb-comment"
                required
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="The photo recognition was accurate, but portion grams felt too high..."
                className="rounded-[16px] border border-track bg-bg p-3 text-[13px] text-ink placeholder:text-muted/60 focus:border-ink focus:outline-none resize-none"
              />
            </div>

            {/* Optional Screenshot */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-muted">Screenshot (optional, no personal data)</span>
              {screenshot ? (
                <div className="relative flex items-center justify-between rounded-[12px] border border-track bg-bg p-2">
                  <span className="text-[12px] text-muted truncate max-w-[280px]">Attached image</span>
                  <button
                    type="button"
                    onClick={() => setScreenshot(null)}
                    className="text-[12px] font-semibold text-amber hover:underline px-2 py-1"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex min-h-[44px] items-center justify-center gap-2 rounded-pill border border-dashed border-track bg-bg text-[13px] font-medium text-muted transition-colors hover:text-ink hover:border-ink"
                >
                  <Upload className="h-4 w-4" />
                  Attach screenshot
                </button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={handleScreenshotChange}
              />
            </div>

            {error && (
              <div className="flex items-center gap-1.5 rounded-[12px] bg-amber/15 p-2.5 text-[12px] text-ink border border-amber/30">
                <AlertCircle className="h-4 w-4 shrink-0 text-amber" />
                <span>{error}</span>
              </div>
            )}

            {/* Action Buttons */}
            <div className="mt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="flex min-h-[44px] items-center justify-center rounded-pill px-4 text-[13px] font-semibold text-muted transition-colors hover:text-ink"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex min-h-[44px] items-center justify-center rounded-pill bg-btn-bg px-6 text-[13px] font-bold text-btn-fg transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {loading ? "Sending..." : "Submit feedback"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
