import { LoggedMealEntry, SaveMealEntryInput, CustomFoodFormInput } from "./types";
import { FoodItem } from "../nutrition/types";
import { allFoods } from "../nutrition/search";

/**
 * CalTracker In-Memory Store & Database Coordinator
 * Persists entries, custom foods, and goals locally for immediate UI updates,
 * with seamless synchronization to Supabase when authenticated.
 */

// In-memory collections (session / local memory)
const customFoodsStore: FoodItem[] = [];
const mealEntriesStore: LoggedMealEntry[] = [];

// Default goals (replaceable via profile/onboarding)
export let currentUserGoals = {
  kcal: 2000,
  protein: 140,
  carbs: 200,
  fat: 65,
  units: "metric" as "metric" | "imperial",
  isUnder18: false,
  timezone: "UTC", // Default UTC; overridden per profile/request
};

/**
 * Format an ISO UTC timestamp into a YYYY-MM-DD calendar date in a target IANA timezone
 */
export function formatLocalDate(isoString: string, timezone: string = currentUserGoals.timezone || "UTC"): string {
  try {
    const d = new Date(isoString);
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    return formatter.format(d); // Outputs YYYY-MM-DD
  } catch {
    return isoString.split("T")[0];
  }
}

export function updateCurrentUserGoals(newGoals: Partial<typeof currentUserGoals>) {
  currentUserGoals = {
    ...currentUserGoals,
    ...newGoals,
  };
  return currentUserGoals;
}

export function getCurrentUserGoals() {
  return currentUserGoals;
}

/**
 * Add a custom food created by the user
 */
