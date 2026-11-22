import { FoodItem } from "./types";
import usdaFoodsData from "./data/usda_foods.json";
import indianFoodsData from "./data/indian_foods.json";

// Combined in-memory dataset of verified foods
export const allFoods: FoodItem[] = [
  ...(indianFoodsData as FoodItem[]),
  ...(usdaFoodsData as FoodItem[]),
];

/**
 * Generate character trigrams for a given string (used by pg_trgm and our similarity matcher)
 */
export function generateTrigrams(text: string): Set<string> {
  const normalized = `  ${text.toLowerCase().trim()} `;
  const trigrams = new Set<string>();
  for (let i = 0; i <= normalized.length - 3; i++) {
    trigrams.add(normalized.substring(i, i + 3));
  }
  return trigrams;
}

/**
 * Calculate trigram similarity between two strings (Dice coefficient equivalent to Postgres similarity())
 */
export function calculateTrigramSimilarity(str1: string, str2: string): number {
  if (!str1 || !str2) return 0;
  
  const s1 = str1.toLowerCase().trim();
  const s2 = str2.toLowerCase().trim();
  
  // Exact or prefix match bonus
  if (s1 === s2) return 1.0;
  if (s2.includes(s1) || s1.includes(s2)) {
    const longer = Math.max(s1.length, s2.length);
    const shorter = Math.min(s1.length, s2.length);
    const bonus = 0.5 + (0.5 * shorter) / longer;
    return bonus;
  }

  const tg1 = generateTrigrams(s1);
  const tg2 = generateTrigrams(s2);

  let matches = 0;
  for (const tg of tg1) {
    if (tg2.has(tg)) {
      matches++;
    }
  }

  const total = tg1.size + tg2.size;
  return total === 0 ? 0 : (2 * matches) / total;
}

/**
 * Search foods by query string using trigram fuzzy matching
 */
export function searchFoods(query: string, limit = 20, dataset: FoodItem[] = allFoods): FoodItem[] {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return [];

  const scored: Array<FoodItem & { score: number }> = [];

  for (const food of dataset) {
    const score = calculateTrigramSimilarity(trimmed, food.name);
    // Threshold of 0.20 to capture misspellings like 'rotti' for 'Roti' or 'chiken' for 'Chicken'
    if (score >= 0.18) {
      scored.push({
        ...food,
        score,
        similarity: Math.round(score * 100) / 100,
      });
    }
  }

  // Sort by score descending, then by name length ascending (closer matches first)
  scored.sort((a, b) => {
    if (b.score !== a.score) {
      return b.score - a.score;
    }
    return a.name.length - b.name.length;
  });

  return scored.slice(0, limit);
}
