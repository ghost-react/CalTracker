"use client";

import { useState, useEffect } from "react";
import { MatchedFoodItem } from "@/lib/ai/types";
import { X, Check } from "lucide-react";

interface PortionEditorSheetProps {
  isOpen: boolean;
  item: MatchedFoodItem | null;
  onClose: () => void;
  onSave: (updatedItem: MatchedFoodItem) => void;
}

/**
 * Portion Editor Bottom Sheet (UI Design Spec 7 & Task 2.8)
 * - Accessible modal dialog with backdrop
 * - Numeric grams input and slider
 * - Live recalculation of calories and macros
 * - Serving unit presets (katori, cup, roti, etc.)
 */
export function PortionEditorSheet({
  isOpen,
  item,
  onClose,
  onSave,
}: PortionEditorSheetProps) {
  const [grams, setGrams] = useState(item?.grams || 100);
  const [selectedAlternative, setSelectedAlternative] = useState<string | null>(null);

  useEffect(() => {
    if (item) {
      setGrams(item.grams);
      setSelectedAlternative(null);
    }
  }, [item]);

  if (!isOpen || !item) return null;

  // Recalculate live macros based on current grams
  const ratio = grams / 100;
  // If base 100g numbers exist, calculate; otherwise scale from item.kcal / (item.grams / 100)
  const baseKcalPer100 = item.grams > 0 ? (item.kcal / item.grams) * 100 : 150;
  const baseProteinPer100 = item.grams > 0 ? (item.protein / item.grams) * 100 : 5;
  const baseCarbsPer100 = item.grams > 0 ? (item.carbs / item.grams) * 100 : 20;
  const baseFatPer100 = item.grams > 0 ? (item.fat / item.grams) * 100 : 5;

  const currentKcal = Math.round(baseKcalPer100 * ratio);
  const currentProtein = Math.round(baseProteinPer100 * ratio * 10) / 10;
  const currentCarbs = Math.round(baseCarbsPer100 * ratio * 10) / 10;
  const currentFat = Math.round(baseFatPer100 * ratio * 10) / 10;

  const handleSave = () => {
    onSave({
      ...item,
      name: selectedAlternative || item.name,
      grams,
      kcal: currentKcal,
      protein: currentProtein,
      carbs: currentCarbs,
      fat: currentFat,
      userEdited: true,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 backdrop-blur-xs transition-opacity">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="portion-editor-title"
        className="w-full max-w-[430px] rounded-t-[28px] bg-card p-6 shadow-2xl animate-in slide-in-from-bottom duration-200"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4">
          <h2 id="portion-editor-title" className="text-[18px] font-bold text-ink">
            Edit Portion
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close portion editor"
            className="flex h-11 w-11 items-center justify-center rounded-full text-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Current Food Name */}
        <div className="text-[16px] font-semibold text-ink">
          {selectedAlternative || item.name}
        </div>
        <p className="text-[12px] text-muted">
          Adjust portion grams or choose a standard serving
        </p>

        {/* Alternatives / Swap candidates (if any) */}
        {item.alternatives && item.alternatives.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="text-[12px] font-medium text-muted self-center">Not right?</span>
            {item.alternatives.map((alt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedAlternative(alt)}
                className={`rounded-full px-3 py-1 text-[12px] font-medium transition-colors ${
                  selectedAlternative === alt
                    ? "bg-accent text-fixed-dark border border-fixed-dark"
                    : "bg-bg text-ink border border-track hover:border-ink"
                }`}
              >
                {alt}
              </button>
            ))}
          </div>
        )}

        {/* Live Macro Display */}
        <div className="mt-5 grid grid-cols-4 gap-2 rounded-item bg-bg p-3 text-center">
          <div>
            <div className="text-[11px] text-muted">Calories</div>
            <div className="text-[16px] font-bold text-ink">{currentKcal}</div>
          </div>
          <div>
            <div className="text-[11px] text-muted">Protein</div>
            <div className="text-[16px] font-bold text-ink">{currentProtein}g</div>
          </div>
          <div>
            <div className="text-[11px] text-muted">Carbs</div>
            <div className="text-[16px] font-bold text-ink">{currentCarbs}g</div>
          </div>
          <div>
            <div className="text-[11px] text-muted">Fat</div>
            <div className="text-[16px] font-bold text-ink">{currentFat}g</div>
          </div>
        </div>

        {/* Portion Controls */}
        <div className="mt-6 flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <label htmlFor="grams-input" className="text-[14px] font-medium text-ink">
              Weight (grams)
            </label>
            <input
              id="grams-input"
              type="number"
              min="10"
              max="1500"
              value={grams}
              onChange={(e) => setGrams(Math.max(10, parseInt(e.target.value) || 0))}
              className="h-[44px] w-24 rounded-pill border border-track bg-card px-3 text-right text-[16px] font-bold text-ink focus:border-ink focus:outline-none"
            />
          </div>

          {/* Slider */}
          <input
            type="range"
            min="20"
            max="600"
            step="5"
            value={grams}
            onChange={(e) => setGrams(parseInt(e.target.value))}
            aria-label="Portion grams slider"
            className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-track accent-ink"
          />

          {/* Quick Serving Chips */}
          <div className="flex gap-2">
            {[50, 100, 150, 180, 250].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setGrams(preset)}
                className={`flex-1 rounded-pill py-1.5 text-[12px] font-medium transition-colors ${
                  grams === preset
                    ? "bg-ink text-bg"
                    : "bg-bg text-muted hover:text-ink border border-track"
                }`}
              >
                {preset}g
              </button>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="mt-8 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[48px] flex-1 items-center justify-center rounded-pill border border-track bg-bg text-[14px] font-semibold text-ink"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-pill bg-btn-bg text-[14px] font-bold text-btn-fg shadow-sm transition-opacity hover:opacity-90 active:scale-98"
          >
            <Check className="h-4 w-4" /> Done
          </button>
        </div>
      </div>
    </div>
  );
}
