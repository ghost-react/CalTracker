import { test, expect } from "@playwright/test";

test.describe("Regression: Data Integrity & Boundary Math (BUG-001, BUG-006)", () => {
  test.describe.configure({ mode: "parallel" });

  test("BUG-001: should reject negative grams and negative calories on meal save", async ({ request }) => {
    // Mark as expected-fail until bug fix lands in application code
    test.fail(true, "BUG-001: API allows negative numbers in items payload without strict Zod refinement");

    const res = await request.post("/api/entries", {
      data: {
        mealType: "lunch",
        source: "manual",
        items: [
          {
            name: "Faulty Item",
            grams: -100,
            kcal: -250,
            protein: -20,
            carbs: -10,
            fat: -5,
          },
        ],
      },
    });

    // Should return 400 Bad Request
    expect(res.status()).toBe(400);
    const body = await res.json();
    expect(body.error).toContain("Validation failed");
  });

  test("BUG-006: should correctly map late-night entries across timezone boundaries without shifting day", async ({ request }) => {
    test.fail(true, "BUG-006: UTC date splitting shifts early morning local entries to previous day");

    // Entry logged at 00:30 AM local time in IST (which is 19:00 UTC previous day)
    const localDay = "2026-11-28";
    const istMidnightUtc = "2026-11-27T19:00:00.000Z";

    await request.post("/api/entries", {
      data: {
        mealType: "snack",
        loggedAt: istMidnightUtc,
        source: "manual",
        items: [
          {
            name: "Midnight Snack",
            grams: 50,
            kcal: 100,
            protein: 2,
            carbs: 15,
            fat: 3,
          },
        ],
      },
    });

    const getRes = await request.get(`/api/entries?date=${localDay}`);
    expect(getRes.status()).toBe(200);
    const data = await getRes.json();

    // The midnight snack should appear on the 2026-11-28 local diary
    const found = data.entries?.some((e: any) => e.items.some((i: any) => i.name === "Midnight Snack"));
    expect(found).toBe(true);
  });
});
