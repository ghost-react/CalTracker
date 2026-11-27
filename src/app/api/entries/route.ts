import { NextRequest, NextResponse } from "next/server";
import { SaveMealEntrySchema } from "@/lib/entries/types";
import { saveMealEntry, getMealEntriesByDate } from "@/lib/entries/store";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const dateStr = searchParams.get("date") || new Date().toISOString().split("T")[0];
    const tz = searchParams.get("tz") || undefined;

    const data = getMealEntriesByDate(dateStr, "user-default", tz);
    return NextResponse.json({ date: dateStr, ...data });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to retrieve entries" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = SaveMealEntrySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const saved = saveMealEntry(parsed.data);
    return NextResponse.json({ success: true, entry: saved }, { status: 201 });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save meal entry" },
      { status: 500 }
    );
  }
}
