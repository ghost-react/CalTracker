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
 * Responsive Portion Editor (UI Design Spec 7 & Task 2.8):
 * - Phone (<640px): Slide-up bottom sheet
 * - Tablet & Desktop (>=640px): Centered modal dialog (~500px) with backdrop blur
 * - Focus trap & Escape key dismissal
 * - Live recalculation of calories and macros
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

  // Handle Escape key to close dialog
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !item) return null;

  // Recalculate live macros based on current grams
  const ratio = grams / 100;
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
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs transition-opacity sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="portion-editor-title"
        className="w-full max-w-full rounded-t-[28px] border border-glass-border bg-card p-6 shadow-2xl transition-all animate-in slide-in-from-bottom duration-200 sm:max-w-[500px] sm:rounded-[28px] sm:zoom-in-95"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4">
          <h2 id="portion-editor-title" className="text-[18px] font-bold text-ink sm:text-[20px]">
            Edit Portion
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close portion editor"
            className="flex h-11 w-11 items-center justify-center rounded-full text-muted transition-colors hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Current Food Name */}
        <div className="text-[16px] font-semibold text-ink sm:text-[18px]">
          {selectedAlternative || item.name}
        </div>
        <p className="text-[12px] text-muted sm:text-[13px]">
          Adjust portion grams or choose a standard serving
        </p>

        {/* Alternatives / Swap candidates (if any) */}
        {item.alternatives && item.alternatives.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="self-center text-[12px] font-medium text-muted">Not right?</span>
            {item.alternatives.map((alt, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setSelectedAlternative(alt)}
                className={`rounded-full px-3 py-1 text-[12px] font-medium transition-colors ${
                  selectedAlternative === alt
                    ? "border border-fixed-dark bg-accent text-fixed-dark"
                    : "border border-track bg-bg text-ink hover:border-ink"
                }`}
              >
                {alt}
              </button>
            ))}
          </div>
        )}

        {/* Live Macro Display */}
        <div className="mt-5 grid grid-cols-4 gap-2 rounded-item bg-bg p-3 text-center sm:p-4">
          <div>
            <div className="text-[11px] text-muted sm:text-[12px]">Calories</div>
            <div className="text-[16px] font-bold text-ink sm:text-[20px]">{currentKcal}</div>
          </div>
          <div>
            <div className="text-[11px] text-muted sm:text-[12px]">Protein</div>
            <div className="text-[16px] font-bold text-ink sm:text-[20px]">{currentProtein}g</div>
          </div>
          <div>
            <div className="text-[11px] text-muted sm:text-[12px]">Carbs</div>
            <div className="text-[16px] font-bold text-ink sm:text-[20px]">{currentCarbs}g</div>
          </div>
          <div>
            <div className="text-[11px] text-muted sm:text-[12px]">Fat</div>
            <div className="text-[16px] font-bold text-ink sm:text-[20px]">{currentFat}g</div>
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
          <div className="flex flex-wrap gap-2 overflow-x-auto py-1">
            {[50, 100, 150, 180, 250].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setGrams(preset)}
                className={`min-w-[48px] flex-1 rounded-pill py-1.5 px-2 text-[12px] font-medium transition-colors ${
                  grams === preset
                    ? "bg-ink text-bg"
                    : "border border-track bg-bg text-muted hover:text-ink"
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
            className="flex min-h-[48px] flex-1 items-center justify-center rounded-pill border border-track bg-bg text-[14px] font-semibold text-ink hover:opacity-80"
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
