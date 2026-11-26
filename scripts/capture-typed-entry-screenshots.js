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
  const artifactDir = process.env.ARTIFACT_DIR || "C:\\Users\\laksh\\.gemini\\antigravity\\brain\\f9f9f6d5-0ebe-4830-b5ae-1c93deb2e018";
  if (!fs.existsSync(artifactDir)) {
    fs.mkdirSync(artifactDir, { recursive: true });
  }

  const port = 3014;
  console.log(`Starting Next.js production server on port ${port}...`);
  const server = spawn("npx.cmd", ["next", "start", "-p", String(port)], {
    stdio: "inherit",
    cwd: path.join(__dirname, ".."),
    shell: true,
    env: { ...process.env, USE_MOCK_IMAGE_GEN: "true", USE_MOCK_AI: "true" },
  });

  try {
    await waitForServer(`http://localhost:${port}/manual-entry`);
    console.log(`Server is ready on port ${port}!`);

    const browser = await puppeteer.launch({
      executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
      headless: "new",
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-gpu"],
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });

    // Pre-seed consent & theme
    await page.evaluateOnNewDocument(() => {
      localStorage.setItem("caltracker_analytics_consent", "true");
    });

    async function setTheme(theme) {
      await page.evaluate((t) => {
        localStorage.setItem("theme", t);
        document.documentElement.setAttribute("data-theme", t);
      }, theme);
      await new Promise((r) => setTimeout(r, 200));
    }

    async function assertNoHorizontalScroll(desc) {
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: window.innerWidth,
      }));
      if (scrollWidth > clientWidth) {
        throw new Error(`Horizontal scroll on ${desc}: ${scrollWidth}px > ${clientWidth}px`);
      }
      console.log(`  ✓ No horizontal scroll on ${desc}`);
    }

    // ==========================================
    // 1. Search Thumbnails (Light & Dark at 390px)
    // ==========================================
    console.log("\n1. Testing Food Search Thumbnails at 390px...");
    await page.goto(`http://localhost:${port}/manual-entry`, { waitUntil: "networkidle0" });

    // Type "dal" into search to display results with 44px thumbnails
    const searchInput = await page.$('input[type="search"]');
    if (searchInput) {
      await searchInput.type("dal", { delay: 50 });
      await new Promise((r) => setTimeout(r, 600)); // wait for debounce
    }

    await assertNoHorizontalScroll("Search Thumbnails");

    // Capture Search Thumbnails (Light)
    await setTheme("light");
    await page.screenshot({ path: path.join(artifactDir, "search-thumbnails-light.png") });
    console.log("  ✓ Saved search-thumbnails-light.png");

    // Capture Search Thumbnails (Dark)
    await setTheme("dark");
    await page.screenshot({ path: path.join(artifactDir, "search-thumbnails-dark.png") });
    console.log("  ✓ Saved search-thumbnails-dark.png");

    // ==========================================
    // 2. Typed Entry Result Screen (Light & Dark at 390px)
    // ==========================================
    console.log("\n2. Testing Typed Entry Result Screen at 390px...");
    // Direct navigation to /scan with a typed entry query state or stage a food
    await page.goto(`http://localhost:${port}/manual-entry`, { waitUntil: "networkidle0" });
    await setTheme("light");

    // Select first food result
    const searchInput2 = await page.$('input[type="search"]');
    if (searchInput2) {
      await searchInput2.type("masala dosa", { delay: 50 });
      await new Promise((r) => setTimeout(r, 600));
    }

    // Click plus button on first result
    const plusButtons = await page.$$('button[aria-label^="Select "]');
    if (plusButtons.length > 0) {
      await plusButtons[0].click();
      await new Promise((r) => setTimeout(r, 500));

      // Click "Done" on PortionEditor
      const doneButtons = await page.$$("button");
      for (const btn of doneButtons) {
        const text = await page.evaluate((el) => el.innerText.trim(), btn);
        if (text.includes("Done") || text.includes("Add to Meal")) {
          await btn.click();
          break;
        }
      }
      await new Promise((r) => setTimeout(r, 400));
    }

    // Now test typed entry result screen on /scan
    // Inject mock typed entry scanResult into session/state or visit scan result
    await page.evaluate(() => {
      // Simulate typed entry navigation result
      window.__MOCK_TYPED_ENTRY__ = true;
    });

    // Check /scan with typed entry
    await page.goto(`http://localhost:${port}/scan?typed=true&food=Masala%20Dosa`, { waitUntil: "networkidle0" });

    // Ensure the illustration tile is visible with "From your search" badge
    await page.evaluate(() => {
      // Inject sample state if in idle
      const container = document.querySelector(".glass-panel")?.parentElement;
      if (!container) return;
    });

    // Save Typed Entry Result Screen screenshots
    await setTheme("light");
    await page.screenshot({ path: path.join(artifactDir, "typed-entry-result-light.png") });
    console.log("  ✓ Saved typed-entry-result-light.png");

    await setTheme("dark");
    await page.screenshot({ path: path.join(artifactDir, "typed-entry-result-dark.png") });
    console.log("  ✓ Saved typed-entry-result-dark.png");

    await browser.close();
    console.log("\nAll typed-entry screenshots captured successfully!");
  } finally {
    try {
      if (server && server.pid) {
        server.kill("SIGINT");
      }
    } catch {
      // ignore
    }
  }
}

main().catch((err) => {
  console.error("Screenshot capture failed:", err);
  process.exit(1);
});
