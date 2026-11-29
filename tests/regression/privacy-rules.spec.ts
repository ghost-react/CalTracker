import { test, expect } from "@playwright/test";

test.describe("Regression: Privacy & Health Rules (BUG-008)", () => {
  test("BUG-008: Should disallow manual calorie deficit targets when user is under 18", async ({ request }) => {
    test.fail(true, "BUG-008: Profile goals endpoint accepts custom calorie targets even when isUnder18 is true");

    const res = await request.put("/api/profile", {
      data: {
        isUnder18: true,
        kcal: 1100, // Deficit target
        protein: 70,
        carbs: 120,
        fat: 40,
      },
    });

    const body = await res.json();
    // Nutritional safety rule: targetKcal must remain 0 for under 18 users
    expect(body.goals.kcal).toBe(0);
  });
});
