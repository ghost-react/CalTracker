import { describe, it, expect } from "vitest";
import { searchFoods, calculateTrigramSimilarity, generateTrigrams } from "@/lib/nutrition/search";

describe("Trigram Search Engine", () => {
  it("should generate character trigrams correctly with padding", () => {
    const trigrams = generateTrigrams("roti");
    // "  roti " -> "  r", " ro", "rot", "oti", "ti "
    expect(trigrams.has("  r")).toBe(true);
    expect(trigrams.has(" ro")).toBe(true);
    expect(trigrams.has("rot")).toBe(true);
    expect(trigrams.has("oti")).toBe(true);
    expect(trigrams.has("ti ")).toBe(true);
  });

  it("should calculate high similarity for identical strings", () => {
    const similarity = calculateTrigramSimilarity("Dal Tadka", "Dal Tadka");
    expect(similarity).toBe(1.0);
  });

  it("should find exact matches with highest ranking", () => {
    const results = searchFoods("Dal Tadka", 5);
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].name.toLowerCase()).toContain("dal tadka");
    expect(results[0].kcal_100g).toBe(116);
    expect(results[0].protein_100g).toBe(6.8);
    expect(results[0].source).toBe("curated");
  });

  it("should tolerate misspellings and find relevant foods", () => {
    // Test 1: Misspelling 'chiken' -> Chicken
    const chickenResults = searchFoods("chiken", 5);
    expect(chickenResults.length).toBeGreaterThan(0);
    const hasChicken = chickenResults.some((item) =>
      item.name.toLowerCase().includes("chicken")
    );
    expect(hasChicken).toBe(true);

    // Test 2: Misspelling 'rotti' -> Roti / Chapati
    const rotiResults = searchFoods("rotti", 5);
    expect(rotiResults.length).toBeGreaterThan(0);
    const hasRoti = rotiResults.some((item) =>
      item.name.toLowerCase().includes("roti")
    );
    expect(hasRoti).toBe(true);

    // Test 3: Misspelling 'dall' -> Dal
    const dalResults = searchFoods("dall", 5);
    expect(dalResults.length).toBeGreaterThan(0);
    const hasDal = dalResults.some((item) =>
      item.name.toLowerCase().includes("dal")
    );
    expect(hasDal).toBe(true);

    // Test 4: 'paneer' search
    const paneerResults = searchFoods("panir", 5);
    expect(paneerResults.length).toBeGreaterThan(0);
    const hasPaneer = paneerResults.some((item) =>
      item.name.toLowerCase().includes("paneer")
    );
    expect(hasPaneer).toBe(true);
  });

  it("should return empty array for empty or whitespace query", () => {
    expect(searchFoods("")).toEqual([]);
    expect(searchFoods("   ")).toEqual([]);
  });

  it("should include verified macro nutrients and serving info", () => {
    const results = searchFoods("Steamed Basmati Rice", 1);
    expect(results.length).toBe(1);
    const rice = results[0];
    expect(rice.name).toBe("Steamed Basmati Rice");
    expect(rice.source).toBe("ifct");
    expect(rice.kcal_100g).toBe(130);
    expect(rice.protein_100g).toBe(2.7);
    expect(rice.carbs_100g).toBe(28.2);
    expect(rice.fat_100g).toBe(0.4);
    expect(rice.default_serving_g).toBe(150);
  });
});
