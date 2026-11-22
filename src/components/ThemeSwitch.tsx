"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

/**
 * Accessible Dark-Mode Switch conforming to UI Design Spec 5.2:
 * - Outer hit area: >= 52 x 44 px, transparent
 * - Track: 44 x 26 px, 13px radius, 1.5px border in `ink`
 * - Light mode: track fill transparent, knob left 2px
 * - Dark mode: track fill accent (#C6F432), knob left 20px
 * - Knob: 19 x 19 px circle, fixed #1B1B18, 2px from top
 * - Attributes: role="switch", aria-checked, aria-label="Dark mode"
 */
export function ThemeSwitch() {
  const { setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div
        className="flex h-[44px] w-[52px] items-center justify-center"
        aria-hidden="true"
      >
        <div className="h-[26px] w-[44px] rounded-[13px] border-[1.5px] border-ink opacity-40" />
      </div>
    );
  }

  const isDark = resolvedTheme === "dark";

  const toggleTheme = () => {
    setTheme(isDark ? "light" : "dark");
  };

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label="Dark mode"
      onClick={toggleTheme}
      className="group relative flex h-[44px] min-w-[52px] cursor-pointer items-center justify-center bg-transparent transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2"
    >
      {/* 44 x 26 px Switch Track */}
      <div
        className={`relative h-[26px] w-[44px] rounded-[13px] border-[1.5px] border-ink transition-colors duration-200 ${
          isDark ? "bg-accent" : "bg-transparent"
        }`}
      >
        {/* 19 x 19 px Switch Knob (Fixed #1B1B18) */}
        <div
          className={`absolute top-[2px] h-[19px] w-[19px] rounded-full bg-fixed-dark transition-transform duration-200 ease-out`}
          style={{
            transform: isDark ? "translateX(20px)" : "translateX(2px)",
          }}
        />
      </div>
    </button>
  );
}
