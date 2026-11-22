"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

export default function ConsentBanner() {
  const [hasConsented, setHasConsented] = useState<boolean | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem("caltracker_analytics_consent");
    if (stored !== null) {
      setHasConsented(stored === "true");
    } else {
      setHasConsented(false);
    }
  }, []);

  if (hasConsented !== false) {
    return null;
  }

  const handleAccept = () => {
    localStorage.setItem("caltracker_analytics_consent", "true");
    setHasConsented(true);
    // Optional: notify analytics layer
    window.dispatchEvent(new Event("consent_granted"));
  };

  const handleDecline = () => {
    localStorage.setItem("caltracker_analytics_consent", "false");
    setHasConsented(null); // Dismiss without enabling tracking
  };

  return (
    <div
      role="region"
      aria-label="Privacy and Cookie Choices"
      className="fixed bottom-24 left-1/2 z-50 w-[calc(100%-32px)] max-w-[390px] -translate-x-1/2 rounded-[24px] border border-glass-border bg-card/95 p-4 shadow-xl backdrop-blur-md transition-all"
    >
      <div className="space-y-3 text-xs text-ink">
        <p className="font-medium leading-relaxed">
          We use strictly essential cookies to maintain your login session. With your consent, we also collect anonymized usage analytics to improve food identification.
        </p>
        <div className="flex items-center justify-between text-[11px] text-muted">
          <Link href="/privacy" className="underline underline-offset-2 hover:text-ink">
            Privacy Policy
          </Link>
          <div className="flex gap-2">
            <button
              onClick={handleDecline}
              className="h-8 rounded-full border border-track px-3 font-medium text-ink hover:bg-track"
            >
              Essential Only
            </button>
            <button
              onClick={handleAccept}
              className="h-8 rounded-full bg-accent px-4 font-semibold text-neutral-900 shadow-sm hover:opacity-90"
            >
              Accept
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
