/**
 * Pre-generation script for common food reference illustrations (Task A.6)
 *
 * Usage:
 *   npx tsx scripts/pregenerate-food-images.ts [--dry-run] [--limit=30]
 *
 * Notes:
 * - Reads common staples from the foods database / curated list.
 * - Checks existing `ready` rows in `food_images` and skips them.
 * - Concurrency capped at 2 to prevent rate limits.
 * - Supports `--dry-run` showing number of images to generate and estimated API cost.
 * - Manual execution only; NEVER run in CI.
 */

import { normalizeFoodName, getFoodCacheKey } from "../src/lib/image/normalize";
import { CURRENT_IMAGE_PROMPT_VERSION } from "../src/lib/ai/image-prompts";
import { getFoodImageGenerator } from "../src/lib/ai/image-generator";
import { processAndStoreFoodImage } from "../src/lib/storage/food-images";
import { createAdminClient } from "../src/lib/supabase/server";

// Curated list of high-frequency everyday foods (Indian & Western staples)
export const COMMON_FOOD_TARGETS = [
  { name: "Dal Tadka", cuisine: "Indian" },
  { name: "Steamed Basmati Rice", cuisine: "Indian" },
  { name: "Roti / Chapati", cuisine: "Indian" },
  { name: "Masala Dosa", cuisine: "South Indian" },
  { name: "Idli Sambar", cuisine: "South Indian" },
  { name: "Poha", cuisine: "Indian" },
  { name: "Paneer Butter Masala", cuisine: "North Indian" },
  { name: "Palak Paneer", cuisine: "North Indian" },
  { name: "Chicken Biryani", cuisine: "Indian" },
  { name: "Vegetable Biryani", cuisine: "Indian" },
  { name: "Chana Masala (Chole)", cuisine: "North Indian" },
  { name: "Rajma Masala", cuisine: "North Indian" },
  { name: "Aloo Paratha", cuisine: "North Indian" },
  { name: "Plain Curd / Dahi", cuisine: "Indian" },
  { name: "Upma", cuisine: "South Indian" },
  { name: "Boiled Egg", cuisine: "Global" },
  { name: "Scrambled Eggs", cuisine: "Western" },
  { name: "Grilled Chicken Breast", cuisine: "Western" },
  { name: "Oatmeal", cuisine: "Western" },
  { name: "Whole Wheat Toast", cuisine: "Western" },
  { name: "Avocado Toast", cuisine: "Western" },
  { name: "Apple", cuisine: "Global" },
  { name: "Banana", cuisine: "Global" },
  { name: "Greek Yogurt", cuisine: "Western" },
  { name: "Mixed Green Salad", cuisine: "Global" },
  { name: "Pasta with Tomato Sauce", cuisine: "Italian" },
  { name: "Khichdi", cuisine: "Indian" },
  { name: "Sambar", cuisine: "South Indian" },
  { name: "Pav Bhaji", cuisine: "Indian" },
  { name: "Gulab Jamun", cuisine: "Indian Dessert" },
];

const ESTIMATED_COST_PER_IMAGE_USD = 0.03;

