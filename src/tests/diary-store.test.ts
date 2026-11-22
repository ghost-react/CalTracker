import { describe, it, expect } from "vitest";
import {
  addCustomFood,
  saveMealEntry,
  getMealEntriesByDate,
  deleteMealEntry,
  updateMealEntry,
  getSearchDataset,
} from "@/lib/entries/store";
import { checkAtwaterSanity } from "@/lib/nutrition/atwater";

describe("Phase 3: Diary, Custom Foods, & Day-Boundary Logic", () => {
  describe("Custom Food Per-Serving to Per-100g Conversion", () => {
    it("should accurately convert per-serving numbers to per-100g standards", () => {
      // 1 katori (150g) has 180 kcal, 6g protein, 24g carbs, 6g fat
      // per 100g: ratio = 100 / 150 = 0.6667
      const custom = addCustomFood({
        name: "Mom's Special Moong Dal",
        servingLabel: "1 medium katori",
        servingGrams: 150,
        caloriesPerServing: 180,
        proteinPerServing: 6.0,
        carbsPerServing: 24.0,
        fatPerServing: 6.0,
      });

      expect(custom.name).toBe("Mom's Special Moong Dal");
      expect(custom.source).toBe("user");
      expect(custom.default_serving_g).toBe(150);
      expect(custom.kcal_100g).toBe(Math.round(180 * (100 / 150))); // 120 kcal
      expect(custom.protein_100g).toBe(4.0);
      expect(custom.carbs_100g).toBe(16.0);
      expect(custom.fat_100g).toBe(4.0);
    });

    it("should flag Atwater discrepancy greater than 15% but allow saving", () => {
      const atwater = checkAtwaterSanity(250, 4, 10, 2);
      expect(atwater.isValid).toBe(false);
      expect(atwater.percentageDifference).toBeGreaterThan(15);
    });

    it("should include custom foods in the global search dataset", () => {
      addCustomFood({
        name: "A unique high protein shake",
        servingLabel: "1 shaker bottle",
        servingGrams: 300,
        caloriesPerServing: 240,
        proteinPerServing: 35,
        carbsPerServing: 10,
        fatPerServing: 3,
      });

      const dataset = getSearchDataset();
      const match = dataset.find((f) => f.name === "A unique high protein shake");
      expect(match).toBeDefined();
      expect(match?.source).toBe("user");
    });
  });

  describe("Meal Entry Save & Local Day-Boundary Partitioning", () => {
    it("should save entries and isolate them by local calendar date YYYY-MM-DD", () => {
      // Entry today
      const todayStr = "2026-11-21";
      saveMealEntry({
        mealType: "lunch",
        loggedAt: `${todayStr}T13:30:00Z`,
        source: "ai",
        items: [
          { name: "Dal Tadka", grams: 180, kcal: 209, protein: 12.2, carbs: 26.1, fat: 6.5, userEdited: false },
          { name: "Steamed Basmati Rice", grams: 150, kcal: 195, protein: 4.1, carbs: 42.3, fat: 0.6, userEdited: false },
        ],
      });

      // Entry yesterday
      const yesterdayStr = "2026-11-20";
      saveMealEntry({
        mealType: "dinner",
        loggedAt: `${yesterdayStr}T20:00:00Z`,
        source: "manual",
        items: [
          { name: "Roti", grams: 70, kcal: 190, protein: 6.6, carbs: 38.2, fat: 1.1, userEdited: true },
        ],
      });

      // Query today
      const todayData = getMealEntriesByDate(todayStr);
      expect(todayData.entries.length).toBeGreaterThanOrEqual(1);
      expect(todayData.totals.kcal).toBe(404);

      // Query yesterday
      const yesterdayData = getMealEntriesByDate(yesterdayStr);
      expect(yesterdayData.entries.length).toBeGreaterThanOrEqual(1);
      expect(yesterdayData.totals.kcal).toBe(190);
    });

    it("should update portions and recalculate entry totals immediately", () => {
      const entry = saveMealEntry({
        mealType: "breakfast",
        loggedAt: "2026-11-21T08:00:00Z",
        source: "manual",
        items: [
          { name: "Oatmeal", grams: 100, kcal: 71, protein: 2.5, carbs: 12, fat: 1.5, userEdited: false },
        ],
      });

      // Update portion to 200g
      const updated = updateMealEntry(entry.id, {
        items: [
          { id: "item-1", name: "Oatmeal", grams: 200, kcal: 142, protein: 5.0, carbs: 24, fat: 3.0, userEdited: true },
        ],
      });

      expect(updated?.totalKcal).toBe(142);
      expect(updated?.totalProtein).toBe(5.0);
    });

    it("should delete entry and remove it from daily totals", () => {
      const entry = saveMealEntry({
        mealType: "snack",
        loggedAt: "2026-11-21T16:00:00Z",
        source: "manual",
        items: [
          { name: "Apple", grams: 182, kcal: 95, protein: 0.5, carbs: 25, fat: 0.3, userEdited: false },
        ],
      });

      const deleted = deleteMealEntry(entry.id);
      expect(deleted).toBe(true);

      const check = getMealEntriesByDate("2026-11-21");
      const found = check.entries.find((e) => e.id === entry.id);
      expect(found).toBeUndefined();
    });
  });
});
