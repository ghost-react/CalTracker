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
      {/* Blurred Blobs behind glass - scaled for responsive widths */}
      <div
        className="pointer-events-none absolute -left-8 -top-8 h-[140px] w-[140px] rounded-full bg-accent blur-[24px] sm:h-[180px] sm:w-[180px] sm:blur-[32px] lg:h-[220px] lg:w-[220px]"
        style={{ opacity: "var(--blob-opacity)" }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-8 -right-6 h-[130px] w-[130px] rounded-full bg-amber blur-[26px] sm:h-[160px] sm:w-[160px] sm:blur-[34px] lg:h-[200px] lg:w-[200px]"
        style={{ opacity: "var(--blob-opacity)" }}
        aria-hidden="true"
      />

      {/* Glass Layer with plain CSS backdrop-filter fallback */}
      <div
        className="glass-panel absolute inset-0 rounded-[28px]"
        aria-hidden="true"
      />

      {/* Content Layer: Sticker strictly on the LEFT, Info on the RIGHT */}
      <div className="relative flex items-center gap-3.5 px-4 py-3 sm:gap-5 sm:px-6 sm:py-5 lg:gap-6">
        {children}
      </div>
    </div>
  );
}
