interface InfoColumnProps {
  confidence: number;
  foodName: string;
  totalKcal: number;
  totalGrams: number;
  itemCount: number;
  isTypedEntry?: boolean;
}

/**
 * Responsive Info Column beside the Sticker (UI Design Spec 5.5):
 * - Confidence chip or "From your search" badge
 * - Food name: 20px on phone, scaling up to 24px bold on desktop
 * - Calories number: 34px bold on phone, fluid scaling to 44px on desktop
 * - Portion summary line
 */
export function InfoColumn({
  confidence,
  foodName,
  totalKcal,
  totalGrams,
  itemCount,
  isTypedEntry = false,
}: InfoColumnProps) {
  const confidencePercent = Math.round(confidence * 100);

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:gap-2">
      {/* Source / Confidence Chip */}
      <div className="flex">
        <span className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold text-fixed-dark shadow-xs sm:text-[12px]">
          {isTypedEntry ? "From your search" : `Identified · ${confidencePercent}%`}
        </span>
      </div>

      {/* Food Name (22px bold, line-height 1.15, wraps gracefully) */}
      <h1 className="text-[20px] font-bold leading-[1.15] tracking-tight text-ink break-words lg:text-[22px]">
        {foodName}
      </h1>

      {/* Calories: 44px bold with a 15px muted "kcal" */}
      <div className="flex items-baseline gap-1.5">
        <span className="text-[34px] font-bold leading-none text-ink lg:text-[44px]">
          {totalKcal}
        </span>
        <span className="text-[14px] font-medium text-muted lg:text-[15px]">
          kcal
        </span>
      </div>

      {/* Sub line: "330 g · 2 items · estimate" (13px muted) */}
      <div className="flex items-center gap-1.5 text-[13px] font-normal text-muted">
        <span>{totalGrams} g</span>
        <span>·</span>
        <span>
          {itemCount} {itemCount === 1 ? "item" : "items"}
        </span>
        <span>·</span>
        <span>estimate</span>
      </div>
    </div>
  );
}
