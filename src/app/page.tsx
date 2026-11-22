"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { AppShell } from "@/components/AppShell";
import { ChevronLeft, ChevronRight, Plus, Camera, Trash2, Edit2, X, Eye } from "lucide-react";
import { MacroCards } from "@/components/scan/MacroCards";
import { PortionEditorSheet } from "@/components/scan/PortionEditorSheet";
import { FoodImageTile } from "@/components/food/FoodImageTile";
import { LoggedMealEntry, MealType } from "@/lib/entries/types";
import { MatchedFoodItem } from "@/lib/ai/types";
import { format, addDays, subDays, isToday } from "date-fns";

export default function DiaryPage() {
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [entries, setEntries] = useState<LoggedMealEntry[]>([]);
  const [dailyTotals, setDailyTotals] = useState({ kcal: 0, protein: 0, carbs: 0, fat: 0 });
  const [goals, setGoals] = useState({ kcal: 2000, protein: 140, carbs: 200, fat: 65, isUnder18: false });
  const [, setLoading] = useState(true);

  // Undo Toast state
  const [undoToast, setUndoToast] = useState<{ entry: LoggedMealEntry; message: string } | null>(null);

  // Portion edit state
  const [editingItem, setEditingItem] = useState<{ entryId: string; itemIndex: number; item: MatchedFoodItem } | null>(null);

  // Desktop right-hand side panel entry details state
  const [selectedDetailEntry, setSelectedDetailEntry] = useState<LoggedMealEntry | null>(null);

  // Keyboard accessibility: Escape closes detail side panel
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && selectedDetailEntry) {
        setSelectedDetailEntry(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedDetailEntry]);

  const formattedDateStr = format(currentDate, "yyyy-MM-dd");
  const isCurrentDayToday = isToday(currentDate);

  // Fetch entries for the selected date & user goals
  const fetchDiaryData = useCallback(async () => {
    setLoading(true);
    try {
      const [entriesRes, goalsRes] = await Promise.all([
        fetch(`/api/entries?date=${formattedDateStr}`),
        fetch("/api/profile"),
      ]);

      if (entriesRes.ok) {
        const data = await entriesRes.json();
        setEntries(data.entries || []);
        setDailyTotals(data.totals || { kcal: 0, protein: 0, carbs: 0, fat: 0 });
      }

      if (goalsRes.ok) {
        const data = await goalsRes.json();
        if (data.goals) setGoals(data.goals);
      }
    } catch (err) {
      console.error("Failed to load diary data", err);
    } finally {
      setLoading(false);
    }
  }, [formattedDateStr]);

  useEffect(() => {
    fetchDiaryData();
  }, [fetchDiaryData]);

  // Date Navigation
  const handlePrevDay = () => setCurrentDate((prev) => subDays(prev, 1));
  const handleNextDay = () => {
    if (!isCurrentDayToday) {
      setCurrentDate((prev) => addDays(prev, 1));
    }
  };

  // Delete Meal Entry
  const handleDeleteEntry = async (entry: LoggedMealEntry) => {
    if (!confirm(`Delete this ${entry.mealType} entry?`)) return;

    try {
      const res = await fetch(`/api/entries/${entry.id}`, { method: "DELETE" });
      if (res.ok) {
        setUndoToast({
          entry,
          message: `${entry.mealType.charAt(0).toUpperCase() + entry.mealType.slice(1)} entry deleted`,
        });
        fetchDiaryData();

        setTimeout(() => {
          setUndoToast(null);
        }, 5000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Undo Delete
  const handleUndoDelete = async () => {
    if (!undoToast) return;
    try {
      await fetch("/api/entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mealType: undoToast.entry.mealType,
          loggedAt: undoToast.entry.loggedAt,
          source: undoToast.entry.source,
          items: undoToast.entry.items,
        }),
      });
      setUndoToast(null);
      fetchDiaryData();
    } catch (err) {
      console.error(err);
    }
  };

  // Save updated portion
  const handleSavePortionEdit = async (updated: MatchedFoodItem) => {
    if (!editingItem) return;
    const parentEntry = entries.find((e) => e.id === editingItem.entryId);
    if (!parentEntry) return;

    const newItems = [...parentEntry.items];
    newItems[editingItem.itemIndex] = {
      id: newItems[editingItem.itemIndex].id,
      name: updated.name,
      grams: updated.grams,
      kcal: updated.kcal,
      protein: updated.protein,
      carbs: updated.carbs,
      fat: updated.fat,
      userEdited: true,
    };

    try {
      await fetch(`/api/entries/${parentEntry.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: newItems }),
      });
      setEditingItem(null);
      fetchDiaryData();
    } catch (err) {
      console.error(err);
    }
  };

  // Calculate calories remaining vs over
  const kcalDiff = goals.kcal - dailyTotals.kcal;
  const isOverKcal = kcalDiff < 0;
  const progressPercent = goals.kcal > 0 ? Math.min(Math.round((dailyTotals.kcal / goals.kcal) * 100), 100) : 0;

  const mealTypes: MealType[] = ["breakfast", "lunch", "dinner", "snack"];

  return (
    <AppShell
      mealType="Diary"
      dateStr={isCurrentDayToday ? `Today · ${format(currentDate, "d MMM")}` : format(currentDate, "EEE · d MMM")}
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:gap-8 lg:items-start">
        {/* Left Pane on Desktop (about 360px, sticky): Date Nav, Calorie Summary & Macro Progress */}
        <div className="flex flex-col gap-4 lg:w-[360px] lg:flex-none lg:sticky lg:top-8 lg:self-start">
          {/* Top Date Navigation Bar */}
          <div className="flex items-center justify-between rounded-pill bg-card px-3 py-2 shadow-xs border border-track">
            <button
              type="button"
              onClick={handlePrevDay}
              aria-label="Previous day"
              className="flex h-9 w-9 items-center justify-center rounded-full text-ink hover:bg-bg transition-colors"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-1.5 text-[14px] font-bold text-ink">
              <span>
                {isCurrentDayToday ? "Today, " : ""}
                {format(currentDate, "EEEE, d MMMM")}
              </span>
            </div>

            <button
              type="button"
              onClick={handleNextDay}
              disabled={isCurrentDayToday}
              aria-label="Next day"
              className={`flex h-9 w-9 items-center justify-center rounded-full text-ink transition-colors ${
                isCurrentDayToday ? "opacity-30 cursor-not-allowed" : "hover:bg-bg"
              }`}
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          {/* Daily Summary Card (24px radius) */}
          <section className="rounded-item bg-card p-5 shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[12px] font-normal uppercase tracking-wider text-muted">
                  Calories Consumed
                </span>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-[34px] sm:text-[38px] lg:text-[42px] font-bold leading-none text-ink">
                    {dailyTotals.kcal}
                  </span>
                  <span className="text-[14px] font-medium text-muted">
                    / {goals.kcal} kcal
                  </span>
                </div>
              </div>

              {/* Calorie Left / Over badge */}
              <div className="text-right">
                <span
                  className={`inline-block rounded-full px-3 py-1 text-[12px] font-bold ${
                    isOverKcal
                      ? "bg-amber/20 text-ink border border-amber/40"
                      : "bg-accent text-fixed-dark"
                  }`}
                >
                  {isOverKcal ? `${Math.abs(kcalDiff)} kcal over` : `${kcalDiff} kcal left`}
                </span>
              </div>
            </div>

            {/* Calorie Progress Bar */}
            <div className="h-[8px] w-full rounded-full bg-track overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isOverKcal ? "bg-amber" : "bg-ink"
                }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {/* Macro Cards */}
            <MacroCards
              protein={dailyTotals.protein}
              carbs={dailyTotals.carbs}
              fat={dailyTotals.fat}
              goals={{ protein: goals.protein, carbs: goals.carbs, fat: goals.fat }}
            />
          </section>
        </div>

        {/* Right Pane on Desktop: Grouped Meal Sections */}
        <div className="flex flex-col gap-4 flex-1 min-w-0">
          {mealTypes.map((type) => {
            const mealEntries = entries.filter((e) => e.mealType === type);
            const mealKcal = mealEntries.reduce((acc, e) => acc + e.totalKcal, 0);

            return (
              <div key={type} className="flex flex-col gap-2">
                {/* Section Title */}
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-[15px] sm:text-[16px] font-bold capitalize text-ink">
                    {type}
                  </h2>
                  <span className="text-[13px] font-semibold text-muted">
                    {mealKcal > 0 ? `${mealKcal} kcal` : ""}
                  </span>
                </div>

                {/* Entries for this meal */}
                {mealEntries.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    {mealEntries.map((entry) => (
                      <div
                        key={entry.id}
                        className="rounded-item bg-card p-3.5 sm:p-4 shadow-xs border border-track flex flex-col gap-2"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-3">
                            {/* Sticker, Illustration Thumbnail or Icon */}
                            <div className="flex h-11 w-11 sm:h-12 sm:w-12 flex-none items-center justify-center rounded-xl overflow-hidden">
                              {entry.stickerPath ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={entry.stickerPath}
                                  alt="Meal thumbnail"
                                  className="h-full w-full object-cover rounded-xl border border-track"
                                />
                              ) : (
                                <FoodImageTile
                                  foodName={entry.items[0]?.name || "Meal"}
                                  size="small"
                                />
                              )}
                            </div>

                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-[14px] sm:text-[15px] font-bold text-ink">
                                  {entry.items.map((i) => i.name).join(" + ")}
                                </span>
                                <span className="rounded-full bg-bg px-2 py-0.5 text-[10px] font-bold uppercase text-muted">
                                  {entry.source}
                                </span>
                              </div>
                              <span className="text-[12px] text-muted">
                                {entry.totalKcal} kcal · P: {entry.totalProtein}g · C: {entry.totalCarbs}g · F: {entry.totalFat}g
                              </span>
                            </div>
                          </div>

                          {/* Entry actions: View details in side panel & Delete */}
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setSelectedDetailEntry(entry)}
                              aria-label={`View details for ${entry.mealType} entry`}
                              className="text-muted hover:text-ink p-1 rounded-full transition-colors"
                              title="View details"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteEntry(entry)}
                              aria-label={`Delete ${entry.mealType} entry`}
                              className="text-muted hover:text-red-500 p-1 rounded-full transition-colors"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        {/* Item rows with Edit buttons */}
                        <div className="divide-y divide-track/60 pt-1 border-t border-track/60">
                          {entry.items.map((item, idx) => (
                            <div key={idx} className="flex items-center justify-between py-1.5 text-[13px]">
                              <span className="text-ink">
                                {item.name} <span className="text-muted text-[11px]">({item.grams}g)</span>
                              </span>
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-ink">{item.kcal} kcal</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditingItem({
                                      entryId: entry.id,
                                      itemIndex: idx,
                                      item: {
                                        name: item.name,
                                        detectedName: item.name,
                                        confidence: 1.0,
                                        alternatives: [],
                                        grams: item.grams,
                                        kcal: item.kcal,
                                        protein: item.protein,
                                        carbs: item.carbs,
                                        fat: item.fat,
                                        source: entry.source,
                                        atwaterValid: true,
                                      },
                                    })
                                  }
                                  className="text-muted hover:text-ink p-1"
                                  aria-label={`Edit ${item.name}`}
                                >
                                  <Edit2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  /* Empty state for this meal */
                  <div className="flex items-center justify-between rounded-item bg-card p-3.5 sm:p-4 shadow-xs border border-dashed border-track">
                    <span className="text-[13px] text-muted">Nothing logged yet</span>
                    <div className="flex items-center gap-1.5">
                      <Link
                        href="/scan"
                        className="flex h-[36px] items-center gap-1 rounded-pill bg-bg px-3 text-[12px] font-bold text-ink border border-track hover:border-ink transition-colors"
                      >
                        <Camera className="h-3.5 w-3.5" /> Scan
                      </Link>
                      <Link
                        href="/manual-entry"
                        className="flex h-[36px] items-center gap-1 rounded-pill bg-btn-bg px-3 text-[12px] font-bold text-btn-fg shadow-xs transition-opacity hover:opacity-90"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Undo Toast */}
      {undoToast && (
        <div className="fixed bottom-20 sm:bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-pill bg-fixed-dark px-4 py-2.5 text-[13px] text-white shadow-lg animate-in fade-in slide-in-from-bottom duration-200">
          <span>{undoToast.message}</span>
          <button
            type="button"
            onClick={handleUndoDelete}
            className="font-bold text-accent underline hover:opacity-90"
          >
            Undo
          </button>
        </div>
      )}

      {/* Portion Editor Bottom Sheet / Dialog */}
      <PortionEditorSheet
        isOpen={editingItem !== null}
        item={editingItem ? editingItem.item : null}
        onClose={() => setEditingItem(null)}
        onSave={handleSavePortionEdit}
      />

      {/* Entry Details Right-Hand Side Panel (Desktop & Tablet) */}
      {selectedDetailEntry && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Entry details"
          className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedDetailEntry(null);
          }}
        >
          <div className="flex h-full w-full max-w-[420px] flex-col justify-between overflow-y-auto border-l border-track bg-card p-6 shadow-2xl animate-in slide-in-from-right duration-200">
            <div className="flex flex-col gap-5">
              {/* Header */}
              <div className="flex items-center justify-between border-b border-track pb-3">
                <div className="flex items-center gap-2">
                  <span className="text-[18px] font-bold capitalize text-ink">
                    {selectedDetailEntry.mealType} Details
                  </span>
                  <span className="rounded-full bg-bg px-2.5 py-0.5 text-[11px] font-bold uppercase text-muted">
                    {selectedDetailEntry.source}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedDetailEntry(null)}
                  aria-label="Close details"
                  className="rounded-full p-1 text-muted hover:text-ink transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Photo / Sticker / Illustration */}
              {selectedDetailEntry.stickerPath ? (
                <div className="flex h-[180px] w-full items-center justify-center rounded-2xl bg-bg border border-track p-2 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={selectedDetailEntry.stickerPath}
                    alt="Meal sticker"
                    className="h-full w-full object-contain"
                  />
                </div>
              ) : (
                <div className="flex w-full items-center justify-center py-2">
                  <FoodImageTile
                    foodName={selectedDetailEntry.items[0]?.name || "Meal"}
                    showActions={true}
                    onUseOwnPhoto={() => {
                      window.location.href = "/scan";
                    }}
                  />
                </div>
              )}

              {/* Nutrition Summary */}
              <div className="rounded-2xl border border-track bg-bg/50 p-4">
                <span className="text-[12px] font-medium text-muted">Total Calories</span>
                <div className="text-[28px] font-bold text-ink">
                  {selectedDetailEntry.totalKcal} <span className="text-[14px] font-medium text-muted">kcal</span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2 text-[12px]">
                  <div className="rounded-lg bg-card p-2 border border-track">
                    <span className="text-muted block text-[11px]">Protein</span>
                    <span className="font-bold text-ink">{selectedDetailEntry.totalProtein}g</span>
                  </div>
                  <div className="rounded-lg bg-card p-2 border border-track">
                    <span className="text-muted block text-[11px]">Carbs</span>
                    <span className="font-bold text-ink">{selectedDetailEntry.totalCarbs}g</span>
                  </div>
                  <div className="rounded-lg bg-card p-2 border border-track">
                    <span className="text-muted block text-[11px]">Fat</span>
                    <span className="font-bold text-ink">{selectedDetailEntry.totalFat}g</span>
                  </div>
                </div>
              </div>

              {/* Items List */}
              <div className="flex flex-col gap-2">
                <span className="text-[13px] font-bold text-ink">Food Items ({selectedDetailEntry.items.length})</span>
                <div className="divide-y divide-track rounded-xl border border-track bg-card px-3">
                  {selectedDetailEntry.items.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between py-2.5 text-[13px]">
                      <div>
                        <span className="font-medium text-ink block">{item.name}</span>
                        <span className="text-[11px] text-muted">{item.grams}g · {item.kcal} kcal</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDetailEntry(null);
                          setEditingItem({
                            entryId: selectedDetailEntry.id,
                            itemIndex: idx,
                            item: {
                              name: item.name,
                              detectedName: item.name,
                              confidence: 1.0,
                              alternatives: [],
                              grams: item.grams,
                              kcal: item.kcal,
                              protein: item.protein,
                              carbs: item.carbs,
                              fat: item.fat,
                              source: selectedDetailEntry.source,
                              atwaterValid: true,
                            },
                          });
                        }}
                        className="rounded-full border border-ink px-3 py-1 text-[12px] font-medium text-ink hover:bg-ink hover:text-bg transition-colors"
                      >
                        Edit
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Delete button */}
            <button
              type="button"
              onClick={() => {
                const entryToDelete = selectedDetailEntry;
                setSelectedDetailEntry(null);
                handleDeleteEntry(entryToDelete);
              }}
              className="mt-6 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-red-500/40 text-[13px] font-bold text-red-500 hover:bg-red-500/10 transition-colors"
            >
              <Trash2 className="h-4 w-4" /> Delete Meal Entry
            </button>
          </div>
        </div>
      )}
    </AppShell>
  );
}
