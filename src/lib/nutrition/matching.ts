import { searchFoods } from "./search";
import { FoodItem } from "./types";
import { DetectedItem, MatchedFoodItem } from "../ai/types";
import { checkAtwaterSanity } from "./atwater";

// Common synonyms and colloquial names to standard database entries
const SYNONYM_MAP: Record<string, string> = {
  "toor dal": "Toor Dal (cooked plain)",
  "yellow dal": "Dal Tadka",
  "yellow dal fry": "Dal Tadka",
  "dal fry": "Dal Tadka",
  "daal": "Dal Tadka",
  "dal makhani": "Dal Makhani",
  "maa ki dal": "Dal Makhani",
  "yellow moong dal": "Yellow Moong Dal (cooked)",
  "moong dal": "Yellow Moong Dal (cooked)",
  "chana dal": "Chana Dal (cooked)",
  "masoor dal": "Masoor Dal (Red Lentil, cooked)",
  "sambar": "Sambar",
  "sambhar": "Sambar",
  "rasam": "Rasam",
  "kadhi": "Kadhi Pakora",
  "kadhi pakoda": "Kadhi Pakora",
  "chapatti": "Roti / Chapati (Whole Wheat, without ghee)",
  "chapati": "Roti / Chapati (Whole Wheat, without ghee)",
  "roti": "Roti / Chapati (Whole Wheat, without ghee)",
  "phulka": "Phulka",
  "fulka": "Phulka",
  "roti with ghee": "Roti / Chapati (with ghee/oil)",
  "plain naan": "Plain Naan",
  "naan": "Plain Naan",
  "naan bread": "Plain Naan",
  "butter naan": "Butter Naan",
  "butter naan bread": "Butter Naan",
  "garlic naan": "Garlic Naan",
  "tandoori roti": "Tandoori Roti",
  "plain paratha": "Plain Paratha (tawa)",
  "paratha": "Plain Paratha (tawa)",
  "aloo paratha": "Aloo Paratha",
  "paneer paratha": "Paneer Paratha",
  "gobi paratha": "Gobi Paratha",
  "white rice": "Steamed Basmati Rice",
  "boiled rice": "Steamed Basmati Rice",
  "steamed rice": "Steamed Basmati Rice",
  "basmati rice": "Steamed Basmati Rice",
  "jeera rice": "Jeera Rice",
  "jeera pulao": "Jeera Rice",
  "curd rice": "Curd Rice",
  "khichdi": "Khichdi (Moong Dal & Rice)",
  "vegetable biryani": "Vegetable Biryani",
  "veg biryani": "Vegetable Biryani",
  "chicken biryani": "Chicken Biryani",
  "mutton biryani": "Mutton Biryani",
  "pulao": "Vegetable Pulao",
  "curd": "Plain Curd / Dahi (cow milk)",
  "dahi": "Plain Curd / Dahi (cow milk)",
  "yogurt": "Greek yogurt (plain, nonfat)",
  "boiled egg": "Whole large egg (boiled)",
  "boiled eggs": "Whole large egg (boiled)",
  "egg": "Whole large egg (boiled)",
  "egg white": "Egg white (cooked)",
  "chicken": "Chicken breast (skinless, cooked)",
  "grilled chicken": "Chicken breast (skinless, cooked)",
  "chicken breast": "Chicken breast (skinless, cooked)",
  "chicken curry": "Chicken Curry (Home-style)",
  "butter chicken": "Chicken Curry (Home-style)",
  "paneer": "Fresh Paneer (raw)",
  "paneer sabji": "Paneer Butter Masala",
  "paneer butter masala": "Paneer Butter Masala",
  "palak paneer": "Palak Paneer",
  "saag paneer": "Palak Paneer",
  "matar paneer": "Matar Paneer",
  "shahi paneer": "Shahi Paneer",
  "kadai paneer": "Kadai Paneer",
  "paneer bhurji": "Paneer Bhurji",
  "chole": "Chana Masala (Chole Curry)",
  "chana masala": "Chana Masala (Chole Curry)",
  "rajma": "Rajma Masala (Kidney Beans Curry)",
  "rajma masala": "Rajma Masala (Kidney Beans Curry)",
  "rajmah": "Rajma Masala (Kidney Beans Curry)",
  "poha": "Poha (Flattened rice with peas and potatoes)",
  "aloo gobi": "Aloo Gobi",
  "aloo matar": "Aloo Matar",
  "aloo jeera": "Aloo Jeera",
  "bhindi": "Bhindi Masala (Okra)",
  "bhindi masala": "Bhindi Masala (Okra)",
  "baingan bharta": "Baingan Bharta (Roasted Eggplant)",
  "oatmeal": "Oatmeal (rolled oats, cooked in water)",
  "oats": "Oatmeal (rolled oats, cooked in water)",
  "rolled oats": "Rolled oats (dry)",
  "banana": "Banana",
  "apple": "Apple (with skin)",
  "avocado": "Avocado",
  "toast": "Whole wheat bread",
  "whole wheat toast": "Whole wheat bread",
  "whole wheat bread": "Whole wheat bread",
  "white bread": "White bread",
};

