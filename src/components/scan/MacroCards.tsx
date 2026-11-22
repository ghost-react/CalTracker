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
 * Macro Cards (UI Design Spec 5.6)
 * - 3 equal cards in a row, 10px gap
 * - 20px radius, 12px padding
 * - 6px progress bar on `track` background
 * - Protein: ink
 * - Carbs: accent with 1px fixed-dark border
 * - Fat: amber (#E3A634)
 */
export function MacroCards({
  protein,
  carbs,
  fat,
  goals = { protein: 140, carbs: 200, fat: 65 }, // TODO: Phase 3 user profile targets
}: MacroCardsProps) {
  const proteinPercent = Math.min(Math.round((protein / goals.protein) * 100), 100);
  const carbsPercent = Math.min(Math.round((carbs / goals.carbs) * 100), 100);
  const fatPercent = Math.min(Math.round((fat / goals.fat) * 100), 100);

  return (
    <div className="grid grid-cols-3 gap-[10px]">
      {/* Protein Card */}
      <div className="flex flex-col gap-1.5 rounded-macro bg-card p-3 shadow-xs">
        <span className="text-[12px] font-normal text-muted">Protein</span>
        <div className="flex items-baseline gap-0.5">
          <span className="text-[20px] font-bold text-ink">{Math.round(protein)}</span>
          <span className="text-[12px] text-muted">g</span>
        </div>
        <div className="h-[6px] w-full rounded-[3px] bg-track overflow-hidden">
          <div
            className="h-full rounded-[3px] bg-ink transition-all duration-300"
            style={{ width: `${proteinPercent}%` }}
          />
        </div>
      </div>

      {/* Carbs Card */}
      <div className="flex flex-col gap-1.5 rounded-macro bg-card p-3 shadow-xs">
        <span className="text-[12px] font-normal text-muted">Carbs</span>
        <div className="flex items-baseline gap-0.5">
          <span className="text-[20px] font-bold text-ink">{Math.round(carbs)}</span>
          <span className="text-[12px] text-muted">g</span>
        </div>
        <div className="h-[6px] w-full rounded-[3px] bg-track overflow-hidden">
          <div
            className="h-full rounded-[3px] bg-accent border-[1px] border-fixed-dark transition-all duration-300"
            style={{ width: `${carbsPercent}%` }}
          />
        </div>
      </div>

      {/* Fat Card */}
      <div className="flex flex-col gap-1.5 rounded-macro bg-card p-3 shadow-xs">
        <span className="text-[12px] font-normal text-muted">Fat</span>
        <div className="flex items-baseline gap-0.5">
          <span className="text-[20px] font-bold text-ink">{Math.round(fat)}</span>
          <span className="text-[12px] text-muted">g</span>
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
