import { ReactNode } from "react";

interface GlassPanelProps {
  children: ReactNode;
}

/**
 * CalTracker Glass Photo Panel (UI Design Spec 5.3)
 * Container with 3 layers:
 * 1. Two blurred background blobs (Lime & Amber)
 * 2. Translucent glass layer with backdrop blur & top highlight
 * 3. Relative content layer (Sticker photo + Info column)
 */
export function GlassPanel({ children }: GlassPanelProps) {
  return (
    <div className="relative mt-1 overflow-hidden rounded-[28px]">
      {/* Blurred Blobs behind glass */}
      <div
        className="pointer-events-none absolute -left-6 -top-7 h-[130px] w-[130px] rounded-full bg-accent blur-[22px]"
        style={{ opacity: "var(--blob-opacity)" }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-7 -right-5 h-[120px] w-[120px] rounded-full bg-amber blur-[24px]"
        style={{ opacity: "var(--blob-opacity)" }}
        aria-hidden="true"
      />

      {/* Glass Layer */}
      <div
        className="absolute inset-0 rounded-[28px] border border-glass-border bg-glass-bg shadow-glass backdrop-blur-[16px] backdrop-saturate-[140%]"
        style={{
          boxSizing: "border-box",
        }}
        aria-hidden="true"
      />

      {/* Content */}
      <div className="relative flex items-center gap-[14px] px-[14px] py-3">
        {children}
      </div>
    </div>
  );
}
