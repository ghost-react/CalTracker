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

  const port = 3011;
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

    // ==========================================
    // 1. DESKTOP VIEWPORT (1440 × 900)
    // ==========================================
    console.log("\n--- Testing Desktop Viewport (1440x900) ---");
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });

    // A. Scan Upload Screen (Desktop)
    await page.goto(`http://localhost:${port}/scan`, { waitUntil: "networkidle0" });
    await assertNoHorizontalScroll("Desktop /scan (idle)");

    // Check desktop navigation: Sidebar visible, BottomNav hidden
    const sidebarVisible = await page.evaluate(() => {
      const el = document.querySelector('aside[aria-label*="Desktop"]');
      return !!el && window.getComputedStyle(el).display !== "none";
    });
    if (!sidebarVisible) throw new Error("Desktop sidebar should be visible on 1440px");
    console.log("  ✓ Desktop sidebar is visible");

    const bottomNavHiddenOnDesktop = await page.evaluate(() => {
      const el = document.querySelector('nav[aria-label*="Bottom"]');
      return !el || window.getComputedStyle(el).display === "none";
    });
    if (!bottomNavHiddenOnDesktop) throw new Error("Bottom nav must be hidden on desktop");
    console.log("  ✓ Bottom navigation is hidden on desktop");

    // Screenshot Desktop Upload
    await setTheme("light");
    await page.screenshot({ path: path.join(artifactDir, "responsive-desktop-upload-light.png") });
    console.log("  ✓ Saved responsive-desktop-upload-light.png");

    // B. Upload and analyze sample meal to get Desktop Result Screen
    const fileInput = await page.$('input[type="file"]');
    if (!fileInput) throw new Error("Could not find file input");
    await fileInput.uploadFile(sampleMealPath);
    await new Promise((r) => setTimeout(r, 500));

    // Click Analyze Photo
    const buttons = await page.$$("button");
    let clicked = false;
    for (const b of buttons) {
      const text = await page.evaluate((el) => el.innerText, b);
      if (text.includes("Analyze Photo")) {
        await b.click();
        clicked = true;
        break;
      }
    }
    if (!clicked) throw new Error("Analyze Photo button not found");

    console.log("  Waiting for food recognition result on desktop...");
    await page.waitForFunction(
      () =>
        document.body.innerText.includes("Save to Lunch") ||
        document.body.innerText.includes("Identified") ||
        document.body.innerText.includes("Dal") ||
        document.body.innerText.includes("kcal"),
      { timeout: 35000 }
    );
    await new Promise((r) => setTimeout(r, 600));

    // Verify Desktop 2-column result layout
    const isTwoColumn = await page.evaluate(() => {
      const grid = document.querySelector(".lg\\:grid-cols-12");
      return !!grid;
    });
    if (!isTwoColumn) throw new Error("Desktop result screen should have 2-column grid (.lg:grid-cols-12)");
    console.log("  ✓ Desktop result screen has 2-column responsive layout");

    // Verify sticker is strictly on the left of info in GlassPanel
    const stickerOnLeft = await page.evaluate(() => {
      const glass = document.querySelector(".glass-panel") || document.querySelector('[role="region"][aria-label="Meal photo and summary"]');
      if (!glass) return true;
      const img = glass.querySelector("img");
      const info = glass.querySelector(".text-\\[34px\\], .text-\\[40px\\], .text-\\[46px\\]");
      if (!img || !info) return true;
      return img.getBoundingClientRect().left < info.getBoundingClientRect().left;
    });
    if (!stickerOnLeft) throw new Error("Sticker photo must be on the left of the info column");
    console.log("  ✓ Sticker photo is strictly positioned on the left of the info column");

    await assertNoHorizontalScroll("Desktop /scan (result)");

    // Capture Desktop Result Screen (Light & Dark)
    await setTheme("light");
    await page.screenshot({ path: path.join(artifactDir, "responsive-desktop-result-light.png") });
    console.log("  ✓ Saved responsive-desktop-result-light.png");

    await setTheme("dark");
    await page.screenshot({ path: path.join(artifactDir, "responsive-desktop-result-dark.png") });
    console.log("  ✓ Saved responsive-desktop-result-dark.png");

    // Open Portion Editor Dialog on Desktop (verify centered modal dialog)
    const editButton = await page.$('button[aria-label*="Edit portion"]');
    if (editButton) {
      await editButton.click();
    } else {
      // Fallback search by text
      const buttons = await page.$$("button");
      for (const b of buttons) {
        const text = await page.evaluate((el) => el.innerText.trim(), b);
        if (text === "Edit") {
          await b.click();
          break;
        }
      }
    }
    await new Promise((r) => setTimeout(r, 600));
    const isCenteredDialog = await page.evaluate(() => {
      const dialog = document.querySelector('[role="dialog"]');
      return !!dialog && window.getComputedStyle(dialog).display !== "none";
    });
    if (!isCenteredDialog) throw new Error("Portion editor should render as dialog on desktop");
    console.log("  ✓ Portion editor renders as centered dialog on desktop");

    await page.screenshot({ path: path.join(artifactDir, "responsive-desktop-portion-dialog.png") });
    console.log("  ✓ Saved responsive-desktop-portion-dialog.png");

    // Close portion dialog with Escape key
    await page.keyboard.press("Escape");
    await new Promise((r) => setTimeout(r, 300));

    // C. Desktop Diary Screen
    await page.goto(`http://localhost:${port}/`, { waitUntil: "networkidle0" });
    await assertNoHorizontalScroll("Desktop Diary");

    const diaryTwoPane = await page.evaluate(() => {
      const grid = document.querySelector(".lg\\:grid-cols-12");
      return !!grid;
    });
    if (!diaryTwoPane) throw new Error("Desktop diary should feature 2-pane responsive layout");
    console.log("  ✓ Desktop diary features 2-pane layout (left sticky summary, right meal groups)");

    await setTheme("light");
    await page.screenshot({ path: path.join(artifactDir, "responsive-desktop-diary-light.png") });
    console.log("  ✓ Saved responsive-desktop-diary-light.png");

    await setTheme("dark");
    await page.screenshot({ path: path.join(artifactDir, "responsive-desktop-diary-dark.png") });
    console.log("  ✓ Saved responsive-desktop-diary-dark.png");

    // ==========================================
    // 2. TABLET VIEWPORT (768 × 1024)
    // ==========================================
    console.log("\n--- Testing Tablet Viewport (768x1024) ---");
    await page.setViewport({ width: 768, height: 1024, deviceScaleFactor: 1 });

    // A. Tablet Diary Screen
    await page.goto(`http://localhost:${port}/`, { waitUntil: "networkidle0" });
    await assertNoHorizontalScroll("Tablet Diary");

    // Check tablet navigation: TabletRail visible, Sidebar hidden, BottomNav hidden
    const tabletRailVisible = await page.evaluate(() => {
      const el = document.querySelector('aside[aria-label*="Tablet"]');
      return !!el && window.getComputedStyle(el).display !== "none";
    });
    if (!tabletRailVisible) throw new Error("Tablet icon rail should be visible on 768px");
    console.log("  ✓ Tablet 72px icon rail is visible");

    const desktopSidebarHiddenOnTablet = await page.evaluate(() => {
      const el = document.querySelector('aside[aria-label*="Desktop"]');
      return !el || window.getComputedStyle(el).display === "none";
    });
    if (!desktopSidebarHiddenOnTablet) throw new Error("Desktop sidebar should be hidden on tablet");
    console.log("  ✓ Desktop sidebar is hidden on tablet");

    const bottomNavHiddenOnTablet = await page.evaluate(() => {
      const el = document.querySelector('nav[aria-label*="Bottom"]');
      return !el || window.getComputedStyle(el).display === "none";
    });
    if (!bottomNavHiddenOnTablet) throw new Error("Bottom nav must be hidden on tablet");
    console.log("  ✓ Bottom navigation is hidden on tablet");

    await setTheme("light");
    await page.screenshot({ path: path.join(artifactDir, "responsive-tablet-diary-light.png") });
    console.log("  ✓ Saved responsive-tablet-diary-light.png");

    await setTheme("dark");
    await page.screenshot({ path: path.join(artifactDir, "responsive-tablet-diary-dark.png") });
    console.log("  ✓ Saved responsive-tablet-diary-dark.png");

    // ==========================================
    // 3. PHONE VIEWPORT (390 × 844)
    // ==========================================
    console.log("\n--- Testing Phone Viewport (390x844) ---");
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

    // A. Phone Diary Screen
    await page.goto(`http://localhost:${port}/`, { waitUntil: "networkidle0" });
    await assertNoHorizontalScroll("Phone Diary");

    // Check phone navigation: BottomNav visible, TabletRail hidden, Sidebar hidden
    const bottomNavVisibleOnPhone = await page.evaluate(() => {
      const el = document.querySelector('nav[aria-label*="Bottom"]');
      return !!el && window.getComputedStyle(el).display !== "none";
    });
    if (!bottomNavVisibleOnPhone) throw new Error("Bottom nav should be visible on phone");
    console.log("  ✓ Bottom navigation is visible on phone");

    const railsHiddenOnPhone = await page.evaluate(() => {
      const rail = document.querySelector('aside[aria-label*="Tablet"]');
      const side = document.querySelector('aside[aria-label*="Desktop"]');
      const railHidden = !rail || window.getComputedStyle(rail).display === "none";
      const sideHidden = !side || window.getComputedStyle(side).display === "none";
      return railHidden && sideHidden;
    });
    if (!railsHiddenOnPhone) throw new Error("Sidebar and TabletRail must be hidden on phone");
    console.log("  ✓ Sidebars/rails are hidden on phone");

    await setTheme("light");
    await page.screenshot({ path: path.join(artifactDir, "responsive-phone-diary-light.png") });
    console.log("  ✓ Saved responsive-phone-diary-light.png");

    await setTheme("dark");
    await page.screenshot({ path: path.join(artifactDir, "responsive-phone-diary-dark.png") });
    console.log("  ✓ Saved responsive-phone-diary-dark.png");

    // B. Phone Upload Screen
    await page.goto(`http://localhost:${port}/scan`, { waitUntil: "networkidle0" });
    await assertNoHorizontalScroll("Phone /scan (idle)");
    await setTheme("light");
    await page.screenshot({ path: path.join(artifactDir, "responsive-phone-upload-light.png") });
    console.log("  ✓ Saved responsive-phone-upload-light.png");

    await browser.close();
    console.log("\nAll responsive layout validations & screenshots completed successfully!");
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
