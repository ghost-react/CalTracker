"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Camera, BarChart2, Settings, PlusCircle } from "lucide-react";
import { ThemeSwitch } from "./ThemeSwitch";

/**
 * Desktop Left Sidebar (>= 1024px)
 * Width: 240px, fixed to the left viewport edge
 * Logo, primary Scan button, navigation links, theme switch, settings
 */
export function Sidebar() {
  const pathname = usePathname();

  const navLinks = [
    { href: "/", label: "Diary", icon: BookOpen },
    { href: "/insights", label: "Insights", icon: BarChart2 },
    { href: "/manual-entry", label: "Add Food", icon: PlusCircle },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  return (
    <aside
      aria-label="Desktop Sidebar Navigation"
      className="fixed left-0 top-0 bottom-0 z-40 hidden w-[240px] flex-col justify-between border-r border-track bg-card/80 p-5 backdrop-blur-lg lg:flex"
    >
      <div className="flex flex-col gap-6">
        {/* Brand Logo */}
        <Link
          href="/"
          className="flex items-center gap-2.5 transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
        >
          <div className="h-4 w-4 rounded-full border-[2px] border-fixed-dark bg-accent" />
          <span className="text-[22px] font-bold tracking-tight text-ink">
            CalTracker
          </span>
        </Link>

        {/* Primary Scan Button (Prominent Lime Accent) */}
        <Link
          href="/scan"
          className="group flex h-12 w-full items-center justify-center gap-2 rounded-full border border-fixed-dark bg-accent text-[15px] font-bold text-fixed-dark shadow-sm transition-all hover:opacity-90 active:scale-98 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2"
        >
          <Camera className="h-5 w-5 stroke-[2.2px] text-fixed-dark" />
          <span>Scan a Meal</span>
        </Link>

        {/* Navigation Items */}
        <nav className="flex flex-col gap-1.5 pt-2">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex h-11 items-center gap-3 rounded-full px-4 text-[14px] font-medium transition-colors ${
                  isActive
                    ? "bg-bg font-bold text-ink shadow-xs"
                    : "text-muted hover:bg-bg/50 hover:text-ink"
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? "text-ink stroke-[2.2px]" : "text-muted"}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer Controls: Theme Switch & Terms */}
      <div className="flex flex-col gap-3 border-t border-track/60 pt-4">
        <div className="flex items-center justify-between px-2">
          <span className="text-xs font-medium text-muted">Theme</span>
          <ThemeSwitch />
        </div>
        <div className="flex items-center justify-between px-2 text-[11px] text-muted">
          <Link href="/privacy" className="hover:text-ink hover:underline">
            Privacy
          </Link>
          <span>·</span>
          <Link href="/terms" className="hover:text-ink hover:underline">
            Terms
          </Link>
          <span>·</span>
          <Link href="/about-estimates" className="hover:text-ink hover:underline">
            About
          </Link>
        </div>
      </div>
    </aside>
  );
}
