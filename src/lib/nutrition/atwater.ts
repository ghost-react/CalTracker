/**
 * Atwater Factor Sanity Checker
 *
 * Atwater energy estimation:
 * 1g Protein = 4 kcal
 * 1g Carbohydrate = 4 kcal
 * 1g Fat = 9 kcal
 *
 * Discrepancies > 15% between calculated and stated kcal are flagged.
 */

export interface AtwaterCheckResult {
  expectedKcal: number;
  statedKcal: number;
  differenceKcal: number;
  percentageDifference: number;
  isValid: boolean; // within 15% tolerance
}

export function checkAtwaterSanity(
  kcal: number,
  protein: number,
  carbs: number,
  fat: number,
  tolerance = 0.15
): AtwaterCheckResult {
  const expectedKcal = Math.round(protein * 4 + carbs * 4 + fat * 9);
  const statedKcal = Math.round(kcal);

  // If both are virtually zero (e.g. water, diet drinks), valid by definition
  if (expectedKcal === 0 && statedKcal === 0) {
    return {
      expectedKcal: 0,
      statedKcal: 0,
      differenceKcal: 0,
      percentageDifference: 0,
      isValid: true,
    };
  }

  const denominator = Math.max(expectedKcal, statedKcal, 1);
  const differenceKcal = Math.abs(expectedKcal - statedKcal);
  const percentageDifference = Math.round((differenceKcal / denominator) * 100);

  const isValid = percentageDifference <= tolerance * 100;

  return {
    expectedKcal,
    statedKcal,
    differenceKcal,
    percentageDifference,
    isValid,
  };
}
