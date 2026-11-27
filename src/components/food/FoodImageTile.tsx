"use client";

import { useState, useEffect, useRef } from "react";
import { Sparkles, Camera, EyeOff, RefreshCw, Utensils } from "lucide-react";

interface FoodImageTileProps {
  foodName: string;
  cuisineHint?: string;
  initialImageUrl?: string | null;
  size?: "small" | "medium" | "large";
  showActions?: boolean;
  onUseOwnPhoto?: () => void;
  onRemoveImage?: () => void;
  className?: string;
}

/**
 * AI-Generated Illustration Tile for Typed Entries (Task A.5)
 * Matches visual reference in /docs/reference/typed-entry.png:
 * - Rounded square (24px radius)
 * - 6px solid white die-cut border
 * - rotate(-6deg)
 * - drop-shadow(0 6px 8px rgba(0,0,0,0.22))
 * - 11px muted text "AI-generated illustration"
 * - Keyboard accessible actions with >=44px targets
 */
export function FoodImageTile({
  foodName,
  cuisineHint,
  initialImageUrl,
  size = "medium",
  showActions = false,
  onUseOwnPhoto,
  onRemoveImage,
  className = "",
}: FoodImageTileProps) {
  const [imageUrl, setImageUrl] = useState<string | null>(initialImageUrl || null);
  const [status, setStatus] = useState<"pending" | "ready" | "failed" | "blocked" | "hidden">(
    initialImageUrl ? "ready" : "pending"
  );
  const [isRegenerating, setIsRegenerating] = useState(false);
  const pollTimerRef = useRef<NodeJS.Timeout | null>(null);
  const startTimeRef = useRef<number>(Date.now());

  // Fetch or poll illustration
  useEffect(() => {
    if (initialImageUrl) {
      setImageUrl(initialImageUrl);
      setStatus("ready");
      return;
    }

    let isMounted = true;
    startTimeRef.current = Date.now();

    const fetchImage = async () => {
      try {
        const query = new URLSearchParams({ food: foodName });
        if (cuisineHint) query.set("cuisine", cuisineHint);

        const res = await fetch(`/api/food-image?${query.toString()}`);
        if (!res.ok) return;

        const data = await res.json();
        if (!isMounted) return;

        if (data.status === "ready" && data.imageUrl) {
          setImageUrl(data.imageUrl);
          setStatus("ready");
          if (pollTimerRef.current) clearInterval(pollTimerRef.current);
        } else if (data.status === "blocked") {
          setStatus("blocked");
          if (pollTimerRef.current) clearInterval(pollTimerRef.current);
        } else if (data.status === "failed") {
          setStatus("failed");
        } else {
          setStatus("pending");
        }
      } catch (err) {
        console.error("Failed to query food illustration:", err);
      }
    };

    // Initial fetch
    fetchImage();

    const startPolling = () => {
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
      pollTimerRef.current = setInterval(() => {
        if (Date.now() - startTimeRef.current > 60000) {
          if (pollTimerRef.current) clearInterval(pollTimerRef.current);
          return;
        }
        // BUG-009: Check document visibility before dispatching poll
        if (typeof document !== "undefined" && document.visibilityState !== "visible") {
          return;
        }
        fetchImage();
      }, 3000);
    };

    startPolling();

    // Pause polling when tab is hidden, resume when visible
    const handleVisibilityChange = () => {
      if (typeof document === "undefined") return;
      if (document.visibilityState === "visible") {
        if (Date.now() - startTimeRef.current <= 60000) {
          fetchImage();
          startPolling();
        }
      } else {
        if (pollTimerRef.current) {
          clearInterval(pollTimerRef.current);
          pollTimerRef.current = null;
        }
      }
    };

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", handleVisibilityChange);
    }

    return () => {
      isMounted = false;
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", handleVisibilityChange);
      }
    };
  }, [foodName, cuisineHint, initialImageUrl]);

  // Handle manual regenerate action
  const handleRegenerate = async () => {
    setIsRegenerating(true);
    setStatus("pending");
    try {
      const query = new URLSearchParams({ food: foodName });
      if (cuisineHint) query.set("cuisine", cuisineHint);
      const res = await fetch(`/api/food-image?${query.toString()}`);
      const data = await res.json();
      if (data.status === "ready" && data.imageUrl) {
        setImageUrl(data.imageUrl);
        setStatus("ready");
      }
    } catch (e) {
      console.error("Regenerate failed:", e);
    } finally {
      setIsRegenerating(false);
    }
  };

  const handleHideImage = () => {
    setStatus("hidden");
    if (onRemoveImage) onRemoveImage();
  };

  if (status === "hidden") {
    return null;
  }

  // Small thumbnail mode (e.g. 44px in search rows)
  if (size === "small") {
    return (
      <div
        className={`relative h-11 w-11 flex-none overflow-hidden rounded-xl border-2 border-white bg-card shadow-xs ${className}`}
        title={`AI-generated illustration of ${foodName}`}
      >
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt={`AI-generated illustration of ${foodName}`}
            className="h-full w-full object-cover transition-opacity duration-300 motion-reduce:transition-none"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-track/50 text-muted">
            <Utensils className="h-5 w-5 opacity-60" />
          </div>
        )}
      </div>
    );
  }

  // Standard / Large mode
  const dimensionClass =
    size === "large"
      ? "h-[190px] w-[190px] sm:h-[220px] sm:w-[220px]"
      : "h-[150px] w-[150px] sm:h-[190px] sm:w-[190px] lg:h-[190px] lg:w-[190px]";

  return (
    <div className={`flex flex-col items-center gap-2 ${className}`}>
      {/* Tilted Sticker Frame */}
      <div
        className={`relative ${dimensionClass} flex-none select-none transition-all duration-300`}
        style={{
          transform: "rotate(-6deg)",
          filter: "drop-shadow(0 6px 8px rgba(0,0,0,0.22))",
        }}
      >
        <div className="relative h-full w-full overflow-hidden rounded-[24px] border-[6px] border-white bg-card shadow-xs">
          {imageUrl && status === "ready" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={imageUrl}
              alt={`AI-generated illustration of ${foodName}`}
              className="h-full w-full object-contain transition-opacity duration-500 motion-reduce:transition-none"
            />
          ) : (
            /* Aesthetic Placeholder state while generating or on fallback */
            <div className="relative flex h-full w-full flex-col items-center justify-center bg-linear-to-b from-card to-track/40 p-4 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/20 text-accent sm:h-14 sm:w-14">
                <Utensils className="h-6 w-6 text-ink sm:h-7 sm:w-7" />
              </div>
              <span className="mt-2 line-clamp-1 text-xs font-semibold text-ink sm:text-sm">
                {foodName}
              </span>
              {status === "pending" && (
                <div className="mt-1 flex items-center gap-1 text-[10px] text-muted">
                  <Sparkles className="h-3 w-3 animate-pulse text-accent" />
                  <span>Illustrating...</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Label under tile */}
      <span className="text-[11px] font-normal text-muted tracking-wide">
        AI-generated illustration
      </span>

      {/* Action buttons (>=44px touch targets) */}
      {showActions && (
        <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={handleRegenerate}
            disabled={isRegenerating}
            aria-label="Regenerate food illustration"
            className="flex min-h-[44px] items-center gap-1.5 rounded-full border border-track bg-card px-3 text-xs font-medium text-ink transition-colors hover:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-muted ${isRegenerating ? "animate-spin" : ""}`} />
            <span>Regenerate</span>
          </button>

          {onUseOwnPhoto && (
            <button
              type="button"
              onClick={onUseOwnPhoto}
              aria-label="Use my own photo for this food entry"
              className="flex min-h-[44px] items-center gap-1.5 rounded-full border border-track bg-card px-3 text-xs font-medium text-ink transition-colors hover:border-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
            >
              <Camera className="h-3.5 w-3.5 text-muted" />
              <span>Use my own photo</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleHideImage}
            aria-label="Remove illustration from this entry"
            className="flex min-h-[44px] items-center gap-1.5 rounded-full border border-transparent px-2.5 text-xs font-medium text-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
          >
            <EyeOff className="h-3.5 w-3.5" />
            <span>Remove</span>
          </button>
        </div>
      )}
    </div>
  );
}
