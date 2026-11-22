import { describe, it, expect } from "vitest";
import {
  calculateDietaryGoals,
  lbsToKg,
  kgToLbs,
  inchesToCm,
  cmToInches,
  MIN_CALORIE_TARGET,
  MAX_CALORIE_DEFICIT,
} from "@/lib/nutrition/goals";

describe("Phase 3: Dietary Goals & Safety Calculations", () => {
  describe("Unit Conversions", () => {
    it("should accurately convert pounds to kilograms and vice versa", () => {
      const kg = lbsToKg(154);
      expect(Math.round(kg)).toBe(70);
      expect(Math.round(kgToLbs(kg))).toBe(154);
    });

    it("should accurately convert inches to centimeters and vice versa", () => {
      const cm = inchesToCm(70);
      expect(Math.round(cm)).toBe(178);
      expect(Math.round(cmToInches(cm))).toBe(70);
    });
  });

  describe("Mifflin-St Jeor BMR & TDEE Calculations", () => {
    it("should calculate correct BMR and TDEE for males", () => {
      // Male: 25yo, 75kg, 180cm, moderate activity (1.55)
      // BMR = 10*75 + 6.25*180 - 5*25 + 5 = 750 + 1125 - 125 + 5 = 1755 kcal
      // TDEE = 1755 * 1.55 = 2720 kcal
      const result = calculateDietaryGoals({
        age: 25,
        sex: "male",
        weightKg: 75,
        heightCm: 180,
        activityLevel: "moderate",
        goal: "maintain",
        units: "metric",
      });

      expect(result.isUnder18).toBe(false);
      expect(result.bmr).toBe(1755);
      expect(result.tdee).toBe(2720);
      expect(result.targetKcal).toBe(2720);
    });

    it("should calculate correct BMR and TDEE for females", () => {
      // Female: 30yo, 60kg, 165cm, light activity (1.375)
      // BMR = 10*60 + 6.25*165 - 5*30 - 161 = 600 + 1031.25 - 150 - 161 = 1320 kcal
      // TDEE = 1320 * 1.375 = 1815 kcal
      const result = calculateDietaryGoals({
        age: 30,
        sex: "female",
        weightKg: 60,
        heightCm: 165,
        activityLevel: "light",
        goal: "maintain",
        units: "metric",
      });

      expect(result.isUnder18).toBe(false);
      expect(result.bmr).toBe(1320);
      expect(result.tdee).toBe(1815);
      expect(result.targetKcal).toBe(1815);
    });
  });

  describe("Safety Limits & Edge Cases", () => {
    it("should RESTRICT automated calorie calculations for minors under 18", () => {
      const result = calculateDietaryGoals({
        age: 16,
        sex: "male",
        weightKg: 65,
        heightCm: 175,
        activityLevel: "moderate",
        goal: "lose",
        units: "metric",
      });

      expect(result.isUnder18).toBe(true);
      expect(result.targetKcal).toBe(0);
      expect(result.warningNotice).toContain("under 18");
    });

    it("should prompt manual goal input when sex is not specified", () => {
      const result = calculateDietaryGoals({
        age: 28,
        sex: "prefer_not_to_say",
        weightKg: 70,
        heightCm: 172,
        activityLevel: "moderate",
        goal: "maintain",
        units: "metric",
      });

      expect(result.isUnder18).toBe(false);
      expect(result.requiresManualCalorieGoal).toBe(true);
    });

    it("should never suggest below the hard safety floor of 1,200 kcal/day", () => {
      // Small sedentary female wanting aggressive loss
      const result = calculateDietaryGoals({
        age: 60,
        sex: "female",
        weightKg: 42,
        heightCm: 145,
        activityLevel: "sedentary",
        goal: "lose", // -500 would normally drop below 1000
        units: "metric",
      });

      expect(result.targetKcal).toBeGreaterThanOrEqual(MIN_CALORIE_TARGET);
      expect(result.targetKcal).toBe(1200);
    });

    it("should cap daily calorie deficit at MAX_CALORIE_DEFICIT (750 kcal)", () => {
      const result = calculateDietaryGoals({
        age: 30,
        sex: "male",
        weightKg: 90,
        heightCm: 185,
        activityLevel: "very_active",
        goal: "lose",
        units: "metric",
      });

      const actualDeficit = (result.tdee || 0) - result.targetKcal;
      expect(actualDeficit).toBeLessThanOrEqual(MAX_CALORIE_DEFICIT);
    });
  });

  describe("Macro Split Grams Conversion", () => {
    it("should distribute calories to protein 25%, carbs 45%, fat 30%", () => {
      const result = calculateDietaryGoals({
        age: 25,
        sex: "male",
        weightKg: 70,
        heightCm: 175,
        activityLevel: "moderate",
        goal: "maintain",
        units: "metric",
      });

      // 25% of kcal in protein @ 4kcal/g
      const expectedP = Math.round((result.targetKcal * 0.25) / 4);
      // 45% of kcal in carbs @ 4kcal/g
      const expectedC = Math.round((result.targetKcal * 0.45) / 4);
      // 30% of kcal in fat @ 9kcal/g
      const expectedF = Math.round((result.targetKcal * 0.3) / 9);

      expect(result.targetProtein).toBe(expectedP);
      expect(result.targetCarbs).toBe(expectedC);
      expect(result.targetFat).toBe(expectedF);
    });
  });
});
