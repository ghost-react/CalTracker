"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BookOpen, Camera, BarChart2, Settings, Download, Trash2, Shield, X, LogOut } from "lucide-react";
import { ThemeSwitch } from "./ThemeSwitch";
import { createClient } from "@/lib/supabase/client";

/**
 * Desktop Left Sidebar (>= 1024px)
 * Approved design specs:
 * - 240px wide, full height, background = card token, padding 28px 20px, 8px gap
 * - Logo row: lime dot with 2px dark border + "CalTracker" (22px bold), 20px margin below
 * - "Scan meal" button: lime accent, 2px fixed-dark border, fully round, min height 48px,
 *   15px bold fixed-dark text, camera icon (20px, 2px stroke) before label
 * - Nav items Diary, Insights, Settings: transparent, muted text, 15px weight 500,
 *   min height 44px, horizontal padding 16px, left aligned, 8px extra space above first.
 *   Active state: card/track highlight pill plus ink text
 * - Spacer, then row with label "Dark mode" (14px, muted) and accessible switch
 * - Bottom: account row with top border (track color), 36px lime circle with initial
 *   and label "Account" (14px, weight 500) that opens the account menu
 */
export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  const navLinks = [
    { href: "/", label: "Diary", icon: BookOpen },
    { href: "/insights", label: "Insights", icon: BarChart2 },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

  // Fetch current authenticated user
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setUserEmail(data.user?.email || null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserEmail(session?.user?.email || null);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const handleSignOut = async () => {
    setIsAccountMenuOpen(false);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  // Close account menu on outside click or Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isAccountMenuOpen) {
        setIsAccountMenuOpen(false);
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target as Node)) {
        setIsAccountMenuOpen(false);
      }
    };

    if (isAccountMenuOpen) {
      window.addEventListener("keydown", handleKeyDown);
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isAccountMenuOpen]);

  const userInitial = userEmail ? userEmail.charAt(0).toUpperCase() : "U";

  return (
    <aside
      aria-label="Desktop Sidebar Navigation"
      className="fixed left-0 top-0 bottom-0 z-40 hidden w-[240px] flex-col justify-between border-r border-track bg-card p-[28px_20px] gap-2 lg:flex"
    >
      <div className="flex flex-col">
        {/* Logo row: lime dot with 2px dark border + "CalTracker", 22px bold, 20px below it */}
        <Link
          href="/"
          className="mb-5 flex items-center gap-2.5 transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
        >
          <div className="h-3.5 w-3.5 rounded-full border-[2px] border-fixed-dark bg-accent" />
          <span className="text-[22px] font-bold tracking-tight text-ink">
            CalTracker
          </span>
        </Link>

        {/* "Scan meal" button: lime accent, 2px fixed-dark border, fully round, min-h 48px, 15px bold text */}
        <Link
          href="/scan"
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border-2 border-fixed-dark bg-accent text-[15px] font-bold text-fixed-dark shadow-xs transition-transform hover:opacity-90 active:scale-98 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2"
        >
          <Camera className="h-5 w-5 stroke-2 text-fixed-dark" />
          <span>Scan meal</span>
        </Link>

        {/* Nav items Diary, Insights, Settings (8px extra space above first) */}
        <nav className="mt-2 flex flex-col gap-1">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-[44px] items-center gap-3 rounded-full px-4 text-[15px] font-medium transition-colors ${
                  isActive
                    ? "bg-track/70 font-bold text-ink shadow-2xs"
                    : "text-muted hover:bg-track/30 hover:text-ink"
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? "text-ink stroke-[2.2px]" : "text-muted"}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Dark mode row: 14px muted label + accessible switch */}
      <div className="flex items-center justify-between px-2 py-1">
        <span className="text-[14px] font-normal text-muted">Dark mode</span>
        <ThemeSwitch />
      </div>

      {/* Bottom Account Row: top border (track color), 36px lime circle with initial, label "Account" (14px weight 500) */}
      <div ref={accountMenuRef} className="relative border-t border-track pt-3">
        <button
          type="button"
          onClick={() => setIsAccountMenuOpen((prev) => !prev)}
          aria-expanded={isAccountMenuOpen}
          aria-haspopup="true"
          className="flex w-full items-center gap-3 rounded-full p-1.5 transition-colors hover:bg-track/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
        >
          <div className="flex h-9 w-9 flex-none items-center justify-center rounded-full border border-fixed-dark/30 bg-accent text-[14px] font-bold text-fixed-dark">
            {userInitial}
          </div>
          <div className="flex flex-col text-left overflow-hidden">
            <span className="text-[14px] font-medium text-ink truncate">
              {userEmail ? userEmail.split("@")[0] : "Account"}
            </span>
          </div>
        </button>

        {/* Account Menu Popover */}
        {isAccountMenuOpen && (
          <div className="absolute bottom-full left-0 mb-2 w-full rounded-item border border-track bg-card p-2 shadow-lg animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-2 py-1.5 border-b border-track/60 text-[11px] font-bold uppercase tracking-wider text-muted">
              <span className="truncate max-w-[150px]">{userEmail || "My Profile"}</span>
              <button
                type="button"
                onClick={() => setIsAccountMenuOpen(false)}
                aria-label="Close menu"
                className="text-muted hover:text-ink"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex flex-col gap-0.5 pt-1 text-[13px]">
              <Link
                href="/settings"
                onClick={() => setIsAccountMenuOpen(false)}
                className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-ink hover:bg-track/40 transition-colors"
              >
                <Settings className="h-4 w-4 text-muted" /> Preferences
              </Link>
              <a
                href="/api/account/export"
                download
                className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-ink hover:bg-track/40 transition-colors"
              >
                <Download className="h-4 w-4 text-muted" /> Export data
              </a>
              <Link
                href="/privacy"
                onClick={() => setIsAccountMenuOpen(false)}
                className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-ink hover:bg-track/40 transition-colors"
              >
                <Shield className="h-4 w-4 text-muted" /> Privacy policy
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-ink hover:bg-track/40 transition-colors"
              >
                <LogOut className="h-4 w-4 text-muted" /> Sign out
              </button>
              <Link
                href="/settings"
                onClick={() => setIsAccountMenuOpen(false)}
                className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-red-500 hover:bg-red-500/10 transition-colors border-t border-track/60 mt-1"
              >
                <Trash2 className="h-4 w-4" /> Delete account
              </Link>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
