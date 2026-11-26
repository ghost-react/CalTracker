"use client";

import { useState } from "react";
import Link from "next/link";
import { MessageSquare } from "lucide-react";
import { FeedbackModal } from "./FeedbackModal";

export function BetaBanner() {
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);

  return (
    <>
      <aside
        aria-label="Beta notice"
        className="relative z-30 flex min-h-[38px] w-full items-center justify-between border-b border-track bg-card/90 px-3 py-1.5 text-[11px] sm:text-[12px] text-muted backdrop-blur-xs transition-colors"
      >
        <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-2 px-2 sm:px-4">
          <div className="flex items-center gap-1.5">
            <span className="flex h-5 items-center rounded-full bg-accent/25 px-2 text-[10px] sm:text-[11px] font-bold text-ink uppercase tracking-wider border border-accent/40">
              Beta
            </span>
            <span className="text-ink font-medium">
              CalTracker Beta: Estimates are approximations, not medical advice.
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsFeedbackOpen(true)}
              className="flex min-h-[44px] items-center gap-1 font-semibold text-ink underline transition-colors hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
              aria-label="Open Beta Feedback Form"
            >
              <MessageSquare className="h-3 w-3" />
              <span>Give Feedback</span>
            </button>
            <span className="text-track select-none">|</span>
            <Link
              href="/privacy"
              className="flex min-h-[44px] items-center text-muted transition-colors hover:text-ink hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
            >
              Privacy Policy
            </Link>
          </div>
        </div>
      </aside>

      <FeedbackModal isOpen={isFeedbackOpen} onClose={() => setIsFeedbackOpen(false)} />
    </>
  );
}
