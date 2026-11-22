"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { Search, Plus, ArrowLeft, AlertCircle, Sparkles, Check, X } from "lucide-react";
import { FoodItem } from "@/lib/nutrition/types";
import { PortionEditorSheet } from "@/components/scan/PortionEditorSheet";
import { MatchedFoodItem } from "@/lib/ai/types";
import { MealType, getDefaultMealType } from "@/lib/entries/types";
import { FoodImageTile } from "@/components/food/FoodImageTile";

export default function ManualEntryPage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [results, setResults] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedMealType, setSelectedMealType] = useState<MealType>(getDefaultMealType());

  // Portion Editor sheet state
  const [editingItem, setEditingItem] = useState<MatchedFoodItem | null>(null);
  const [stagedItems, setStagedItems] = useState<MatchedFoodItem[]>([]);

  // Custom Food Modal state
  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const [customForm, setCustomForm] = useState({
    name: "",
    servingLabel: "1 serving",
    servingGrams: 100,
    caloriesPerServing: 150,
    proteinPerServing: 5,
    carbsPerServing: 20,
    fatPerServing: 5,
  });
  const [customWarning, setCustomWarning] = useState<string | null>(null);
  const [savingCustom, setSavingCustom] = useState(false);
  const [isSavingEntry, setIsSavingEntry] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Debounced search
  useEffect(() => {
    if (!searchQuery.trim()) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/foods/search?q=${encodeURIComponent(searchQuery)}&limit=15`);
        if (res.ok) {
          const data = await res.json();
          setResults(data.foods || []);
        }
      } catch (err) {
        console.error("Search failed", err);
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // When a food is selected from results, stage it into PortionEditor
  const handleSelectFood = (food: FoodItem) => {
    const matched: MatchedFoodItem = {
      id: food.id,
      name: food.name,
      detectedName: food.name,
      confidence: 1.0,
      alternatives: [],
      grams: food.default_serving_g || 100,
      kcal: Math.round((food.kcal_100g * (food.default_serving_g || 100)) / 100),
      protein: Math.round(((food.protein_100g * (food.default_serving_g || 100)) / 100) * 10) / 10,
      carbs: Math.round(((food.carbs_100g * (food.default_serving_g || 100)) / 100) * 10) / 10,
      fat: Math.round(((food.fat_100g * (food.default_serving_g || 100)) / 100) * 10) / 10,
      default_serving_g: food.default_serving_g,
      serving_label: food.serving_label,
      source: food.source,
      atwaterValid: true,
    };
    setEditingItem(matched);
  };

  const handleSavePortion = (updatedItem: MatchedFoodItem) => {
    setStagedItems((prev) => [...prev, updatedItem]);
    setEditingItem(null);
  };

  const handleSaveMealEntry = async () => {
    if (stagedItems.length === 0) return;
    setIsSavingEntry(true);

    try {
      const payload = {
        mealType: selectedMealType,
        source: "manual",
        items: stagedItems.map((item) => ({
          name: item.name,
          grams: item.grams,
          kcal: item.kcal,
          protein: item.protein,
          carbs: item.carbs,
          fat: item.fat,
          userEdited: true,
        })),
      };

      const res = await fetch("/api/entries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setSaveSuccess(true);
        setTimeout(() => {
          router.push("/");
        }, 800);
      }
    } catch (err) {
      console.error("Failed to save entry", err);
    } finally {
      setIsSavingEntry(false);
    }
  };

  const handleCreateCustomFood = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCustom(true);
    setCustomWarning(null);

    try {
      const res = await fetch("/api/foods", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(customForm),
      });

      const data = await res.json();
      if (res.ok) {
        if (data.atwaterWarning) {
          setCustomWarning(data.atwaterWarning);
          setTimeout(() => {
            setIsCustomModalOpen(false);
            setSearchQuery(customForm.name);
          }, 1500);
        } else {
          setIsCustomModalOpen(false);
          setSearchQuery(customForm.name);
        }
      } else {
        alert(data.error || "Failed to create food");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setSavingCustom(false);
    }
  };

  // Keyboard accessibility: Escape closes modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isCustomModalOpen) {
        setIsCustomModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isCustomModalOpen]);

  return (
    <AppShell mealType="Add Food">
      <div className="mx-auto flex w-full max-w-[720px] flex-col gap-5">
        {/* Header navigation */}
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => router.back()}
            className="flex items-center gap-1.5 text-[14px] font-medium text-muted hover:text-ink transition-colors"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </button>
          <span className="text-[13px] font-medium text-muted">Manual Search</span>
        </div>

        {/* Meal Type Selector */}
        <div className="flex gap-2">
          {(["breakfast", "lunch", "dinner", "snack"] as MealType[]).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setSelectedMealType(type)}
              className={`flex-1 rounded-pill py-1.5 text-[12px] font-bold capitalize transition-colors ${
                selectedMealType === type
                  ? "bg-btn-bg text-btn-fg shadow-xs"
                  : "bg-card text-muted hover:text-ink border border-track"
              }`}
            >
              {type}
            </button>
          ))}
        </div>

        {/* Sticky Search Pill */}
        <div className="sticky top-2 z-20 flex flex-col gap-2">
          <div className="relative flex items-center">
            <Search className="absolute left-3.5 h-4 w-4 text-muted" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search foods, staples, dishes..."
              className="h-[48px] w-full rounded-pill border border-track bg-card pl-10 pr-4 text-[15px] text-ink placeholder-muted shadow-sm focus:border-ink focus:outline-none focus:ring-1 focus:ring-ink"
            />
          </div>

          <div className="flex items-center justify-between px-1">
            <span className="text-[12px] text-muted">Can&apos;t find your item?</span>
            <button
              type="button"
              onClick={() => setIsCustomModalOpen(true)}
              className="flex items-center gap-1 text-[13px] font-bold text-ink underline"
            >
              <Plus className="h-3.5 w-3.5" /> Create custom food
            </button>
          </div>
        </div>

        {/* Staged Items Ready to Log */}
        {stagedItems.length > 0 && (
          <div className="rounded-item border-2 border-accent/60 bg-card p-3 shadow-sm">
            <div className="flex items-center justify-between pb-2">
              <span className="text-[13px] font-bold text-ink">
                Foods to Add ({stagedItems.length})
              </span>
              <span className="text-[12px] font-bold text-ink">
                {stagedItems.reduce((acc, i) => acc + i.kcal, 0)} kcal total
              </span>
            </div>
            <div className="divide-y divide-track">
              {stagedItems.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between py-2">
                  <div>
                    <span className="text-[14px] font-medium text-ink">{item.name}</span>
                    <span className="text-[12px] text-muted block">{item.grams}g · {item.kcal} kcal</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStagedItems(stagedItems.filter((_, i) => i !== idx))}
                    aria-label="Remove item"
                    className="text-muted hover:text-red-500 p-1"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={handleSaveMealEntry}
              disabled={isSavingEntry}
              className="mt-3 flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-pill bg-btn-bg text-[14px] font-bold text-btn-fg shadow-sm transition-opacity hover:opacity-90 active:scale-98"
            >
              {saveSuccess ? (
                <>
                  <Check className="h-4 w-4 text-accent" /> Saved to Diary!
                </>
              ) : (
                `Save to ${selectedMealType.charAt(0).toUpperCase() + selectedMealType.slice(1)}`
              )}
            </button>
          </div>
        )}

        {/* Loading Indicator */}
        {loading && (
          <div className="py-4 text-center text-[13px] text-muted">Searching database...</div>
        )}

        {/* Search Results */}
        {results.length > 0 && (
          <div className="rounded-item bg-card p-3 shadow-xs divide-y divide-track">
            {results.map((item, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between py-2.5 px-1 transition-colors hover:bg-bg/40 rounded-lg gap-3"
              >
                {/* 44px thumbnail tile */}
                <FoodImageTile foodName={item.name} size="small" />

                <div className="flex flex-col flex-1 pr-2 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[15px] font-medium text-ink truncate">{item.name}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                        item.source === "user"
                          ? "bg-accent text-fixed-dark"
                          : "bg-bg text-muted"
                      }`}
                    >
                      {item.source === "user" ? "My food" : item.source}
                    </span>
                  </div>
                  <span className="text-[12px] text-muted">
                    {item.kcal_100g} kcal / 100g · {item.serving_label || "100g"}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => handleSelectFood(item)}
                  aria-label={`Select ${item.name}`}
                  className="flex h-[44px] w-[44px] flex-none items-center justify-center rounded-full bg-btn-bg text-btn-fg shadow-xs transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Empty state when query provided but no results */}
        {!loading && searchQuery.trim() && results.length === 0 && (
          <div className="rounded-item bg-card p-6 text-center shadow-xs">
            <p className="text-[14px] text-muted">No foods found for &quot;{searchQuery}&quot;.</p>
            <button
              type="button"
              onClick={() => {
                setCustomForm((prev) => ({ ...prev, name: searchQuery }));
                setIsCustomModalOpen(true);
              }}
              className="mt-3 inline-flex min-h-[44px] items-center justify-center gap-1 rounded-pill bg-btn-bg px-4 text-[13px] font-bold text-btn-fg"
            >
              <Plus className="h-4 w-4" /> Add &quot;{searchQuery}&quot; as custom food
            </button>
          </div>
        )}
      </div>

      {/* Portion Editor Bottom Sheet */}
      <PortionEditorSheet
        isOpen={editingItem !== null}
        item={editingItem}
        onClose={() => setEditingItem(null)}
        onSave={handleSavePortion}
      />

      {/* Custom Food Modal */}
      {isCustomModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="New Custom Food"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsCustomModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in duration-200"
        >
          <div className="w-full max-w-[440px] sm:max-w-[480px] rounded-glass sm:rounded-[28px] bg-card p-6 shadow-2xl border border-track">
            <div className="flex items-center justify-between pb-3 border-b border-track">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-accent" />
                <h2 className="text-[18px] font-bold text-ink">New Custom Food</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsCustomModalOpen(false)}
                aria-label="Close dialog"
                className="text-muted hover:text-ink p-1 rounded-full transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCustomFood} className="mt-4 flex flex-col gap-3">
              <div>
                <label className="text-[12px] font-medium text-ink">Food Name</label>
                <input
                  type="text"
                  required
                  value={customForm.name}
                  onChange={(e) => setCustomForm({ ...customForm, name: e.target.value })}
                  placeholder="e.g. Grandma's Halwa"
                  className="mt-1 h-[42px] w-full rounded-pill border border-track bg-bg px-3 text-[14px] text-ink focus:border-ink focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[12px] font-medium text-ink">Serving Label</label>
                  <input
                    type="text"
                    required
                    value={customForm.servingLabel}
                    onChange={(e) => setCustomForm({ ...customForm, servingLabel: e.target.value })}
                    placeholder="1 katori / 1 bowl"
                    className="mt-1 h-[42px] w-full rounded-pill border border-track bg-bg px-3 text-[14px] text-ink focus:border-ink focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[12px] font-medium text-ink">Weight (grams)</label>
                  <input
                    type="number"
                    min="1"
                    max="2000"
                    required
                    value={customForm.servingGrams}
                    onChange={(e) =>
                      setCustomForm({ ...customForm, servingGrams: parseInt(e.target.value) || 100 })
                    }
                    className="mt-1 h-[42px] w-full rounded-pill border border-track bg-bg px-3 text-[14px] text-ink focus:border-ink focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[12px] font-medium text-ink">Calories per serving (kcal)</label>
                <input
                  type="number"
                  min="0"
                  max="5000"
                  required
                  value={customForm.caloriesPerServing}
                  onChange={(e) =>
                    setCustomForm({ ...customForm, caloriesPerServing: parseInt(e.target.value) || 0 })
                  }
                  className="mt-1 h-[42px] w-full rounded-pill border border-track bg-bg px-3 text-[14px] text-ink focus:border-ink focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[11px] font-medium text-muted">Protein (g)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={customForm.proteinPerServing}
                    onChange={(e) =>
                      setCustomForm({ ...customForm, proteinPerServing: parseFloat(e.target.value) || 0 })
                    }
                    className="mt-1 h-[40px] w-full rounded-pill border border-track bg-bg px-2 text-[13px] text-ink focus:border-ink focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-muted">Carbs (g)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={customForm.carbsPerServing}
                    onChange={(e) =>
                      setCustomForm({ ...customForm, carbsPerServing: parseFloat(e.target.value) || 0 })
                    }
                    className="mt-1 h-[40px] w-full rounded-pill border border-track bg-bg px-2 text-[13px] text-ink focus:border-ink focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-muted">Fat (g)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={customForm.fatPerServing}
                    onChange={(e) =>
                      setCustomForm({ ...customForm, fatPerServing: parseFloat(e.target.value) || 0 })
                    }
                    className="mt-1 h-[40px] w-full rounded-pill border border-track bg-bg px-2 text-[13px] text-ink focus:border-ink focus:outline-none"
                  />
                </div>
              </div>

              {customWarning && (
                <div className="flex items-start gap-2 rounded-lg bg-amber/15 p-2.5 text-[11px] text-ink">
                  <AlertCircle className="h-4 w-4 text-amber flex-none mt-0.5" />
                  <span>{customWarning}</span>
                </div>
              )}

              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsCustomModalOpen(false)}
                  className="flex min-h-[44px] flex-1 items-center justify-center rounded-pill border border-track bg-bg text-[14px] font-medium text-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCustom}
                  className="flex min-h-[44px] flex-1 items-center justify-center rounded-pill bg-btn-bg text-[14px] font-bold text-btn-fg shadow-sm transition-opacity hover:opacity-90"
                >
                  {savingCustom ? "Saving..." : "Save Food"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
