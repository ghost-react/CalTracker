import { z } from "zod";

export const MealTypeSchema = z.enum(["breakfast", "lunch", "dinner", "snack"]);
export type MealType = z.infer<typeof MealTypeSchema>;

/**
 * Determine default meal type from local time of day
 */
export function getDefaultMealType(date = new Date()): MealType {
  const hour = date.getHours();
  if (hour >= 4 && hour < 11) return "breakfast";
  if (hour >= 11 && hour < 16) return "lunch";
  if (hour >= 16 && hour < 19) return "snack";
  return "dinner";
}

export const CustomFoodFormSchema = z
  .object({
    name: z.string().min(2, "Food name must be at least 2 characters").max(80),
    servingLabel: z.string().min(1, "Serving label is required (e.g. 1 katori, 1 cup, 1 piece)").max(50),
    servingGrams: z.number().positive("Serving grams must be greater than 0").max(2000),
    caloriesPerServing: z.number().nonnegative("Calories must be 0 or more").max(5000),
    proteinPerServing: z.number().nonnegative("Protein must be 0 or more").max(500),
    carbsPerServing: z.number().nonnegative("Carbs must be 0 or more").max(500),
    fatPerServing: z.number().nonnegative("Fat must be 0 or more").max(500),
  })
  .strict();

export type CustomFoodFormInput = z.infer<typeof CustomFoodFormSchema>;

export const MealItemSaveSchema = z
  .object({
    foodId: z.string().optional(),
    name: z.string().min(1),
    grams: z.number().positive(),
    kcal: z.number().nonnegative(),
    protein: z.number().nonnegative(),
    carbs: z.number().nonnegative(),
    fat: z.number().nonnegative(),
    aiConfidence: z.number().optional(),
    userEdited: z.boolean().default(false),
  })
  .strict();

export const SaveMealEntrySchema = z
  .object({
    mealType: MealTypeSchema,
    loggedAt: z.string().datetime().optional(),
    photoPath: z.string().optional(),
    stickerPath: z.string().optional(),
    source: z.enum(["ai", "manual"]),
    items: z.array(MealItemSaveSchema).min(1, "At least one food item is required"),
  })
  .strict();

export type SaveMealEntryInput = z.infer<typeof SaveMealEntrySchema>;

export interface LoggedMealItem {
  id: string;
  name: string;
  grams: number;
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  userEdited?: boolean;
}

export interface LoggedMealEntry {
  id: string;
  userId: string;
  mealType: MealType;
  loggedAt: string; // ISO date string
  source: "ai" | "manual";
  stickerPath?: string;
  items: LoggedMealItem[];
  totalKcal: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
}
