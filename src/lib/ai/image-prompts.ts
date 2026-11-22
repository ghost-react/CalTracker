/**
 * Prompt Templates for Food Image Generation (Task A.2)
 *
 * Requirements:
 * - Versioned prompt template (CURRENT_IMAGE_PROMPT_VERSION = "v1")
 * - Only food name and cuisine hint go into the prompt (no user identifiers or private details)
 * - Isolated sticker illustration, die-cut style, clean white background, appetizing, no cutlery, no text
 */

export const CURRENT_IMAGE_PROMPT_VERSION = "v1";

/**
 * Builds the image generation prompt for a food item
 */
export function buildFoodImagePrompt(foodName: string, cuisineHint?: string): string {
  const cuisine = cuisineHint ? ` (${cuisineHint} cuisine)` : "";
  return `Isolated sticker illustration of ${foodName}${cuisine}, delicious appetizing food presentation, clean white background, die-cut vector style, vibrant colors, soft lighting, no text, no cutlery, centered on canvas`;
}
