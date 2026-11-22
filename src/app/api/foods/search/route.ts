import { NextRequest, NextResponse } from "next/server";
import { SearchQuerySchema } from "@/lib/nutrition/types";
import { searchFoods } from "@/lib/nutrition/search";
import { getSearchDataset } from "@/lib/entries/store";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q") ?? "";
    const limit = searchParams.get("limit") ?? "15";

    const parsed = SearchQuerySchema.safeParse({ q, limit });

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid search parameters",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    // Include system foods plus user custom foods
    const dataset = getSearchDataset();
    const results = searchFoods(parsed.data.q, parsed.data.limit, dataset);

    return NextResponse.json({
      query: parsed.data.q,
      count: results.length,
      foods: results,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal search error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
