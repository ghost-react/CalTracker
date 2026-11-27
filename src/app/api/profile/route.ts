import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/require-auth";
import { getCurrentUserGoals, updateCurrentUserGoals } from "@/lib/entries/store";
import { MINIMUM_AGE } from "@/lib/nutrition/goals";

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request);
  if ("response" in auth) {
    return auth.response;
  }

  const goals = getCurrentUserGoals();
  return NextResponse.json({ goals });
}

export async function PUT(request: NextRequest) {
  const auth = await requireAuth(request);
  if ("response" in auth) {
    return auth.response;
  }

  try {
    const body = await request.json();

    // BUG-008 Nutritional Safety Rule:
    // If user is under 18 or age is missing/invalid, reject calorie deficit/goal fields and enforce 0 calorie target.
    const isUnder18 = body.isUnder18 === true || (typeof body.age === "number" && body.age < MINIMUM_AGE);
    const ageMissing = body.age === undefined && body.isUnder18 === undefined;

    let sanitizedGoals = { ...body };
    if (isUnder18 || ageMissing) {
      sanitizedGoals = {
        ...sanitizedGoals,
        kcal: 0,
        targetKcal: 0,
        isUnder18: true,
      };
    }

    const updated = updateCurrentUserGoals(sanitizedGoals);
    return NextResponse.json({ success: true, goals: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}
