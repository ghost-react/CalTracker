interface InfoColumnProps {
  confidence: number;
  foodName: string;
  totalKcal: number;
  totalGrams: number;
  itemCount: number;
}

/**
 * Responsive Info Column beside the Sticker (UI Design Spec 5.5):
 * - Confidence chip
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
}: InfoColumnProps) {
  const confidencePercent = Math.round(confidence * 100);

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:gap-2">
      {/* Confidence Chip */}
      <div className="flex">
        <span className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold text-fixed-dark shadow-xs sm:text-[12px]">
          Identified · {confidencePercent}%
        </span>
      </div>

      {/* Food Name (wraps gracefully without overflow) */}
      <h1 className="text-[20px] font-bold leading-[1.15] tracking-tight text-ink break-words sm:text-[22px] lg:text-[26px]">
        {foodName}
      </h1>

      {/* Calories (Fluid size for hero number) */}
      <div className="flex items-baseline gap-1.5">
        <span className="text-[34px] font-bold leading-none text-ink sm:text-[40px] lg:text-[46px]">
          {totalKcal}
        </span>
        <span className="text-[14px] font-medium text-muted sm:text-[16px]">
          kcal
        </span>
      </div>

      {/* Portion Line */}
      <div className="flex items-center gap-1.5 text-[13px] font-normal text-muted sm:text-[14px]">
        <span>{totalGrams} g</span>
        <span>·</span>
        <span>
          {itemCount} {itemCount === 1 ? "item" : "items"}
        </span>
      </div>
    </div>
  );
}
