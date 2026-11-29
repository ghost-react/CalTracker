import { test, expect } from "@playwright/test";

test.describe("Regression: UI & Responsive Boundaries (BUG-007)", () => {
  test("BUG-007: Screen should have 0px horizontal scroll on 360px viewport", async ({ page }) => {
    test.fail(true, "BUG-007: Serving chips and flex containers cause horizontal overflow at 360px");

    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/");

    const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    const innerWidth = await page.evaluate(() => window.innerWidth);

    expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
  });
});