async function main() {
  const args = process.argv.slice(2);
  const isDryRun = args.includes("--dry-run");
  const limitArg = args.find((a) => a.startsWith("--limit="));
  const limit = limitArg ? parseInt(limitArg.split("=")[1], 10) : COMMON_FOOD_TARGETS.length;

  console.log("=================================================");
  console.log("CalTracker Reference Image Pre-generation Script");
  console.log(`Mode: ${isDryRun ? "DRY RUN (Preview Only)" : "LIVE GENERATION"}`);
  console.log(`Target list count: ${COMMON_FOOD_TARGETS.length} (Limit: ${limit})`);
  console.log("=================================================\n");

  const targets = COMMON_FOOD_TARGETS.slice(0, limit);

  let supabaseAdmin;
  try {
    supabaseAdmin = createAdminClient();
  } catch {
    supabaseAdmin = null;
  }

  // 1. Check existing ready images
  const toGenerate: typeof targets = [];
  const alreadyReady: string[] = [];

  for (const item of targets) {
    const foodKey = getFoodCacheKey(item.name);
    let isReady = false;

    if (supabaseAdmin) {
      try {
        const { data } = await supabaseAdmin
          .from("food_images")
          .select("status")
          .eq("food_key", foodKey)
          .eq("prompt_version", CURRENT_IMAGE_PROMPT_VERSION)
          .maybeSingle();

        if (data && data.status === "ready") {
          isReady = true;
        }
      } catch {
        // DB unreachable, assume not ready
      }
    }

    if (isReady) {
      alreadyReady.push(item.name);
    } else {
      toGenerate.push(item);
    }
  }

  console.log(`Existing 'ready' images in cache: ${alreadyReady.length}`);
  console.log(`Images to generate: ${toGenerate.length}`);
  const totalCost = (toGenerate.length * ESTIMATED_COST_PER_IMAGE_USD).toFixed(2);
  console.log(`Estimated API Cost: $${totalCost} USD (@ $${ESTIMATED_COST_PER_IMAGE_USD}/image)\n`);

  if (isDryRun) {
    console.log("--- Items that would be generated ---");
    toGenerate.forEach((item, idx) => {
      console.log(`  ${idx + 1}. ${item.name} (${item.cuisine}) -> key: "${getFoodCacheKey(item.name)}"`);
    });
    console.log("\n[DRY RUN COMPLETE] No images were generated or API calls made.");
    return;
  }

  if (toGenerate.length === 0) {
    console.log("All target food illustrations are already cached and ready! Nothing to do.");
    return;
  }

  // 2. Live Generation with Concurrency = 2
  console.log("Starting live generation (concurrency: 2)...");
  const generator = getFoodImageGenerator();
  let completed = 0;
  let succeeded = 0;
  let failed = 0;

  // Concurrency pool helper
  const pool = async (items: typeof toGenerate, concurrency: number) => {
    let index = 0;
    const workers = new Array(concurrency).fill(null).map(async (_, workerId) => {
      while (index < items.length) {
        const currentItem = items[index++];
        const foodKey = getFoodCacheKey(currentItem.name);
        const normalizedName = normalizeFoodName(currentItem.name);

        console.log(
          `[Worker ${workerId + 1}] (${index}/${items.length}) Generating "${currentItem.name}"...`
        );

        try {
          const res = await generator.generate(normalizedName, currentItem.cuisine);
          if (res.status === "ready" && res.imageBuffer) {
            const stored = await processAndStoreFoodImage(
              res.imageBuffer,
              foodKey,
              CURRENT_IMAGE_PROMPT_VERSION
            );

            if (supabaseAdmin) {
              await supabaseAdmin.from("food_images").upsert(
                {
                  food_key: foodKey,
                  prompt_version: CURRENT_IMAGE_PROMPT_VERSION,
                  model: res.model,
                  image_path: stored.imagePath,
                  status: "ready",
                  attempts: 1,
                },
                { onConflict: "food_key,prompt_version" }
              );
            }
            succeeded++;
            console.log(`  ✓ Finished "${currentItem.name}" in ${res.latencyMs}ms`);
          } else {
            failed++;
            console.warn(`  ✗ Failed/Blocked "${currentItem.name}": status=${res.status}`);
          }
        } catch (err) {
          failed++;
          console.error(`  ✗ Error generating "${currentItem.name}":`, err);
        } finally {
          completed++;
        }
      }
    });

    await Promise.all(workers);
  };

  await pool(toGenerate, 2);

  console.log("\n=================================================");
  console.log("PRE-GENERATION SUMMARY");
  console.log(`Total Target: ${targets.length}`);
  console.log(`Skipped (Already cached): ${alreadyReady.length}`);
  console.log(`Processed: ${completed}`);
  console.log(`Succeeded: ${succeeded}`);
  console.log(`Failed: ${failed}`);
  console.log("=================================================");
}

main().catch((err) => {
  console.error("Pre-generation script encountered an error:", err);
  process.exit(1);
});
