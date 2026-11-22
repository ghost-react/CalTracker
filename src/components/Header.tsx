"use client";

import Link from "next/link";
import { ThemeSwitch } from "./ThemeSwitch";
import { Settings } from "lucide-react";

interface HeaderProps {
  mealType?: string;
  title?: string;
  dateStr?: string;
}

/**
 * Responsive Header / Top Bar:
 * - Phone (<640px): Logo on left; date pill, theme switch on right.
 * - Tablet & Desktop (>=640px): Page title (28px bold on desktop) on left; date/meal pill (card bg, muted 13px, 8px 14px padding) on right.
 */
export function Header({ mealType = "Lunch", title, dateStr }: HeaderProps) {
  const formattedDate =
    dateStr ||
    new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
    }).format(new Date());

  const displayTitle = title || mealType;

  return (
    <header className="flex w-full items-center justify-between py-1">
      {/* Phone: Brand Logo with Lime Dot. Tablet/Desktop: Page Context Title */}
      <div className="flex items-center gap-2">
        <Link
          href="/"
          className="flex items-center gap-2 transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink sm:hidden"
        >
          <div className="h-[14px] w-[14px] rounded-full border-[2px] border-fixed-dark bg-accent" />
          <span className="text-[22px] font-bold tracking-tight text-ink">
            CalTracker
          </span>
        </Link>
        <div className="hidden items-center gap-2 sm:flex">
          <span className="text-[20px] font-bold tracking-tight text-ink sm:text-[24px] lg:text-[28px]">
            {displayTitle}
          </span>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2">
        {/* Date Pill: card background, muted 13px, fully round, 8px 14px padding */}
        <div className="flex items-center rounded-full bg-card px-[14px] py-[8px] text-[13px] font-normal text-muted shadow-xs border border-track/60">
          <span>{dateStr || `${mealType} · ${formattedDate}`}</span>
        </div>

        {/* Theme Switch & Settings visible on phone; on tablet/desktop handled by sidebar/rail */}
        <div className="flex items-center gap-1 sm:hidden">
          <ThemeSwitch />
          <Link
            href="/settings"
            aria-label="Settings"
            className="flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:text-ink"
          >
            <Settings className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </header>
  );
}
