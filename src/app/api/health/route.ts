import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const startTime = performance.now();
  const checks: { database: string; storage: string } = {
    database: "unknown",
    storage: "unknown",
  };

  try {
    const supabase = await createClient();

    // 1. Verify Database Connectivity (reads 1 row without calling AI)
    const { error: dbError } = await supabase.from("foods").select("id").limit(1);
    checks.database = dbError ? `degraded: ${dbError.message}` : "connected";

    // 2. Verify Storage Connectivity
    const { error: storageError } = await supabase.storage.from("meal-photos").list("", { limit: 1 });
    checks.storage = storageError ? `degraded: ${storageError.message}` : "connected";

    const isHealthy = checks.database === "connected" && checks.storage === "connected";
    const durationMs = Math.round(performance.now() - startTime);

    return NextResponse.json(
      {
        status: isHealthy ? "healthy" : "degraded",
        uptimeSeconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
        responseTimeMs: durationMs,
        checks,
      },
      { status: isHealthy ? 200 : 503 }
    );
  } catch (err: unknown) {
    return NextResponse.json(
      {
        status: "unhealthy",
        error: err instanceof Error ? err.message : "Health check inspection failed",
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}
