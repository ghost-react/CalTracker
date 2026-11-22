interface InfoColumnProps {
  confidence: number;
  foodName: string;
  totalKcal: number;
  totalGrams: number;
  itemCount: number;
}

/**
 * Info Column beside the Sticker (UI Design Spec 5.5)
 * - Confidence chip: accent bg, fixed dark text, 11px bold, full radius
 * - Food name: 20px bold
 * - Calories: 34px bold number with 14px "kcal"
 * - Portion line: e.g. "330 g · 2 items"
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
    <div className="flex flex-1 flex-col gap-1.5">
      {/* Confidence Chip */}
      <div className="flex">
        <span className="rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold text-fixed-dark shadow-xs">
          Identified · {confidencePercent}%
        </span>
      </div>

      {/* Food Name */}
      <h1 className="text-[20px] font-bold leading-[1.15] tracking-tight text-ink">
        {foodName}
      </h1>

      {/* Calories */}
      <div className="flex items-baseline gap-1.5">
        <span className="text-[34px] font-bold leading-none text-ink">
          {totalKcal}
        </span>
        <span className="text-[14px] font-medium text-muted">kcal</span>
      </div>

      {/* Portion Line */}
      <div className="flex items-center gap-1.5 text-[13px] font-normal text-muted">
        <span>{totalGrams} g</span>
        <span>·</span>
        <span>{itemCount} {itemCount === 1 ? "item" : "items"}</span>
        <span>·</span>
        <span className="text-[11px] italic opacity-85">est.</span>
      </div>
    </div>
  );
}
