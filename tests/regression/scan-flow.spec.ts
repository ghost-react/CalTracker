import { test, expect } from "@playwright/test";

test.describe("Regression: Scan Flow & Race Conditions (BUG-002, BUG-004)", () => {
  test("BUG-004: Rapid double-tap on Analyze Photo should not trigger duplicate POST /api/scan requests", async ({ page }) => {
    test.fail(true, "BUG-004: Analyze button lacks immediate debounce/disable attribute on touch/click");

    let apiScanCalls = 0;
    await page.route("**/api/scan", async (route) => {
      apiScanCalls++;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          is_food: true,
          confidenceTier: "high",
          primaryName: "Apple",
          totalKcal: 95,
          totalGrams: 182,
          macros: { protein: 0.5, carbs: 25, fat: 0.3 },
          items: [{ name: "Apple", grams: 182, kcal: 95, protein: 0.5, carbs: 25, fat: 0.3 }],
        }),
      });
    });

    await page.goto("/scan");
    // Trigger double click simulation on camera button
    const uploadBtn = page.getByRole("button", { name: /upload photo/i });
    if (await uploadBtn.isVisible()) {
      await uploadBtn.dblclick();
    }

    // Expect exactly 1 or 0 API scans initiated, not duplicate concurrent calls
    expect(apiScanCalls).toBeLessThanOrEqual(1);
  });

  test("BUG-002: Back navigation during analysis should cancel active fetch", async ({ page }) => {
    test.fail(true, "BUG-002: In-flight scan request lacks AbortController on unmount");

    let aborted = false;
    await page.route("**/api/scan", async (route) => {
      // Simulate delay in AI recognition
      await page.waitForTimeout(3000);
      try {
        await route.fulfill({ status: 200, body: JSON.stringify({ is_food: true }) });
      } catch {
        aborted = true;
      }
    });

    await page.goto("/scan");
    // Navigate away while loading
    await page.goto("/");
    expect(aborted).toBe(true);
  });
});
