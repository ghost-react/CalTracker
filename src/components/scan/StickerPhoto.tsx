interface StickerPhotoProps {
  src: string;
  alt: string;
  isCutout?: boolean;
}

/**
 * Cutout Sticker (UI Design Spec 5.4)
 * - Size: 150 x 150 px, flex: none
 * - Tilted: rotate(-6deg)
 * - Shadow: drop-shadow(0 6px 8px rgba(0,0,0,0.22))
 * - White outline: 8px visible outline
 */
export function StickerPhoto({ src, alt, isCutout = true }: StickerPhotoProps) {
  return (
    <div
      className="relative h-[150px] w-[150px] flex-none select-none transition-transform duration-300"
      style={{
        transform: "rotate(-6deg)",
        filter: "drop-shadow(0 6px 8px rgba(0,0,0,0.22))",
      }}
    >
      {/* If it's a raw un-bordered fallback image, add white border wrapper */}
      <div className={`relative h-full w-full overflow-hidden ${!isCutout ? "rounded-[24px] border-[6px] border-white" : ""}`}>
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
