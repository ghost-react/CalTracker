import { test, expect } from "@playwright/test";

test.describe("Regression: Auth & Input Abuse (BUG-003, BUG-005)", () => {
  test("BUG-003: Sign up form should reject invalid email format before submission", async ({ page }) => {
    test.fail(true, "BUG-003: Sign up form submits without email regex verification");

    await page.goto("/signup");
    await page.fill('input[type="email"]', "invalid-email-format");
    await page.fill('input[type="password"]', "123");
    await page.fill('input[placeholder*="BETA"]', "BETA-LAUNCH-2026");

    const termsCheckbox = page.getByLabel(/I agree to the Terms/i);
    if (await termsCheckbox.isVisible()) await termsCheckbox.check();

    const noticeCheckbox = page.getByLabel(/nutrition estimates notice/i);
    if (await noticeCheckbox.isVisible()) await noticeCheckbox.check();

    await page.getByRole("button", { name: /Create Beta Account/i }).click();

    // Should not display success message with malformed email
    const successMsg = page.getByText(/Account created successfully/i);
    await expect(successMsg).not.toBeVisible();
  });

  test("BUG-005: Protected account endpoints should return 401 when called without credentials", async ({ request }) => {
    test.fail(true, "BUG-005: Unauthenticated access falls back to guest mode instead of 401");

    const exportRes = await request.get("/api/account/export");
    expect(exportRes.status()).toBe(401);

    const deleteRes = await request.post("/api/account/delete", {
      data: { confirm: true },
    });
    expect(deleteRes.status()).toBe(401);
  });
});
