import { NextRequest, NextResponse } from "next/server";
import { getCurrentUserGoals, updateCurrentUserGoals } from "@/lib/entries/store";

export async function GET() {
  const goals = getCurrentUserGoals();
  return NextResponse.json({ goals });
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const updated = updateCurrentUserGoals(body);
    return NextResponse.json({ success: true, goals: updated });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update profile goals" },
      { status: 500 }
    );
  }
}
