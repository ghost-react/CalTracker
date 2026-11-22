import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { normalizeFoodName, getFoodCacheKey } from "@/lib/image/normalize";
import { CURRENT_IMAGE_PROMPT_VERSION } from "@/lib/ai/image-prompts";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { executeFoodImageJob, inMemoryFoodImages } from "@/lib/jobs/food-image-job";

// Daily generation quota tracker (per user/IP). Counts only REAL generations, not cache hits.
const userDailyGenCount = new Map<string, { count: number; date: string }>();

// Rate limiting in-memory tracker (requests per minute)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string, limit = 30, windowMs = 60000): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= limit) return false;
  entry.count++;
  return true;
}

const QuerySchema = z.object({
  food: z.string().min(1, "Food name is required").max(100),
  cuisine: z.string().max(50).optional(),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const parseResult = QuerySchema.safeParse({
      food: searchParams.get("food") || undefined,
      cuisine: searchParams.get("cuisine") || undefined,
    });

    if (!parseResult.success) {
      return NextResponse.json(
        { error: "Invalid query parameter", details: parseResult.error.format() },
        { status: 400 }
      );
    }

    const { food: rawFood, cuisine } = parseResult.data;

    // 1. Rate Limiting Check
    const ip = request.headers.get("x-forwarded-for") || "127.0.0.1";
    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { status: "rate_limited", placeholder: true, error: "Rate limit exceeded" },
        { status: 429 }
      );
    }

    // 2. Global Kill Switch Check (IMAGE_GEN_ENABLED)
    if (process.env.IMAGE_GEN_ENABLED === "false") {
      return NextResponse.json({
        status: "disabled",
        placeholder: true,
        message: "AI image generation is temporarily disabled",
      });
    }

    // 3. Name Normalization & Cache Key
    const normalizedName = normalizeFoodName(rawFood);
    const foodKey = getFoodCacheKey(rawFood);
    const promptVersion = CURRENT_IMAGE_PROMPT_VERSION;
    const jobKey = `${foodKey}:${promptVersion}`;

    // 4. Lookup existing row in Database / in-memory cache
    let existingRecord: {
      status: "pending" | "ready" | "failed" | "blocked";
      image_path: string | null;
      image_url?: string;
      attempts: number;
    } | null = null;

    if (inMemoryFoodImages.has(jobKey)) {
      existingRecord = inMemoryFoodImages.get(jobKey)!;
    }

    const isPlaceholder =
      process.env.NODE_ENV === "test" ||
      !process.env.SUPABASE_URL ||
      process.env.SUPABASE_URL.includes("placeholder");

    if (!existingRecord && !isPlaceholder) {
      try {
        const supabase = await createClient();
        const { data } = await supabase
          .from("food_images")
          .select("status, image_path, attempts")
          .eq("food_key", foodKey)
          .eq("prompt_version", promptVersion)
          .maybeSingle();

        if (data) existingRecord = data;
      } catch {
        // Fallback to in-memory store
      }
    }

    // 5. Handle Existing Status
    if (existingRecord) {
      if (existingRecord.status === "ready") {
        // Cache hit: NEVER counts toward daily generation limit!
        let imageUrl = existingRecord.image_url;
        if (!imageUrl && existingRecord.image_path) {
          try {
            const admin = createAdminClient();
            const { data: signed } = await admin.storage
              .from("food-images")
              .createSignedUrl(existingRecord.image_path, 86400 * 7);
            imageUrl = signed?.signedUrl;
          } catch {
            imageUrl = `/api/storage/food-images/${existingRecord.image_path}`;
          }
        }

        return NextResponse.json({
          status: "ready",
          foodKey,
          imageUrl: imageUrl || "",
          placeholder: false,
        });
      }

      if (existingRecord.status === "pending") {
        return NextResponse.json({
          status: "pending",
          foodKey,
          placeholder: true,
        });
      }

      if (existingRecord.status === "blocked") {
        // Blocked rows are never retried
        return NextResponse.json({
          status: "blocked",
          foodKey,
          placeholder: true,
        });
      }

      if (existingRecord.status === "failed") {
        if (existingRecord.attempts >= 2) {
          return NextResponse.json({
            status: "failed",
            foodKey,
            placeholder: true,
          });
        }
        // May requeue if attempts < 2
      }
    }

    // 6. Check Per-User Daily Generation Limit
    // (Only real generations count; cache hits were already returned above)
    const todayStr = new Date().toISOString().split("T")[0];
    const userLimit = parseInt(process.env.IMAGE_GEN_DAILY_LIMIT || "10", 10);
    const userTracker = userDailyGenCount.get(ip) || { count: 0, date: todayStr };

    if (userTracker.date !== todayStr) {
      userTracker.count = 0;
      userTracker.date = todayStr;
    }

    if (userTracker.count >= userLimit) {
      return NextResponse.json({
        status: "limit_reached",
        foodKey,
        placeholder: true,
        message: `Daily illustration limit reached (${userLimit}/day)`,
      });
    }

    // Increment user's real generation count
    userTracker.count++;
    userDailyGenCount.set(ip, userTracker);

    // 7. Insert / Mark as pending
    const model = process.env.IMAGE_MODEL || "gemini-3.1-flash-image";
    if (!isPlaceholder) {
      try {
        const admin = createAdminClient();
        await admin.from("food_images").upsert(
          {
            food_key: foodKey,
            prompt_version: promptVersion,
            model,
            status: "pending",
            attempts: existingRecord ? existingRecord.attempts : 0,
          },
          { onConflict: "food_key,prompt_version" }
        );
      } catch {
        // Fallback
      }
    }

    inMemoryFoodImages.set(jobKey, {
      id: crypto.randomUUID(),
      food_key: foodKey,
      food_id: null,
      prompt_version: promptVersion,
      model,
      image_path: null,
      status: "pending",
      attempts: existingRecord ? existingRecord.attempts : 0,
      created_at: new Date().toISOString(),
    });

    // 8. Enqueue asynchronous background generation job
    // (Does not block the HTTP response; returns placeholder immediately)
    setTimeout(() => {
      executeFoodImageJob(foodKey, normalizedName, cuisine, promptVersion).catch(console.error);
    }, 0);

    return NextResponse.json({
      status: "pending",
      foodKey,
      placeholder: true,
    });
  } catch (err: unknown) {
    console.error("Food image API error:", err);
    // Never crash or block meal logging; fall back to placeholder
    return NextResponse.json(
      { status: "failed", placeholder: true, error: "Internal server error" },
      { status: 200 }
    );
  }
}
