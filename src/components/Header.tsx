"use client";

import Link from "next/link";
import { ThemeSwitch } from "./ThemeSwitch";
import { Settings } from "lucide-react";

interface HeaderProps {
  mealType?: string;
  dateStr?: string;
}

/**
 * CalTracker Header (per UI Design Spec 5.1):
 * - Logo: 14px circle in accent color with 2px fixed-dark border, then "CalTracker" (22px bold)
 * - Date pill: card background, 8px/14px padding, full radius, e.g. "Lunch · 21 Nov"
 * - Dark-mode switch: accessible switch button
 * - Settings link
 */
export function Header({ mealType = "Lunch", dateStr }: HeaderProps) {
  // Format current date if not provided (e.g. "21 Nov")
  const formattedDate = dateStr || new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
  }).format(new Date());

  return (
    <header className="flex w-full items-center justify-between py-1">
      {/* Logo */}
      <Link
        href="/"
        className="flex items-center gap-2 transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2"
      >
        <div className="h-[14px] w-[14px] rounded-full border-[2px] border-fixed-dark bg-accent" />
        <span className="text-[22px] font-bold tracking-tight text-ink">
          CalTracker
        </span>
      </Link>

      {/* Date Pill & Dark-mode switch & Settings */}
      <div className="flex items-center gap-1.5">
        <div className="flex items-center rounded-full bg-card px-[14px] py-[8px] text-[13px] font-normal text-muted shadow-xs">
          <span>{`${mealType} · ${formattedDate}`}</span>
        </div>
        <ThemeSwitch />
        <Link
          href="/settings"
          aria-label="Settings"
          className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:text-ink transition-colors"
        >
          <Settings className="h-4 w-4" />
        </Link>
      </div>
    </header>
  );
}
