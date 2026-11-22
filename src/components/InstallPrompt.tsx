"use client";

import { useState, useEffect } from "react";
import { Download, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showPrompt, setShowPrompt] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      // Only display prompt after user has logged at least 2 meals
      const savedMealsCount = parseInt(localStorage.getItem("caltracker_meals_saved_count") || "0", 10);
      const hasDismissed = localStorage.getItem("caltracker_pwa_dismissed") === "true";

      if (savedMealsCount >= 2 && !hasDismissed) {
        setDeferredPrompt(e as BeforeInstallPromptEvent);
        setShowPrompt(true);
      }
    };

    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    setShowPrompt(false);
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      console.log("[PWA] User accepted installation prompt");
    }
    setDeferredPrompt(null);
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    localStorage.setItem("caltracker_pwa_dismissed", "true");
  };

  if (!showPrompt) return null;

  return (
    <div
      role="banner"
      aria-label="Install App"
      className="fixed top-4 left-1/2 z-50 flex w-[calc(100%-32px)] max-w-[390px] -translate-x-1/2 items-center justify-between rounded-full border border-glass-border bg-card/95 px-4 py-2.5 shadow-lg backdrop-blur-md"
    >
      <div className="flex items-center gap-2.5 text-xs text-ink">
        <Download className="h-4 w-4 text-accent" />
        <span className="font-semibold">Add CalTracker to Home Screen</span>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={handleInstall}
          className="rounded-full bg-accent px-3 py-1 text-xs font-bold text-fixed-dark shadow-sm hover:opacity-90"
        >
          Install
        </button>
        <button
          onClick={handleDismiss}
          aria-label="Dismiss install banner"
          className="p-1 text-muted hover:text-ink"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
