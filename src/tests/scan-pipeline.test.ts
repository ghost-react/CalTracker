import { describe, it, expect } from "vitest";
import { checkAtwaterSanity } from "@/lib/nutrition/atwater";
import { normalizeFoodName, matchDetectedFood, aggregateMealNutrition } from "@/lib/nutrition/matching";
import { RecognitionResultSchema } from "@/lib/ai/types";

describe("Phase 2: Scan Pipeline & Math Verification", () => {
  describe("Atwater Energy Sanity Check", () => {
    it("should validate accurate macros within 15% tolerance", () => {
      // 10g Protein (40 kcal) + 20g Carbs (80 kcal) + 5g Fat (45 kcal) = 165 kcal
      const result = checkAtwaterSanity(165, 10, 20, 5);
      expect(result.isValid).toBe(true);
      expect(result.expectedKcal).toBe(165);
      expect(result.percentageDifference).toBe(0);
    });

    it("should flag macro discrepancies greater than 15%", () => {
      // Stated: 300 kcal, but 5g P (20) + 10g C (40) + 2g F (18) = 78 kcal
      const result = checkAtwaterSanity(300, 5, 10, 2);
      expect(result.isValid).toBe(false);
      expect(result.percentageDifference).toBeGreaterThan(15);
    });
  });

  describe("Food Name Normalization & Synonym Mapping", () => {
    it("should map regional synonyms to canonical database entries", () => {
      expect(normalizeFoodName("toor dal")).toBe("Toor Dal (cooked plain)");
      expect(normalizeFoodName("yellow dal fry")).toBe("Dal Tadka");
      expect(normalizeFoodName("chapatti")).toBe("Roti / Chapati (Whole Wheat, without ghee)");
      expect(normalizeFoodName("white rice")).toBe("Steamed Basmati Rice");
      expect(normalizeFoodName("boiled egg")).toBe("Whole large egg (boiled)");
    });

    it("should strip common colloquial qualifiers", () => {
      expect(normalizeFoodName("bowl of Dal Tadka")).toBe("Dal Tadka");
      expect(normalizeFoodName("homemade Chana Masala")).toBe("Chana Masala (Chole Curry)");
    });
  });

  describe("Macro Calculation From Verified Database", () => {
    it("should strictly compute macros as per_100g_value * grams / 100", () => {
      // Dal Tadka: 116 kcal, 6.8g P, 14.5g C, 3.6g F per 100g
      const item = matchDetectedFood({
        name: "Dal Tadka",
        estimated_grams: 180,
        confidence: 0.92,
        alternatives: [],
      });

      expect(item.name).toBe("Dal Tadka");
      expect(item.grams).toBe(180);
      expect(item.kcal).toBe(Math.round(116 * 1.8)); // 209 kcal
      expect(item.protein).toBe(Math.round(6.8 * 1.8 * 10) / 10); // 12.2 g
      expect(item.carbs).toBe(Math.round(14.5 * 1.8 * 10) / 10); // 26.1 g
      expect(item.fat).toBe(Math.round(3.6 * 1.8 * 10) / 10); // 6.5 g
    });

    it("should aggregate full meal totals accurately", () => {
      const meal = aggregateMealNutrition([
        { name: "Dal Tadka", estimated_grams: 180, confidence: 0.9, alternatives: [] },
        { name: "Steamed Basmati Rice", estimated_grams: 150, confidence: 0.95, alternatives: [] },
      ]);

      expect(meal.items.length).toBe(2);
      expect(meal.totalGrams).toBe(330);
      // Rice: 130 * 1.5 = 195 kcal. Dal: 116 * 1.8 = 209 kcal. Total = 404 kcal
      expect(meal.totalKcal).toBe(404);
      expect(meal.macros.protein).toBeGreaterThan(15);
      expect(meal.macros.carbs).toBeGreaterThan(60);
    });
  });

  describe("Zod Model Output Schema Validation", () => {
    it("should successfully parse valid Claude JSON", () => {
      const rawOutput = {
        is_food: true,
        items: [
          {
            name: "Dal Tadka",
            cuisine_hint: "Indian",
            estimated_grams: 180,
            confidence: 0.92,
            alternatives: ["Yellow Dal"],
          },
        ],
        notes: "Clear photo",
      };

      const parsed = RecognitionResultSchema.safeParse(rawOutput);
      expect(parsed.success).toBe(true);
    });

    it("should reject invalid non-food outputs missing required properties", () => {
      const invalidOutput = {
        is_food: "yes", // should be boolean
        items: "none",
      };

      const parsed = RecognitionResultSchema.safeParse(invalidOutput);
      expect(parsed.success).toBe(false);
    });
  });
});