/**
 * Clean and normalize food name for search lookup
 */
export function normalizeFoodName(rawName: string): string {
  const cleaned = rawName
    .toLowerCase()
    .trim()
    // Strip common filler words
    .replace(/^(plate of|bowl of|serving of|homemade|fresh|cooked|steamed|warm)\s+/i, "")
    .replace(/\s+(curry|gravy)$/i, "")
    .trim();

  // Check synonym dictionary
  if (SYNONYM_MAP[cleaned]) {
    return SYNONYM_MAP[cleaned];
  }

  // Capitalize title
  return cleaned
    .split(" ")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

/**
 * Match a detected AI food item against verified database and calculate per-portion macros
 */
export function matchDetectedFood(detected: DetectedItem): MatchedFoodItem {
  const normalized = normalizeFoodName(detected.name);
  const candidates = searchFoods(normalized, 3);

  let bestMatch: FoodItem | null = null;
  if (candidates.length > 0) {
    bestMatch = candidates[0];
  } else {
    // Fallback: try raw name
    const rawCandidates = searchFoods(detected.name, 1);
    if (rawCandidates.length > 0) {
      bestMatch = rawCandidates[0];
    }
  }

  const grams = Math.round(detected.estimated_grams || 100);

  if (!bestMatch) {
    // If not matched, create safe default approximation with 0.40 confidence fallback
    const kcal = Math.round(150 * (grams / 100));
    const protein = Math.round(5 * (grams / 100) * 10) / 10;
    const carbs = Math.round(20 * (grams / 100) * 10) / 10;
    const fat = Math.round(5 * (grams / 100) * 10) / 10;

    return {
      name: detected.name,
      detectedName: detected.name,
      cuisine_hint: detected.cuisine_hint,
      confidence: Math.min(detected.confidence, 0.49),
      alternatives: detected.alternatives || [],
      grams,
      kcal,
      protein,
      carbs,
      fat,
      source: "unmatched",
      atwaterValid: true,
    };
  }

  // Calculate actual macros from verified database per-100g values:
  // nutrient = per_100g_value * grams / 100
  const ratio = grams / 100;
  const kcal = Math.round(bestMatch.kcal_100g * ratio);
  const protein = Math.round(bestMatch.protein_100g * ratio * 10) / 10;
  const carbs = Math.round(bestMatch.carbs_100g * ratio * 10) / 10;
  const fat = Math.round(bestMatch.fat_100g * ratio * 10) / 10;

  const atwater = checkAtwaterSanity(bestMatch.kcal_100g, bestMatch.protein_100g, bestMatch.carbs_100g, bestMatch.fat_100g);

  return {
    id: bestMatch.id,
    name: bestMatch.name,
    detectedName: detected.name,
    cuisine_hint: detected.cuisine_hint,
    confidence: detected.confidence,
    alternatives: detected.alternatives || [],
    grams,
    kcal,
    protein,
    carbs,
    fat,
    default_serving_g: bestMatch.default_serving_g,
    serving_label: bestMatch.serving_label,
    source: bestMatch.source,
    atwaterValid: atwater.isValid,
  };
}

/**
 * Match a full list of detected items and aggregate meal totals
 */
export function aggregateMealNutrition(items: DetectedItem[]) {
  const matchedItems = items.map(matchDetectedFood);

  const totalGrams = matchedItems.reduce((acc, i) => acc + i.grams, 0);
  const totalKcal = matchedItems.reduce((acc, i) => acc + i.kcal, 0);
  const protein = Math.round(matchedItems.reduce((acc, i) => acc + i.protein, 0) * 10) / 10;
  const carbs = Math.round(matchedItems.reduce((acc, i) => acc + i.carbs, 0) * 10) / 10;
  const fat = Math.round(matchedItems.reduce((acc, i) => acc + i.fat, 0) * 10) / 10;

  return {
    items: matchedItems,
    totalGrams,
    totalKcal,
    macros: {
      protein,
      carbs,
      fat,
    },
  };
}
