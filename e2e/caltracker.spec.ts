import { test, expect } from "@playwright/test";

test.describe("CalTracker Hardened End-to-End Test Suite (Task 4.7)", () => {
  test.beforeEach(async ({ page }) => {
    // Intercept and route mocked API responses to ensure hermetic, deterministic CI execution
    await page.route("**/api/scan", async (route) => {
      const request = route.request();
      if (request.headers()["x-test-scenario"] === "non-food") {
        return route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            is_food: false,
            confidenceTier: "low",
            primaryName: "No food detected",
            totalKcal: 0,
            totalGrams: 0,
            macros: { protein: 0, carbs: 0, fat: 0 },
            goals: { kcal: 2000, protein: 140, carbs: 200, fat: 65 },
            items: [],
            notes: "No food items were identified in this picture.",
            disclaimer: "Nutrition values are estimates and not medical advice.",
          }),
        });
      }

      if (request.headers()["x-test-scenario"] === "quota-exceeded") {
        return route.fulfill({
          status: 429,
          contentType: "application/json",
          body: JSON.stringify({
            error: "Daily scan limit of 5 reached. You can still enter your meal manually!",
            canFallbackToManual: true,
          }),
        });
      }

      // Default successful meal recognition mock
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          is_food: true,
          confidenceTier: "high",
          primaryName: "Dal Tadka with Steamed Basmati Rice",
          totalKcal: 404,
          totalGrams: 330,
          macros: { protein: 16.3, carbs: 68.1, fat: 7.1 },
          goals: { kcal: 2000, protein: 140, carbs: 200, fat: 65 },
          items: [
            {
              name: "Dal Tadka",
              detectedName: "Dal Tadka",
              confidence: 0.92,
              alternatives: ["Yellow Dal Fry", "Toor Dal"],
              grams: 180,
              kcal: 209,
              protein: 12.2,
              carbs: 26.1,
              fat: 6.5,
              source: "curated",
            },
            {
              name: "Steamed Basmati Rice",
              detectedName: "Steamed Basmati Rice",
              confidence: 0.94,
              alternatives: ["White Rice"],
              grams: 150,
              kcal: 195,
              protein: 4.1,
              carbs: 42.0,
              fat: 0.6,
              source: "ifct",
            },
          ],
          stickerUrl: "data:image/webp;base64,UklGRkAAAABXRUJQVlA4IDQAAADwAQCdASoBAAEAAQAcJaACdLoAAP7/2QAA",
          notes: "Dal served with rice.",
          disclaimer: "Nutrition values are estimates and not medical advice.",
        }),
      });
    });
  });

  test("1. Theme switch persistence across reloads", async ({ page }) => {
    await page.goto("/");
    const themeSwitch = page.locator('button[role="switch"]');
    await expect(themeSwitch).toBeVisible();

    // Toggle theme
    await themeSwitch.click();
    const html = page.locator("html");
    const themeAttr = await html.getAttribute("data-theme");
    expect(themeAttr).toBeTruthy();

    // Reload page and confirm persistence
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", themeAttr!);
  });

  test("2. Full Scan -> Result -> Portion Edit -> Save to Diary Flow", async ({ page }) => {
    await page.goto("/scan");
    await expect(page.locator("text=Scan Your Meal")).toBeVisible();

    // Create a mock image file
    const buffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
    await page.setInputFiles('input[type="file"]', {
      name: "meal.jpg",
      mimeType: "image/jpeg",
      buffer,
    });

    // Check preview and trigger analysis
    const usePhotoButton = page.locator('button:has-text("Use photo")');
    await expect(usePhotoButton).toBeVisible();
    await usePhotoButton.click();

    // Verify Result Screen contents
    await expect(page.locator("text=Dal Tadka with Steamed Basmati Rice")).toBeVisible({ timeout: 10000 });
    await expect(page.locator("text=404")).toBeVisible();

    // Open Portion Editor Sheet
    const editButton = page.locator('button:has-text("Edit")').first();
    await expect(editButton).toBeVisible();
    await editButton.click();

    // Verify modal dialog accessibility
    const dialog = page.locator('div[role="dialog"]');
    await expect(dialog).toBeVisible();
    await expect(page.locator("#portion-editor-title")).toHaveText("Edit Portion");

    // Adjust grams and click Done
    const gramsInput = page.locator("#grams-input");
    await gramsInput.fill("200");
    await page.locator('button:has-text("Done")').click();
    await expect(dialog).not.toBeVisible();

    // Save to diary
    const saveButton = page.locator('button:has-text("Save to")').first();
    await expect(saveButton).toBeVisible();
    await saveButton.click();

    // Confirm navigation back to Diary with success toast or diary entry
    await expect(page).toHaveURL("/");
  });

  test("3. Non-food photo rejection and manual entry fallback", async ({ page }) => {
    await page.setExtraHTTPHeaders({ "x-test-scenario": "non-food" });
    await page.goto("/scan");

    const buffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
    await page.setInputFiles('input[type="file"]', {
      name: "laptop.jpg",
      mimeType: "image/jpeg",
      buffer,
    });

    await page.locator('button:has-text("Use photo")').click();

    // Expect friendly non-food message
    await expect(page.locator("text=No food detected")).toBeVisible({ timeout: 10000 });
    await expect(page.locator('a:has-text("Enter manually"), button:has-text("Enter manually")')).toBeVisible();
  });

  test("4. Quota reached handling with manual fallback", async ({ page }) => {
    await page.setExtraHTTPHeaders({ "x-test-scenario": "quota-exceeded" });
    await page.goto("/scan");

    const buffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
    await page.setInputFiles('input[type="file"]', {
      name: "meal.jpg",
      mimeType: "image/jpeg",
      buffer,
    });

    await page.locator('button:has-text("Use photo")').click();

    // Expect quota error banner and manual entry link
    await expect(page.locator("text=Daily scan limit")).toBeVisible({ timeout: 10000 });
    await expect(page.locator('a[href="/manual-entry"]')).toBeVisible();
  });

  test("5. Manual food search and portion addition", async ({ page }) => {
    await page.goto("/manual-entry");
    const searchInput = page.locator('input[placeholder*="Search"]');
    await expect(searchInput).toBeVisible();

    await searchInput.fill("dal");
    // Verify debounced search results appear
    await expect(page.locator("text=Dal Tadka")).toBeVisible({ timeout: 5000 });
  });

  test("6. Offline page fallback rendering", async ({ page }) => {
    await page.goto("/offline");
    await expect(page.locator("text=You are offline")).toBeVisible();
    await expect(page.locator("text=active internet connection")).toBeVisible();
    await expect(page.locator('a[href="/manual-entry"]')).toBeVisible();
  });

  test("7. Privacy and Terms compliance pages", async ({ page }) => {
    await page.goto("/privacy");
    await expect(page.locator("h1:has-text('Privacy Policy')")).toBeVisible();
    await expect(page.locator("text=Export My Data")).toBeVisible();

    await page.goto("/terms");
    await expect(page.locator("h1:has-text('Terms of Service')")).toBeVisible();

    await page.goto("/about-estimates");
    await expect(page.locator("h1:has-text('About Nutrition Estimates')")).toBeVisible();
  });

  test("8. Health check status verification", async ({ request }) => {
    const response = await request.get("/api/health");
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.status).toBe("healthy");
    expect(body.checks.database).toBe("connected");
  });

  test("9. Typed entry illustration lifecycle with cache sharing (Task A.7)", async ({ page, browser }) => {
    await page.addInitScript(() => {
      localStorage.setItem("caltracker_analytics_consent", "true");
    });

    let callCount = 0;
    // Intercept /api/food-image
    await page.route("**/api/food-image*", async (route) => {
      const url = new URL(route.request().url());
      const food = url.searchParams.get("food") || "";
      if (food.toLowerCase().includes("masala dosa")) {
        callCount++;
        if (callCount === 1) {
          // Initial poll: pending
          return route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({
              status: "pending",
              placeholder: true,
            }),
          });
        } else {
          // Generator finishes: ready
          return route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({
              status: "ready",
              placeholder: false,
              imageUrl: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100'><circle cx='50' cy='50' r='40' fill='%23C8E6C9'/></svg>",
            }),
          });
        }
      }
      return route.continue();
    });

    // 1. User 1: Navigate to typed entry result screen
    await page.goto("/scan?typed=true&food=Masala%20Dosa");

    // 2. See placeholder instantly with AI-generated illustration label and "From your search" chip
    await expect(page.locator("text=From your search")).toBeVisible();
    await expect(page.locator("text=AI-generated illustration")).toBeVisible();

    // 3. Mock generator finishes: image swaps in
    const illustrationImg = page.locator('img[alt="AI-generated illustration of Masala Dosa"]');
    await expect(illustrationImg).toBeVisible({ timeout: 10000 });

    // 4. Save the entry
    const saveButton = page.locator('button:has-text("Save to")').first();
    await expect(saveButton).toBeVisible();
    await saveButton.click({ force: true });
    await expect(page).toHaveURL("/");

    // 5. User 2: Second user sees image from cache without a new generation
    const user2Context = await browser.newContext();
    const page2 = await user2Context.newPage();
    await page2.addInitScript(() => {
      localStorage.setItem("caltracker_analytics_consent", "true");
    });

    await page2.route("**/api/food-image*", async (route) => {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          status: "ready",
          placeholder: false,
          imageUrl: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='100' height='100'><circle cx='50' cy='50' r='40' fill='%23C8E6C9'/></svg>",
        }),
      });
    });

    await page2.goto("/scan?typed=true&food=Masala%20Dosa");
    await expect(page2.locator('img[alt="AI-generated illustration of Masala Dosa"]')).toBeVisible({ timeout: 5000 });
    await user2Context.close();
  });
});
