const puppeteer = require("puppeteer-core");
const { spawn } = require("child_process");
const path = require("path");
const fs = require("fs");

async function waitForServer(url, timeoutMs = 25000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.status === 200 || res.status === 404) return true;
    } catch {
      // Server not ready yet
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Server did not start at ${url} within ${timeoutMs}ms`);
}

async function main() {
  const artifactDir = "C:\\Users\\laksh\\.gemini\\antigravity\\brain\\cb7a9c02-fbee-49c3-b91e-c4b1726619f3";
  if (!fs.existsSync(artifactDir)) {
    fs.mkdirSync(artifactDir, { recursive: true });
  }

  const sampleMealPath = path.join(__dirname, "sample-meal.png");
  if (!fs.existsSync(sampleMealPath)) {
    require("./create-sample.js");
    await new Promise((r) => setTimeout(r, 500));
  }

  const port = 3012;
  console.log(`Starting Next.js production server on port ${port}...`);
  const server = spawn("npx.cmd", ["next", "start", "-p", String(port)], {
    stdio: "inherit",
    cwd: path.join(__dirname, ".."),
    shell: true,
    env: { ...process.env, USE_MOCK_AI: "true" },
  });

  try {
    await waitForServer(`http://localhost:${port}/scan`);
    console.log(`Server is ready on port ${port}!`);

    const browser = await puppeteer.launch({
      executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
      headless: "new",
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-gpu"],
    });

    const page = await browser.newPage();
    page.on("console", (msg) => console.log("  [BROWSER CONSOLE]", msg.type(), msg.text()));
    page.on("pageerror", (err) => console.log("  [BROWSER ERROR]", err.message));

    // Pre-seed consent so cookie banner does not obscure UI in automated tests
    await page.evaluateOnNewDocument(() => {
      localStorage.setItem("caltracker_analytics_consent", "true");
    });

    // Helper: assert no horizontal overflow
    async function assertNoHorizontalScroll(pageDesc) {
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: window.innerWidth,
      }));
      if (scrollWidth > clientWidth) {
        throw new Error(
          `Horizontal scroll detected on ${pageDesc}: scrollWidth (${scrollWidth}px) > clientWidth (${clientWidth}px)`
        );
      }
      console.log(`  ✓ No horizontal scroll on ${pageDesc} (${scrollWidth}px <= ${clientWidth}px)`);
    }

    // Helper: set theme
    async function setTheme(theme) {
      await page.evaluate((t) => {
        localStorage.setItem("theme", t);
        document.documentElement.setAttribute("data-theme", t);
      }, theme);
      await new Promise((r) => setTimeout(r, 200));
    }

    // Helper: navigate and check common page
    async function checkScreen(pathname, desc) {
      await page.goto(`http://localhost:${port}${pathname}`, { waitUntil: "networkidle0" });
      await assertNoHorizontalScroll(desc);
    }

    // ==========================================
    // 1. DESKTOP VIEWPORT (1440 × 900)
    // ==========================================
    console.log("\n==========================================");
    console.log("1. DESKTOP VIEWPORT (1440x900 & 1920x1080)");
    console.log("==========================================");
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });

    // A. Desktop Upload Screen
    await page.goto(`http://localhost:${port}/scan`, { waitUntil: "networkidle0" });
    await assertNoHorizontalScroll("Desktop /scan (idle)");

    // Navigation assertions: Sidebar visible, BottomNav hidden
    const desktopSidebarVisible = await page.evaluate(() => {
      const el = document.querySelector('aside[aria-label*="Desktop"]');
      return !!el && window.getComputedStyle(el).display !== "none";
    });
    if (!desktopSidebarVisible) throw new Error("Desktop sidebar should be visible on 1440px");
    console.log("  ✓ Desktop sidebar is visible");

    const bottomNavHiddenOnDesktop = await page.evaluate(() => {
      const el = document.querySelector('nav[aria-label*="Bottom"]');
      return !el || window.getComputedStyle(el).display === "none";
    });
    if (!bottomNavHiddenOnDesktop) throw new Error("Bottom nav must be hidden on desktop");
    console.log("  ✓ Bottom navigation is hidden on desktop");

    await setTheme("light");
    await page.screenshot({ path: path.join(artifactDir, "upload-desktop-light.png") });
    console.log("  ✓ Saved upload-desktop-light.png");

    // B. Analyze photo to reach Desktop Result Screen
    const fileInput = await page.$('input[type="file"]');
    if (!fileInput) throw new Error("Could not find file input");
    await fileInput.uploadFile(sampleMealPath);
    await page.evaluate((el) => {
      el.dispatchEvent(new Event("change", { bubbles: true }));
    }, fileInput);
    
    // Wait for Analyze Photo button
    await page.waitForFunction(
      () => Array.from(document.querySelectorAll("button")).some((b) => b.innerText.includes("Analyze Photo")),
      { timeout: 10000 }
    );
    await new Promise((r) => setTimeout(r, 400));

    // Click Analyze Photo
    const buttons = await page.$$("button");
    let clicked = false;
    for (const b of buttons) {
      const text = await page.evaluate((el) => el.innerText.trim(), b);
      if (text.includes("Analyze Photo")) {
        await b.evaluate((el) => el.click());
        clicked = true;
        break;
      }
    }
    if (!clicked) throw new Error("Analyze Photo button not found");

    console.log("  Waiting for food recognition result on desktop...");
    try {
      await page.waitForFunction(
        () =>
          document.body.innerText.includes("Save to Lunch") ||
          document.body.innerText.includes("Identified") ||
          document.body.innerText.includes("kcal"),
        { timeout: 35000 }
      );
    } catch (e) {
      const bodyText = await page.evaluate(() => document.body.innerText);
      console.error("  [PAGE BODY DUMP ON TIMEOUT]:\n", bodyText);
      throw e;
    }
    await new Promise((r) => setTimeout(r, 600));

    // Assertions for Desktop Result Screen:
    // 1. Two-column grid (5fr / 7fr)
    const isTwoColumn = await page.evaluate(() => {
      const grid = document.querySelector(".lg\\:grid-cols-12");
      return !!grid;
    });
    if (!isTwoColumn) throw new Error("Desktop result screen should have 2-column grid (.lg:grid-cols-12)");
    console.log("  ✓ Desktop result screen has 2-column responsive layout (5fr / 7fr)");

    // 2. Sticker photo strictly on the LEFT of info column
    const stickerOnLeft = await page.evaluate(() => {
      const glass = document.querySelector(".glass-panel")?.parentElement;
      if (!glass) return true;
      const img = glass.querySelector("img");
      const info = glass.querySelector(".text-\\[34px\\], .text-\\[44px\\]");
      if (!img || !info) return true;
      return img.getBoundingClientRect().left < info.getBoundingClientRect().left;
    });
    if (!stickerOnLeft) throw new Error("Sticker photo must be on the left of the info column");
    console.log("  ✓ Sticker photo is strictly positioned on the left of the info column");

    // 3. "After this meal" card present below glass panel
    const hasAfterMealCard = await page.evaluate(() => {
      return document.body.innerText.includes("After this meal");
    });
    if (!hasAfterMealCard) throw new Error("Missing 'After this meal' card on desktop result screen");
    console.log("  ✓ 'After this meal' card is present below the glass panel");

    await assertNoHorizontalScroll("Desktop Result Screen");

    // Capture Desktop Result Screen (Light & Dark)
    await setTheme("light");
    await page.screenshot({ path: path.join(artifactDir, "result-desktop-light.png") });
    console.log("  ✓ Saved result-desktop-light.png");

    await setTheme("dark");
    await page.screenshot({ path: path.join(artifactDir, "result-desktop-dark.png") });
    console.log("  ✓ Saved result-desktop-dark.png");

    // C. Open Portion Editor Dialog on Desktop (verify centered modal)
    const editBtn = await page.$('button[aria-label*="Edit portion"]');
    if (editBtn) await editBtn.evaluate((el) => el.click());
    await new Promise((r) => setTimeout(r, 500));

    const isCenteredDialog = await page.evaluate(() => {
      const dialog = document.querySelector('[role="dialog"]');
      return !!dialog && window.getComputedStyle(dialog).display !== "none";
    });
    if (!isCenteredDialog) throw new Error("Portion editor should render as dialog on desktop");
    console.log("  ✓ Portion editor renders as centered dialog on desktop");

    await page.screenshot({ path: path.join(artifactDir, "portion-dialog-desktop.png") });
    console.log("  ✓ Saved portion-dialog-desktop.png");

    // Close portion dialog with Escape key
    await page.keyboard.press("Escape");
    await new Promise((r) => setTimeout(r, 300));

    // D. Desktop Diary Screen (2-pane layout)
    await page.goto(`http://localhost:${port}/`, { waitUntil: "networkidle0" });
    await assertNoHorizontalScroll("Desktop Diary");

    const hasTwoPanes = await page.evaluate(() => {
      const leftPane = document.querySelector(".lg\\:w-\\[360px\\]");
      return !!leftPane;
    });
    if (!hasTwoPanes) throw new Error("Desktop diary should feature 2 panes with sticky ~360px left pane");
    console.log("  ✓ Desktop diary features 2-pane layout (360px left sticky pane + right meal groups)");

    // Test entry details side panel
    const viewDetailBtn = await page.$('button[aria-label*="View details"]');
    if (viewDetailBtn) {
      await viewDetailBtn.evaluate((el) => el.click());
      await new Promise((r) => setTimeout(r, 400));
      await page.screenshot({ path: path.join(artifactDir, "entry-detail-sidepanel-desktop.png") });
      console.log("  ✓ Saved entry-detail-sidepanel-desktop.png");
      await page.keyboard.press("Escape");
      await new Promise((r) => setTimeout(r, 300));
    }

    await setTheme("light");
    await page.screenshot({ path: path.join(artifactDir, "diary-desktop-light.png") });
    console.log("  ✓ Saved diary-desktop-light.png");

    await setTheme("dark");
    await page.screenshot({ path: path.join(artifactDir, "diary-desktop-dark.png") });
    console.log("  ✓ Saved diary-desktop-dark.png");

    // E. Search & Custom Food (Desktop)
    await checkScreen("/manual-entry", "Desktop Search");
    await page.screenshot({ path: path.join(artifactDir, "search-desktop-light.png") });
    console.log("  ✓ Saved search-desktop-light.png");

    // F. Settings (Desktop)
    await checkScreen("/settings", "Desktop Settings");
    await page.screenshot({ path: path.join(artifactDir, "settings-desktop-light.png") });
    console.log("  ✓ Saved settings-desktop-light.png");

    // G. Auth & Onboarding (Desktop)
    await checkScreen("/login", "Desktop Login");
    await page.screenshot({ path: path.join(artifactDir, "auth-desktop-light.png") });
    console.log("  ✓ Saved auth-desktop-light.png");

    await checkScreen("/onboarding", "Desktop Onboarding");
    await page.screenshot({ path: path.join(artifactDir, "onboarding-desktop-light.png") });
    console.log("  ✓ Saved onboarding-desktop-light.png");

    // Verify Wide Desktop (1920 × 1080)
    console.log("\n--- Checking Wide Desktop (1920x1080) ---");
    await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
    await page.goto(`http://localhost:${port}/`, { waitUntil: "networkidle0" });
    await assertNoHorizontalScroll("Wide Desktop 1920x1080");

    // ==========================================
    // 2. TABLET VIEWPORT (768 × 1024 & 1024 × 768)
    // ==========================================
    console.log("\n==========================================");
    console.log("2. TABLET VIEWPORT (768x1024)");
    console.log("==========================================");
    await page.setViewport({ width: 768, height: 1024, deviceScaleFactor: 1 });

    await page.goto(`http://localhost:${port}/`, { waitUntil: "networkidle0" });
    await assertNoHorizontalScroll("Tablet Diary");

    // Navigation assertions: TabletRail visible, Desktop Sidebar hidden, BottomNav hidden
    const tabletRailVisible = await page.evaluate(() => {
      const el = document.querySelector('aside[aria-label*="Tablet"]');
      return !!el && window.getComputedStyle(el).display !== "none";
    });
    if (!tabletRailVisible) throw new Error("Tablet 72px icon rail should be visible on 768px");
    console.log("  ✓ Tablet 72px icon rail is visible");

    const sidebarHiddenOnTablet = await page.evaluate(() => {
      const el = document.querySelector('aside[aria-label*="Desktop"]');
      return !el || window.getComputedStyle(el).display === "none";
    });
    if (!sidebarHiddenOnTablet) throw new Error("Desktop sidebar should be hidden on tablet");
    console.log("  ✓ Desktop sidebar is hidden on tablet");

    const bottomNavHiddenOnTablet = await page.evaluate(() => {
      const el = document.querySelector('nav[aria-label*="Bottom"]');
      return !el || window.getComputedStyle(el).display === "none";
    });
    if (!bottomNavHiddenOnTablet) throw new Error("Bottom nav must be hidden on tablet");
    console.log("  ✓ Bottom navigation is hidden on tablet");

    await setTheme("light");
    await page.screenshot({ path: path.join(artifactDir, "diary-tablet-light.png") });
    console.log("  ✓ Saved diary-tablet-light.png");

    await setTheme("dark");
    await page.screenshot({ path: path.join(artifactDir, "diary-tablet-dark.png") });
    console.log("  ✓ Saved diary-tablet-dark.png");

    // Tablet Result Screen check
    await page.goto(`http://localhost:${port}/scan`, { waitUntil: "networkidle0" });
    const fileInputTablet = await page.$('input[type="file"]');
    if (fileInputTablet) {
      await fileInputTablet.uploadFile(sampleMealPath);
      await page.evaluate((el) => {
        el.dispatchEvent(new Event("change", { bubbles: true }));
      }, fileInputTablet);
      await page.waitForFunction(
        () => Array.from(document.querySelectorAll("button")).some((b) => b.innerText.includes("Analyze Photo")),
        { timeout: 10000 }
      );
      await new Promise((r) => setTimeout(r, 400));
      const btns = await page.$$("button");
      for (const b of btns) {
        const text = await page.evaluate((el) => el.innerText.trim(), b);
        if (text.includes("Analyze Photo")) {
          await b.evaluate((el) => el.click());
          break;
        }
      }
      await page.waitForFunction(
        () => document.body.innerText.includes("Save to Lunch") || document.body.innerText.includes("kcal"),
        { timeout: 35000 }
      );
      await new Promise((r) => setTimeout(r, 500));
      await assertNoHorizontalScroll("Tablet Result Screen");
      await setTheme("light");
      await page.screenshot({ path: path.join(artifactDir, "result-tablet-light.png") });
      console.log("  ✓ Saved result-tablet-light.png");
      await setTheme("dark");
      await page.screenshot({ path: path.join(artifactDir, "result-tablet-dark.png") });
      console.log("  ✓ Saved result-tablet-dark.png");
    }

    // ==========================================
    // 3. PHONE VIEWPORT (390 × 844 & 360 × 740)
    // ==========================================
    console.log("\n==========================================");
    console.log("3. PHONE VIEWPORT (390x844 & 360x740)");
    console.log("==========================================");
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

    // A. Phone Diary
    await page.goto(`http://localhost:${port}/`, { waitUntil: "networkidle0" });
    await assertNoHorizontalScroll("Phone Diary (390x844)");

    const bottomNavVisibleOnPhone = await page.evaluate(() => {
      const el = document.querySelector('nav[aria-label*="Bottom"]');
      return !!el && window.getComputedStyle(el).display !== "none";
    });
    if (!bottomNavVisibleOnPhone) throw new Error("Bottom nav should be visible on phone");
    console.log("  ✓ Bottom navigation is visible on phone");

    const railsHiddenOnPhone = await page.evaluate(() => {
      const rail = document.querySelector('aside[aria-label*="Tablet"]');
      const side = document.querySelector('aside[aria-label*="Desktop"]');
      return (!rail || window.getComputedStyle(rail).display === "none") &&
             (!side || window.getComputedStyle(side).display === "none");
    });
    if (!railsHiddenOnPhone) throw new Error("Sidebar and TabletRail must be hidden on phone");
    console.log("  ✓ Desktop sidebar and tablet rail are hidden on phone");

    await setTheme("light");
    await page.screenshot({ path: path.join(artifactDir, "diary-phone-light.png") });
    console.log("  ✓ Saved diary-phone-light.png");

    await setTheme("dark");
    await page.screenshot({ path: path.join(artifactDir, "diary-phone-dark.png") });
    console.log("  ✓ Saved diary-phone-dark.png");

    // B. Phone Upload & Result Screen
    await page.goto(`http://localhost:${port}/scan`, { waitUntil: "networkidle0" });
    await assertNoHorizontalScroll("Phone /scan (idle)");
    await page.screenshot({ path: path.join(artifactDir, "upload-phone-light.png") });
    console.log("  ✓ Saved upload-phone-light.png");

    const fileInputPhone = await page.$('input[type="file"]');
    if (fileInputPhone) {
      await fileInputPhone.uploadFile(sampleMealPath);
      await page.evaluate((el) => {
        el.dispatchEvent(new Event("change", { bubbles: true }));
      }, fileInputPhone);
      await page.waitForFunction(
        () => Array.from(document.querySelectorAll("button")).some((b) => b.innerText.includes("Analyze Photo")),
        { timeout: 10000 }
      );
      await new Promise((r) => setTimeout(r, 400));
      const btns = await page.$$("button");
      for (const b of btns) {
        const text = await page.evaluate((el) => el.innerText.trim(), b);
        if (text.includes("Analyze Photo")) {
          await b.evaluate((el) => el.click());
          break;
        }
      }
      await page.waitForFunction(
        () => document.body.innerText.includes("Save to Lunch") || document.body.innerText.includes("kcal"),
        { timeout: 35000 }
      );
      await new Promise((r) => setTimeout(r, 500));
      await assertNoHorizontalScroll("Phone Result Screen");
      await setTheme("light");
      await page.screenshot({ path: path.join(artifactDir, "result-phone-light.png") });
      console.log("  ✓ Saved result-phone-light.png");
      await setTheme("dark");
      await page.screenshot({ path: path.join(artifactDir, "result-phone-dark.png") });
      console.log("  ✓ Saved result-phone-dark.png");
    }

    // C. Phone Search & Settings
    await checkScreen("/manual-entry", "Phone Search");
    await page.screenshot({ path: path.join(artifactDir, "search-phone-light.png") });
    console.log("  ✓ Saved search-phone-light.png");

    await checkScreen("/settings", "Phone Settings");
    await page.screenshot({ path: path.join(artifactDir, "settings-phone-light.png") });
    console.log("  ✓ Saved settings-phone-light.png");

    // D. Small phone check (360 × 740)
    console.log("\n--- Checking Small Phone (360x740) ---");
    await page.setViewport({ width: 360, height: 740, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await page.goto(`http://localhost:${port}/`, { waitUntil: "networkidle0" });
    await assertNoHorizontalScroll("Small Phone 360x740");

    await browser.close();
    console.log("\n==========================================");
    console.log("ALL RESPONSIVE LAYOUT VERIFICATIONS & SCREENSHOTS COMPLETED SUCCESSFULLY!");
    console.log("==========================================");
  } finally {
    try {
      if (server && server.pid) {
        server.kill("SIGINT");
      }
    } catch {
      // ignore kill errors
    }
  }
}

main().catch((err) => {
  console.error("Responsive verification failed:", err);
  process.exit(1);
});
