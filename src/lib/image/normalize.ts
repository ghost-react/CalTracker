/**
 * Food Name Normalization for Reference Images (Task A.1)
 *
 * Normalizes input food queries to generate a consistent, canonical `food_key`:
 * 1. Lowercases the string
 * 2. Trims leading/trailing whitespace
 * 3. Collapses multiple spaces/newlines into a single space
 * 4. Strips extraneous punctuation (commas, periods, exclamation marks, parentheses, quotes, etc.)
 * 5. Applies synonym mapping to match canonical dishes (e.g. "dal fry" -> "dal tadka", "daal" -> "dal tadka")
 */

export const FOOD_SYNONYMS: Record<string, string> = {
  // Indian Staples
  "dal fry": "dal tadka",
  "yellow dal fry": "dal tadka",
  "yellow dal": "dal tadka",
  "daal": "dal tadka",
  "toor dal": "toor dal",
  "dal makhani": "dal makhani",
  "maa ki dal": "dal makhani",
  "yellow moong dal": "yellow moong dal",
  "moong dal": "yellow moong dal",
  "chana dal": "chana dal",
  "masoor dal": "masoor dal",
  "sambhar": "sambar",
  "chapatti": "roti",
  "chapati": "roti",
  "phulka": "roti",
  "fulka": "roti",
  "roti with ghee": "roti",
  "plain naan": "naan",
  "naan bread": "naan",
  "butter naan bread": "butter naan",
  "plain paratha": "paratha",
  "white rice": "steamed rice",
  "boiled rice": "steamed rice",
  "basmati rice": "steamed rice",
  "steamed basmati rice": "steamed rice",
  "jeera pulao": "jeera rice",
  "veg biryani": "vegetable biryani",
  "curd": "dahi",
  "yogurt": "dahi",
  "dahi curd": "dahi",
  "chole": "chana masala",
  "rajmah": "rajma masala",
  "rajma": "rajma masala",
  "paneer sabji": "paneer butter masala",
  "saag paneer": "palak paneer",
  "oats": "oatmeal",
  "rolled oats": "oatmeal",

  // Western & Global Staples
  "scrambled eggs": "scrambled egg",
  "boiled eggs": "boiled egg",
  "egg": "boiled egg",
  "chicken": "chicken breast",
  "chicken breasts": "chicken breast",
  "grilled chicken": "chicken breast",
  "avocados": "avocado",
  "apples": "apple",
  "bananas": "banana",
  "toast": "whole wheat toast",
  "wheat toast": "whole wheat toast",
  "white bread toast": "white toast",
};

/**
 * Normalizes a raw food name into a canonical, deduplicated food_key for image caching.
 */
export function normalizeFoodName(rawName: string): string {
  if (!rawName) return "";

  // 1. Lowercase and trim
  let cleaned = rawName.toLowerCase().trim();

  // 2. Strip punctuation: commas, periods, exclamation marks, colons, semicolons, quotes, brackets, slashes
  cleaned = cleaned.replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?"'\[\]]/g, " ");

  // 3. Collapse multiple whitespace characters into single space
  cleaned = cleaned.replace(/\s+/g, " ").trim();

  // 4. Strip common conversational, article, or quantity qualifiers at start/end repeatedly
  const prefixRegex = /^(a|an|the|plate of|bowl of|cup of|serving of|homemade|fresh|cooked|steamed|warm|hot|delicious|slice of|piece of)\s+/i;
  let prevCleaned = "";
  while (cleaned !== prevCleaned) {
    prevCleaned = cleaned;
    cleaned = cleaned.replace(prefixRegex, "").trim();
  }
  cleaned = cleaned.replace(/\s+(curry|gravy)$/i, "").trim();

  // 5. Special multi-staple canonicalization
  if (cleaned.includes("roti") || cleaned.includes("chapati") || cleaned.includes("phulka")) {
    cleaned = "roti";
  }

  // 6. Check synonym mapping
  if (FOOD_SYNONYMS[cleaned]) {
    cleaned = FOOD_SYNONYMS[cleaned];
  }

  // 7. Return canonical snake-case / lower spaced food key
  return cleaned;
}

/**
 * Creates a slugified cache key suitable for database index and file storage names.
 */
export function getFoodCacheKey(rawName: string): string {
  const normalized = normalizeFoodName(rawName);
  return normalized.replace(/\s+/g, "_");
}
