"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Camera, BarChart2 } from "lucide-react";

/**
 * Bottom Navigation (per UI Design Spec 5.8a):
 * - Fixed bottom, 76px tall, card background, 28px rounded top corners
 * - 3 items: Diary, raised Scan button, Insights
 * - Scan button: 60x60px circle, accent fill, 2px fixed-dark border, camera icon (26px, 2px stroke, fixed dark), raised by margin-top: -28px
 */
export function BottomNav() {
  const pathname = usePathname();

  const isDiary = pathname === "/" || pathname.startsWith("/diary");
  const isInsights = pathname.startsWith("/insights");

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className="fixed bottom-0 left-0 right-0 z-50 flex h-[76px] items-center justify-center bg-card shadow-[0_-4px_20px_rgba(0,0,0,0.06)] sm:hidden"
      style={{ borderTopLeftRadius: "28px", borderTopRightRadius: "28px" }}
    >
      <div className="flex w-full max-w-[430px] items-center justify-between px-8">
        {/* Diary Tab */}
        <Link
          href="/"
          className={`flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors ${
            isDiary ? "text-ink font-semibold" : "text-muted hover:text-ink font-medium"
          }`}
        >
          <BookOpen className="h-5 w-5" />
          <span className="text-[13px]">Diary</span>
        </Link>

        {/* Raised Circular Lime Scan Button (60x60px, -28px raised) */}
        <Link
          href="/scan"
          aria-label="Scan a meal"
          className="group relative -mt-[28px] flex h-[60px] w-[60px] items-center justify-center rounded-full border-[2px] border-fixed-dark bg-accent shadow-lg transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2"
        >
          <Camera
            className="h-[26px] w-[26px] stroke-[2px] text-fixed-dark"
          />
        </Link>

        {/* Insights Tab */}
        <Link
          href="/insights"
          className={`flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors ${
            isInsights ? "text-ink font-semibold" : "text-muted hover:text-ink font-medium"
          }`}
        >
          <BarChart2 className="h-5 w-5" />
          <span className="text-[13px]">Insights</span>
        </Link>
      </div>
    </nav>
  );
}
