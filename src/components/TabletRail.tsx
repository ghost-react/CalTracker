"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Camera, BarChart2, Settings, PlusCircle } from "lucide-react";
import { ThemeSwitch } from "./ThemeSwitch";

/**
 * Tablet Slim Icon Rail (640px to 1023px)
 * Width: 72px, fixed to the left edge
 * Preserves vertical screen height for meal lists while keeping controls within comfortable thumb reach
 */
export function TabletRail() {
  const pathname = usePathname();

  const navLinks = [
    { href: "/", label: "Diary", icon: BookOpen },
    { href: "/insights", label: "Insights", icon: BarChart2 },
    { href: "/manual-entry", label: "Add Food", icon: PlusCircle },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  return (
    <aside
      aria-label="Tablet Rail Navigation"
      className="fixed left-0 top-0 bottom-0 z-40 hidden w-[72px] flex-col items-center justify-between border-r border-track bg-card/80 py-5 backdrop-blur-lg sm:flex lg:hidden"
    >
      <div className="flex flex-col items-center gap-5">
        {/* Brand Dot */}
        <Link
          href="/"
          aria-label="CalTracker Home"
          className="flex h-10 w-10 items-center justify-center rounded-full transition-opacity hover:opacity-90"
        >
          <div className="h-4 w-4 rounded-full border-[2px] border-fixed-dark bg-accent" />
        </Link>

        {/* Scan Button (Circular Lime Accent) */}
        <Link
          href="/scan"
          aria-label="Scan a meal"
          className="flex h-12 w-12 items-center justify-center rounded-full border border-fixed-dark bg-accent shadow-sm transition-transform hover:scale-105 active:scale-95"
        >
          <Camera className="h-5 w-5 stroke-[2.2px] text-fixed-dark" />
        </Link>

        {/* Nav Links */}
        <nav className="flex flex-col items-center gap-2 pt-2">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.label}
                className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors ${
                  isActive ? "bg-bg text-ink shadow-xs" : "text-muted hover:bg-bg/50 hover:text-ink"
                }`}
              >
                <Icon className={`h-5 w-5 ${isActive ? "text-ink stroke-[2.2px]" : "text-muted"}`} />
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Theme Switch at Bottom */}
      <div className="flex flex-col items-center">
        <ThemeSwitch />
      </div>
    </aside>
  );
}
