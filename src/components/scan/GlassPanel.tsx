import { ReactNode } from "react";

interface GlassPanelProps {
  children: ReactNode;
  className?: string;
}

/**
 * CalTracker Responsive Frosted Glass Photo Panel (UI Design Spec 5.3):
 * 1. Two blurred background blobs (Lime & Amber) that scale responsively with the panel
 * 2. Translucent glass layer with backdrop blur & top highlight
 * 3. Relative content layer (Cutout sticker on the LEFT + Info column on the RIGHT)
 */
export function GlassPanel({ children, className = "" }: GlassPanelProps) {
  return (
    <div className={`relative mt-1 overflow-hidden rounded-[28px] ${className}`}>
      {/* Blurred Blobs behind glass (Desktop: Lime 170px left -30px top -34px blur 26px; Amber 150px right -24px bottom -34px blur 28px) */}
      <div
        className="pointer-events-none absolute -left-8 -top-8 h-[140px] w-[140px] rounded-full bg-accent blur-[24px] sm:h-[160px] sm:w-[160px] lg:-left-[30px] lg:-top-[34px] lg:h-[170px] lg:w-[170px] lg:blur-[26px]"
        style={{ opacity: "var(--blob-opacity)" }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-8 -right-6 h-[130px] w-[130px] rounded-full bg-amber blur-[26px] sm:h-[140px] sm:w-[140px] lg:-bottom-[34px] lg:-right-[24px] lg:h-[150px] lg:w-[150px] lg:blur-[28px]"
        style={{ opacity: "var(--blob-opacity)" }}
        aria-hidden="true"
      />

      {/* Glass Layer with plain CSS backdrop-filter fallback */}
      <div
        className="glass-panel absolute inset-0 rounded-[28px]"
        aria-hidden="true"
      />

      {/* Content Layer: Sticker strictly on the LEFT, Info on the RIGHT (Desktop: padding 24px 20px, 16px gap) */}
      <div className="relative flex items-center gap-3.5 px-4 py-3 sm:gap-5 sm:px-6 sm:py-5 lg:gap-4 lg:p-[24px_20px]">
        {children}
      </div>
    </div>
  );
}
