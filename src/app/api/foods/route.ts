import { NextRequest, NextResponse } from "next/server";
import { CustomFoodFormSchema } from "@/lib/entries/types";
import { addCustomFood, getCustomFoods } from "@/lib/entries/store";
import { checkAtwaterSanity } from "@/lib/nutrition/atwater";

export async function GET() {
  const foods = getCustomFoods();
  return NextResponse.json({ count: foods.length, foods });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = CustomFoodFormSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;

    // Check Atwater sanity on the serving numbers
    const atwater = checkAtwaterSanity(
      input.caloriesPerServing,
      input.proteinPerServing,
      input.carbsPerServing,
      input.fatPerServing
    );

    const newFood = addCustomFood(input);

    return NextResponse.json(
      {
        success: true,
        food: newFood,
        atwaterWarning: atwater.isValid
          ? null
          : `Calculated calories from macros (${atwater.expectedKcal} kcal) differs from stated calories (${atwater.statedKcal} kcal) by ${atwater.percentageDifference}%. Food was saved.`,
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create custom food" },
      { status: 500 }
    );
  }
}
