interface StickerPhotoProps {
  src: string;
  alt: string;
  isCutout?: boolean;
}

/**
 * Responsive Cutout Sticker (UI Design Spec 5.4):
 * - Phone: 150 x 150 px
 * - Tablet: ~190-200 px
 * - Desktop: up to 220-240 px
 * - Pinned strictly on the LEFT inside the glass panel at every breakpoint
 * - Tilted: rotate(-6deg)
 * - White die-cut outline with drop-shadow
 */
export function StickerPhoto({ src, alt, isCutout = true }: StickerPhotoProps) {
  return (
    <div
      className="relative h-[150px] w-[150px] flex-none select-none transition-all duration-300 sm:h-[190px] sm:w-[190px] lg:h-[220px] lg:w-[220px] xl:h-[240px] xl:w-[240px]"
      style={{
        transform: "rotate(-6deg)",
        filter: "drop-shadow(0 6px 8px rgba(0,0,0,0.22))",
      }}
    >
      <div
        className={`relative h-full w-full overflow-hidden ${
          !isCutout ? "rounded-[24px] border-[6px] border-white" : ""
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          className="h-full w-full object-contain"
        />
      </div>
    </div>
  );
}