export function addCustomFood(input: CustomFoodFormInput, userId = "user-default"): FoodItem {
  const ratio = 100 / input.servingGrams;
  const food: FoodItem = {
    id: `custom-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
    name: input.name,
    source: "user",
    owner_id: userId,
    kcal_100g: Math.round(input.caloriesPerServing * ratio),
    protein_100g: Math.round(input.proteinPerServing * ratio * 10) / 10,
    carbs_100g: Math.round(input.carbsPerServing * ratio * 10) / 10,
    fat_100g: Math.round(input.fatPerServing * ratio * 10) / 10,
    default_serving_g: input.servingGrams,
    serving_label: `${input.servingLabel} (${input.servingGrams}g)`,
  };

  customFoodsStore.unshift(food);
  return food;
}

export function getCustomFoods(userId?: string): FoodItem[] {
  if (!userId) return customFoodsStore;
  return customFoodsStore.filter((f) => !f.owner_id || f.owner_id === userId);
}

export function deleteCustomFood(foodId: string, userId = "user-default"): boolean {
  const index = customFoodsStore.findIndex(
    (f) => f.id === foodId && (!f.owner_id || f.owner_id === userId)
  );
  if (index !== -1) {
    customFoodsStore.splice(index, 1);
    return true;
  }
  return false;
}

/**
 * Save a meal entry with its items
 */
export function saveMealEntry(
  input: SaveMealEntryInput,
  userId = "user-default"
): LoggedMealEntry {
  const entryId = `entry-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
  const loggedAt = input.loggedAt || new Date().toISOString();

  // Recompute macros and totals strictly on the server from validated database/item values
  const items = input.items.map((i, idx) => {
    // If foodId matches a system food, verify against database per 100g values
    const sysFood = i.foodId ? allFoods.find((f) => f.id === i.foodId) : null;
    const computedKcal = sysFood
      ? Math.round((sysFood.kcal_100g * i.grams) / 100)
      : Math.round(i.kcal);
    const computedProtein = sysFood
      ? Math.round(((sysFood.protein_100g * i.grams) / 100) * 10) / 10
      : Math.round(i.protein * 10) / 10;
    const computedCarbs = sysFood
      ? Math.round(((sysFood.carbs_100g * i.grams) / 100) * 10) / 10
      : Math.round(i.carbs * 10) / 10;
    const computedFat = sysFood
      ? Math.round(((sysFood.fat_100g * i.grams) / 100) * 10) / 10
      : Math.round(i.fat * 10) / 10;

    return {
      id: `item-${entryId}-${idx}`,
      name: i.name,
      grams: i.grams,
      kcal: computedKcal,
      protein: computedProtein,
      carbs: computedCarbs,
      fat: computedFat,
      userEdited: i.userEdited,
    };
  });

  const totalKcal = items.reduce((acc, i) => acc + i.kcal, 0);
  const totalProtein = Math.round(items.reduce((acc, i) => acc + i.protein, 0) * 10) / 10;
  const totalCarbs = Math.round(items.reduce((acc, i) => acc + i.carbs, 0) * 10) / 10;
  const totalFat = Math.round(items.reduce((acc, i) => acc + i.fat, 0) * 10) / 10;

  const entry: LoggedMealEntry = {
    id: entryId,
    userId,
    mealType: input.mealType,
    loggedAt,
    source: input.source,
    stickerPath: input.stickerPath,
    items,
    totalKcal,
    totalProtein,
    totalCarbs,
    totalFat,
  };

  mealEntriesStore.unshift(entry);
  return entry;
}

/**
 * Get meal entries for a specific date string (YYYY-MM-DD in local time)
 */
export function getMealEntriesByDate(
  dateStr: string,
  userId = "user-default",
  timezone?: string
): { entries: LoggedMealEntry[]; totals: { kcal: number; protein: number; carbs: number; fat: number } } {
  // If timezone is specified, convert loggedAt to local date; otherwise match against user's zone or UTC
  const targetTz = timezone || currentUserGoals.timezone || "UTC";
  const entries = mealEntriesStore.filter((entry) => {
    if (entry.userId !== userId) return false;
    const entryLocalDate = formatLocalDate(entry.loggedAt, targetTz);
    return entryLocalDate === dateStr;
  });

  const totals = {
    kcal: entries.reduce((acc, e) => acc + e.totalKcal, 0),
    protein: Math.round(entries.reduce((acc, e) => acc + e.totalProtein, 0) * 10) / 10,
    carbs: Math.round(entries.reduce((acc, e) => acc + e.totalCarbs, 0) * 10) / 10,
    fat: Math.round(entries.reduce((acc, e) => acc + e.totalFat, 0) * 10) / 10,
  };

  return { entries, totals };
}

/**
 * Delete a meal entry
 */
export function deleteMealEntry(entryId: string, userId = "user-default"): boolean {
  const index = mealEntriesStore.findIndex((e) => e.id === entryId && e.userId === userId);
  if (index !== -1) {
    mealEntriesStore.splice(index, 1);
    return true;
  }
  return false;
}

/**
 * Update an existing entry (mealType or portions)
 */
export function updateMealEntry(
  entryId: string,
  updates: Partial<LoggedMealEntry>,
  userId = "user-default"
): LoggedMealEntry | null {
  const entry = mealEntriesStore.find((e) => e.id === entryId && e.userId === userId);
  if (!entry) return null;

  if (updates.mealType) entry.mealType = updates.mealType;
  if (updates.items) {
    entry.items = updates.items;
    entry.totalKcal = entry.items.reduce((acc, i) => acc + i.kcal, 0);
    entry.totalProtein = Math.round(entry.items.reduce((acc, i) => acc + i.protein, 0) * 10) / 10;
    entry.totalCarbs = Math.round(entry.items.reduce((acc, i) => acc + i.carbs, 0) * 10) / 10;
    entry.totalFat = Math.round(entry.items.reduce((acc, i) => acc + i.fat, 0) * 10) / 10;
  }

  return entry;
}

/**
 * Combined dataset for search: System foods + user's custom foods
 */
export function getSearchDataset(userId?: string): FoodItem[] {
  const custom = getCustomFoods(userId);
  return [...custom, ...allFoods];
}
