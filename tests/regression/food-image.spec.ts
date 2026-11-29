import { test, expect } from "@playwright/test";

test.describe("Regression: Image Generation Polling & Backoff (BUG-009)", () => {
  test("BUG-009: Background food image tile should pause polling when tab is hidden", async ({ page }) => {
    test.fail(true, "BUG-009: FoodImageTile polling continues unabated in background tabs");

    let pollCount = 0;
    await page.route("**/api/food-image**", async (route) => {
      pollCount++;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ status: "pending", placeholder: true }),
      });
    });

    await page.goto("/manual-entry");
    // Simulate hidden tab state
    await page.evaluate(() => {
      Object.defineProperty(document, "visibilityState", { value: "hidden", writable: true });
      document.dispatchEvent(new Event("visibilitychange"));
    });

    await page.waitForTimeout(4000);
    // Polling should have paused or ceased firing while document is hidden
    expect(pollCount).toBeLessThan(2);
  });
});
