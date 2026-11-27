import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { processMealImage } from "@/lib/storage/image";
import { getRecognizer } from "@/lib/ai/recognizer";
import { aggregateMealNutrition } from "@/lib/nutrition/matching";
import { ScanResponseData } from "@/lib/ai/types";

// Rate limiting in-memory fallback
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

// Per-user concurrent scan lock with expiry (30 seconds)
const activeScanLocks = new Map<string, number>();

function acquireScanLock(userId: string, ttlMs = 30000): boolean {
  const now = Date.now();
  const existingLockTime = activeScanLocks.get(userId);
  if (existingLockTime && now - existingLockTime < ttlMs) {
    return false; // Scan already in progress
  }
  activeScanLocks.set(userId, now);
  return true;
}

function releaseScanLock(userId: string) {
  activeScanLocks.delete(userId);
}

function checkRateLimit(ip: string, limit = 20, windowMs = 60000): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);

  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (entry.count >= limit) {
    return false;
  }

  entry.count++;
  return true;
}

export async function POST(request: NextRequest) {
  try {
    // 1. Global Kill Switch Check (cost & emergency protection)
    if (process.env.AI_SCAN_KILL_SWITCH === "true") {
      return NextResponse.json(
        {
          error: "AI meal scan is temporarily paused. Please use manual entry to log your meal!",
          canFallbackToManual: true,
        },
        { status: 503 }
      );
    }

    const ip = request.headers.get("x-forwarded-for") || "127.0.0.1";
    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        {
          error: "Rate limit exceeded. Please wait a moment before trying again.",
          canFallbackToManual: true,
        },
        { status: 429 }
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const userId = user?.id || ip || "guest-user-trial";

    // Concurrency Lock: reject a second concurrent scan from the same user while one is active
    if (!acquireScanLock(userId)) {
      return NextResponse.json(
        {
          error: "A scan is already in progress. Please wait for it to complete.",
          alreadyProcessing: true,
        },
        { status: 409 }
      );
    }

    // 2. Server-side Daily Scan Quota & Hard Spend Cap Check
    const dailyLimit = parseInt(process.env.DAILY_SCAN_LIMIT_FREE || "5", 10);
    const hardDailyCap = parseInt(process.env.AI_DAILY_HARD_CAP || "20", 10);

    if (user) {
      const today = new Date().toISOString().split("T")[0];
      const { data: usage } = await supabase
        .from("scan_usage")
        .select("scan_count")
        .eq("user_id", userId)
        .eq("scan_date", today)
        .single();

      if (usage && usage.scan_count >= hardDailyCap) {
        return NextResponse.json(
          {
            error: "Maximum daily scan ceiling reached to protect account limits. Please enter meals manually.",
            canFallbackToManual: true,
          },
          { status: 429 }
        );
      }

      if (usage && usage.scan_count >= dailyLimit) {
        return NextResponse.json(
          {
            error: `Daily scan limit of ${dailyLimit} reached. You can still enter your meal manually!`,
            canFallbackToManual: true,
          },
          { status: 429 }
        );
      }
    }

    const formData = await request.formData();
    const file = formData.get("image") as File | null;
    const stickerDataUrl = (formData.get("stickerDataUrl") as string | null) || undefined;

    if (!file) {
      return NextResponse.json(
        { error: "No image provided. Please select or capture a photo." },
        { status: 400 }
      );
    }

    // Server-side type and size validation
    const allowedMimeTypes = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];
    if (!allowedMimeTypes.includes(file.type.toLowerCase()) && !file.name.match(/\.(jpg|jpeg|png|webp|heic)$/i)) {
      return NextResponse.json(
        { error: "Unsupported image format. Please upload a JPG, PNG, WEBP, or HEIC photo." },
        { status: 400 }
      );
    }

    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: "Image size exceeds 10 MB limit. Please choose a smaller photo." },
        { status: 400 }
      );
    }

    const fileBuffer = Buffer.from(await file.arrayBuffer());

    // Strip EXIF/GPS and re-encode/downscale to 1024px webp
    const processed = await processMealImage(fileBuffer, userId);

    // Call vision model via configured recognizer (default: Gemini 3.8 Flash)
    const base64ForModel = processed.fullBuffer.toString("base64");
    const recognizer = getRecognizer();
    const aiResult = await recognizer.recognize(base64ForModel, "image/webp");

    // Handle non-food detection or empty items
    if (!aiResult.is_food || !aiResult.items || aiResult.items.length === 0) {
      const responseData: ScanResponseData = {
        is_food: false,
        confidenceTier: "low",
        primaryName: "No food detected",
        totalKcal: 0,
        totalGrams: 0,
        macros: { protein: 0, carbs: 0, fat: 0 },
        goals: { kcal: 2000, protein: 140, carbs: 200, fat: 65 }, // TODO: Phase 3 user profile goals
        items: [],
        stickerUrl: stickerDataUrl || `data:image/webp;base64,${processed.thumbnailBuffer.toString("base64")}`,
        notes: aiResult.notes || "We couldn't clearly identify any food in this picture.",
        disclaimer: "Nutrition values are estimates and not medical advice.",
      };
      return NextResponse.json(responseData);
    }

    // Match against verified database and calculate macros
    const { items: matchedItems, totalGrams, totalKcal, macros } = aggregateMealNutrition(aiResult.items);

    // Determine confidence tier
    const avgConfidence =
      matchedItems.reduce((acc, i) => acc + i.confidence, 0) / matchedItems.length;

    let confidenceTier: "high" | "medium" | "low" = "medium";
    if (avgConfidence >= 0.8) {
      confidenceTier = "high";
    } else if (avgConfidence < 0.5) {
      confidenceTier = "low";
    }

    // Primary composite title (e.g. "Dal Tadka with Steamed Basmati Rice")
    const primaryName =
      matchedItems.length === 1
        ? matchedItems[0].name
        : matchedItems.map((i) => i.name).slice(0, 2).join(" with ");

    // Increment scan usage count if user is authenticated
    if (user) {
      const today = new Date().toISOString().split("T")[0];
      try {
        await supabase.rpc("increment_scan_count", { p_user_id: userId, p_date: today });
      } catch {
        await supabase
          .from("scan_usage")
          .upsert({ user_id: userId, scan_date: today, scan_count: 1 }, { onConflict: "user_id,scan_date" });
      }
    }

    const responseData: ScanResponseData = {
      is_food: true,
      confidenceTier,
      primaryName,
      totalKcal,
      totalGrams,
      macros,
      goals: { kcal: 2000, protein: 140, carbs: 200, fat: 65 }, // TODO: Phase 3 user profile goals
      items: matchedItems,
      stickerUrl: stickerDataUrl || `data:image/webp;base64,${processed.thumbnailBuffer.toString("base64")}`,
      notes: aiResult.notes,
      disclaimer: "Nutrition values are estimates and not medical advice.",
    };

    return NextResponse.json(responseData);
  } catch (err: unknown) {
    console.error("[POST /api/scan] Error:", err);
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Failed to analyze meal photo",
        canFallbackToManual: true,
      },
      { status: 500 }
    );
  } finally {
    const ip = request.headers.get("x-forwarded-for") || "127.0.0.1";
    // We release lock in finally block
    const userOrIp = ip || "guest-user-trial";
    releaseScanLock(userOrIp);
  }
}
