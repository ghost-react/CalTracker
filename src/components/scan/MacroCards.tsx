interface MacroCardsProps {
  protein: number;
  carbs: number;
  fat: number;
  goals?: {
    protein: number;
    carbs: number;
    fat: number;
  };
}

/**
 * Responsive Macro Cards (UI Design Spec 5.6):
 * - 3 equal cards in a row
 * - 20px radius, 12px to 16px padding on desktop
 * - 6px progress bar on track background
 */
export function MacroCards({
  protein,
  carbs,
  fat,
  goals = { protein: 140, carbs: 200, fat: 65 },
}: MacroCardsProps) {
  const proteinPercent = Math.min(Math.round((protein / goals.protein) * 100), 100);
  const carbsPercent = Math.min(Math.round((carbs / goals.carbs) * 100), 100);
  const fatPercent = Math.min(Math.round((fat / goals.fat) * 100), 100);

  return (
    <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
      {/* Protein Card */}
      <div className="flex flex-col gap-1.5 rounded-macro bg-card p-3 shadow-xs sm:p-4">
        <span className="text-[12px] font-normal text-muted sm:text-[13px]">Protein</span>
        <div className="flex items-baseline gap-0.5">
          <span className="text-[20px] font-bold text-ink sm:text-[24px]">{Math.round(protein)}</span>
          <span className="text-[12px] text-muted sm:text-[13px]">g</span>
        </div>
        <div className="h-[6px] w-full rounded-[3px] bg-track overflow-hidden">
          <div
            className="h-full rounded-[3px] bg-ink transition-all duration-300"
            style={{ width: `${proteinPercent}%` }}
          />
        </div>
      </div>

      {/* Carbs Card */}
      <div className="flex flex-col gap-1.5 rounded-macro bg-card p-3 shadow-xs sm:p-4">
        <span className="text-[12px] font-normal text-muted sm:text-[13px]">Carbs</span>
        <div className="flex items-baseline gap-0.5">
          <span className="text-[20px] font-bold text-ink sm:text-[24px]">{Math.round(carbs)}</span>
          <span className="text-[12px] text-muted sm:text-[13px]">g</span>
        </div>
        <div className="h-[6px] w-full rounded-[3px] bg-track overflow-hidden">
          <div
            className="h-full rounded-[3px] bg-accent border-[1px] border-fixed-dark transition-all duration-300"
            style={{ width: `${carbsPercent}%` }}
          />
        </div>
      </div>

      {/* Fat Card */}
      <div className="flex flex-col gap-1.5 rounded-macro bg-card p-3 shadow-xs sm:p-4">
        <span className="text-[12px] font-normal text-muted sm:text-[13px]">Fat</span>
        <div className="flex items-baseline gap-0.5">
          <span className="text-[20px] font-bold text-ink sm:text-[24px]">{Math.round(fat)}</span>
          <span className="text-[12px] text-muted sm:text-[13px]">g</span>
        </div>
        <div className="h-[6px] w-full rounded-[3px] bg-track overflow-hidden">
          <div
            className="h-full rounded-[3px] bg-amber transition-all duration-300"
            style={{ width: `${fatPercent}%` }}
          />
        </div>
      </div>
    </div>
  );
}
