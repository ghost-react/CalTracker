import { z } from "zod";

/**
 * CalTracker Goal Calculation Safety Constants
 * (Reviewed and locked for nutritional safety)
 */
export const MIN_CALORIE_TARGET = 1200; // Hard minimum floor (kcal/day)
export const MAX_CALORIE_DEFICIT = 750; // Maximum safe deficit under TDEE (kcal/day)
export const DEFICIT_CALORIES = 500; // Standard deficit for ~0.5kg/week loss
export const SURPLUS_CALORIES = 300; // Moderate surplus for muscle gain
export const MINIMUM_AGE = 18; // Under 18 restriction

export const DEFAULT_MACRO_SPLIT = {
  protein: 0.25, // 25% of calories
  carbs: 0.45, // 45% of calories
  fat: 0.3, // 30% of calories
} as const;

export type Sex = "male" | "female" | "prefer_not_to_say";
export type ActivityLevel = "sedentary" | "light" | "moderate" | "active" | "very_active";
export type WeightGoal = "lose" | "maintain" | "gain";
export type UnitSystem = "metric" | "imperial";

export const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2, // Little or no exercise
  light: 1.375, // Light exercise 1-3 days/week
  moderate: 1.55, // Moderate exercise 3-5 days/week
  active: 1.725, // Hard exercise 6-7 days/week
  very_active: 1.9, // Very hard daily exercise or physical job
};

// Unit conversions
export const lbsToKg = (lbs: number): number => lbs * 0.45359237;
export const kgToLbs = (kg: number): number => kg * 2.20462;
export const inchesToCm = (inches: number): number => inches * 2.54;
export const cmToInches = (cm: number): number => cm / 2.54;

export const OnboardingProfileSchema = z.object({
  age: z.number().int().min(1).max(120),
  sex: z.enum(["male", "female", "prefer_not_to_say"]),
  heightCm: z.number().positive().max(300),
  weightKg: z.number().positive().max(500),
  activityLevel: z.enum(["sedentary", "light", "moderate", "active", "very_active"]),
  goal: z.enum(["lose", "maintain", "gain"]),
  units: z.enum(["metric", "imperial"]).default("metric"),
});

export type OnboardingProfile = z.infer<typeof OnboardingProfileSchema>;

export interface CalculatedTargetsResult {
  isUnder18: boolean;
  requiresManualCalorieGoal: boolean;
  bmr?: number;
  tdee?: number;
  targetKcal: number;
  targetProtein: number;
  targetCarbs: number;
  targetFat: number;
  warningNotice?: string;
}

/**
 * Calculates Mifflin-St Jeor BMR, TDEE, and safe macronutrient targets
 */
export function calculateDietaryGoals(profile: OnboardingProfile): CalculatedTargetsResult {
  // 1. Minimum Age 18 Safety Restriction
  if (profile.age < MINIMUM_AGE) {
    return {
      isUnder18: true,
      requiresManualCalorieGoal: false,
      targetKcal: 0,
      targetProtein: 0,
      targetCarbs: 0,
      targetFat: 0,
      warningNotice:
        "CalTracker does not automate calorie targets for minors under 18. You can still use the app for food logging without calorie constraints.",
    };
  }

  // 2. Sex not specified: prompt user to enter their own calorie target instead of guessing
  if (profile.sex === "prefer_not_to_say") {
    return {
      isUnder18: false,
      requiresManualCalorieGoal: true,
      targetKcal: 2000,
      targetProtein: 125,
      targetCarbs: 225,
      targetFat: 67,
      warningNotice:
        "Because sex was not specified, automated BMR calculation is bypassed. Please enter your preferred calorie target.",
    };
  }

  // 3. Mifflin-St Jeor BMR Equation
  // BMR = 10 * weight(kg) + 6.25 * height(cm) - 5 * age + s
  // where s = +5 for males, -161 for females
  const s = profile.sex === "male" ? 5 : -161;
  const bmr = Math.round(10 * profile.weightKg + 6.25 * profile.heightCm - 5 * profile.age + s);

  // 4. TDEE (Total Daily Energy Expenditure)
  const multiplier = ACTIVITY_MULTIPLIERS[profile.activityLevel] || 1.2;
  const tdee = Math.round(bmr * multiplier);

  // 5. Goal adjustment with safety caps
  let rawTarget = tdee;
  if (profile.goal === "lose") {
    // Deficit capped at MAX_CALORIE_DEFICIT
    const actualDeficit = Math.min(DEFICIT_CALORIES, MAX_CALORIE_DEFICIT);
    rawTarget = tdee - actualDeficit;
  } else if (profile.goal === "gain") {
    rawTarget = tdee + SURPLUS_CALORIES;
  }

  // Enforce absolute safety floor of 1,200 kcal/day
  const targetKcal = Math.max(Math.round(rawTarget), MIN_CALORIE_TARGET);

  // 6. Convert calories to macronutrient grams (4 kcal/g for P & C, 9 kcal/g for F)
  const targetProtein = Math.round((targetKcal * DEFAULT_MACRO_SPLIT.protein) / 4);
  const targetCarbs = Math.round((targetKcal * DEFAULT_MACRO_SPLIT.carbs) / 4);
  const targetFat = Math.round((targetKcal * DEFAULT_MACRO_SPLIT.fat) / 9);

  return {
    isUnder18: false,
    requiresManualCalorieGoal: false,
    bmr,
    tdee,
    targetKcal,
    targetProtein,
    targetCarbs,
    targetFat,
  };
}
