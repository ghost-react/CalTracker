import { createAdminClient } from "@/lib/supabase/server";
import { getFoodImageGenerator } from "@/lib/ai/image-generator";
import { processAndStoreFoodImage } from "@/lib/storage/food-images";
import { CURRENT_IMAGE_PROMPT_VERSION } from "@/lib/ai/image-prompts";

// In-memory active jobs set to prevent duplicate concurrent generation runs
const activeJobs = new Set<string>();

// Mock in-memory food_images cache when Supabase database is offline/unreachable
export const inMemoryFoodImages = new Map<
  string,
  {
    id: string;
    food_key: string;
    food_id: string | null;
    prompt_version: string;
    model: string;
    image_path: string | null;
    image_url?: string;
    status: "pending" | "ready" | "failed" | "blocked";
    attempts: number;
    created_at: string;
  }
>();

/**
 * Executes food image generation, processing, and persistence in the background.
 */
export async function executeFoodImageJob(
  foodKey: string,
  foodName: string,
  cuisineHint?: string,
  promptVersion = CURRENT_IMAGE_PROMPT_VERSION
): Promise<void> {
  const jobKey = `${foodKey}:${promptVersion}`;
  if (activeJobs.has(jobKey)) {
    console.log(`[FoodImageJob] Job already in progress for ${jobKey}, skipping duplicate launch.`);
    return;
  }

  activeJobs.add(jobKey);

  try {
    const generator = getFoodImageGenerator();
    const model = process.env.IMAGE_MODEL || "gemini-3.1-flash-image";

    console.log(`[FoodImageJob] Starting generation for "${foodName}" (key: ${foodKey}, model: ${model})`);

    const result = await generator.generate(foodName, cuisineHint);

    let supabaseAdmin = null;
    const isPlaceholder =
      process.env.NODE_ENV === "test" ||
      !process.env.SUPABASE_URL ||
      process.env.SUPABASE_URL.includes("placeholder") ||
      !process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.SUPABASE_SERVICE_ROLE_KEY.includes("placeholder");

    if (!isPlaceholder) {
      try {
        supabaseAdmin = createAdminClient();
      } catch {
        supabaseAdmin = null;
      }
    }

    if (result.status === "ready" && result.imageBuffer) {
      // Process with sharp and store in Supabase bucket
      const stored = await processAndStoreFoodImage(result.imageBuffer, foodKey, promptVersion);

      // Update in-memory fallback
      const existing = inMemoryFoodImages.get(jobKey);
      inMemoryFoodImages.set(jobKey, {
        id: existing?.id || crypto.randomUUID(),
        food_key: foodKey,
        food_id: null,
        prompt_version: promptVersion,
        model,
        image_path: stored.imagePath,
        image_url: stored.publicUrl,
        status: "ready",
        attempts: (existing?.attempts || 0) + 1,
        created_at: existing?.created_at || new Date().toISOString(),
      });

      // Update Database
      if (supabaseAdmin) {
        await supabaseAdmin
          .from("food_images")
          .update({
            status: "ready",
            image_path: stored.imagePath,
            attempts: (existing?.attempts || 0) + 1,
          })
          .eq("food_key", foodKey)
          .eq("prompt_version", promptVersion);
      }

      console.log(`[FoodImageJob] Completed successfully for "${foodName}". Stored at: ${stored.imagePath}`);
    } else if (result.status === "blocked") {
      const existing = inMemoryFoodImages.get(jobKey);
      inMemoryFoodImages.set(jobKey, {
        id: existing?.id || crypto.randomUUID(),
        food_key: foodKey,
        food_id: null,
        prompt_version: promptVersion,
        model,
        image_path: null,
        status: "blocked",
        attempts: (existing?.attempts || 0) + 1,
        created_at: existing?.created_at || new Date().toISOString(),
      });

      if (supabaseAdmin) {
        await supabaseAdmin
          .from("food_images")
          .update({
            status: "blocked",
            attempts: (existing?.attempts || 0) + 1,
          })
          .eq("food_key", foodKey)
          .eq("prompt_version", promptVersion);
      }
      console.warn(`[FoodImageJob] Food "${foodName}" marked as blocked by policy.`);
    } else {
      // Failed
      const existing = inMemoryFoodImages.get(jobKey);
      const attempts = (existing?.attempts || 0) + 1;
      inMemoryFoodImages.set(jobKey, {
        id: existing?.id || crypto.randomUUID(),
        food_key: foodKey,
        food_id: null,
        prompt_version: promptVersion,
        model,
        image_path: null,
        status: "failed",
        attempts,
        created_at: existing?.created_at || new Date().toISOString(),
      });

      if (supabaseAdmin) {
        await supabaseAdmin
          .from("food_images")
          .update({
            status: "failed",
            attempts,
          })
          .eq("food_key", foodKey)
          .eq("prompt_version", promptVersion);
      }
      console.error(`[FoodImageJob] Food "${foodName}" generation attempt failed (${attempts} attempts).`);
    }
  } catch (err) {
    console.error(`[FoodImageJob] Unexpected error during job execution for ${jobKey}:`, err);
  } finally {
    activeJobs.delete(jobKey);
  }
}
