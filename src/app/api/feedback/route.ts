import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import { inMemoryFeedback, FeedbackRecord } from "@/lib/feedback/store";

const FeedbackSchema = z.object({
  activity: z.string().min(1).max(100),
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(3, "Please write at least a few words of feedback").max(1000),
  screenshotData: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parseResult = FeedbackSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        { error: "Invalid feedback input", details: parseResult.error.format() },
        { status: 400 }
      );
    }

    const { activity, rating, comment, screenshotData } = parseResult.data;

    let userId: string | null = null;
    try {
      const supabase = await createClient();
      const { data: authData } = await supabase.auth.getUser();
      if (authData?.user) {
        userId = authData.user.id;
      }
    } catch {
      // User may be anonymous or in test environment
    }

    let screenshotPath: string | null = null;
    if (screenshotData && screenshotData.startsWith("data:image/")) {
      screenshotPath = `feedback/screenshot-${Date.now()}.png`;
    }

    const recordId = `fb-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const record: FeedbackRecord = {
      id: recordId,
      user_id: userId,
      activity,
      rating,
      comment,
      screenshot_path: screenshotPath,
      created_at: new Date().toISOString(),
    };

    inMemoryFeedback.set(recordId, record);

    // Save to database if connected
    try {
      const supabaseAdmin = createAdminClient();
      await supabaseAdmin.from("feedback").insert({
        user_id: userId,
        activity,
        rating,
        comment,
        screenshot_path: screenshotPath,
      });
    } catch {
      // Offline/test fallback
    }

    return NextResponse.json({
      success: true,
      message: "Thank you for helping us improve CalTracker!",
      feedbackId: recordId,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: "Failed to submit feedback", message: err instanceof Error ? err.message : String(err) },
      { status: 500 }
    );
  }
}

export async function GET() {
  // Service-role / admin feedback list
  return NextResponse.json({
    total: inMemoryFeedback.size,
    items: Array.from(inMemoryFeedback.values()),
  });
}
