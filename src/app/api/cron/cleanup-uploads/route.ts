import { NextRequest, NextResponse } from "next/server";
import { cleanupUnsavedUploads } from "@/lib/privacy/account";

export async function POST(request: NextRequest) {
  try {
    // Optional secret verification for cron jobs
    const authHeader = request.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET;
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized cron trigger" }, { status: 401 });
    }

    const res = await cleanupUnsavedUploads();
    return NextResponse.json({
      success: true,
      cleanedFiles: res.cleanedFiles,
      timestamp: new Date().toISOString(),
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to run cleanup job" },
      { status: 500 }
    );
  }
}
