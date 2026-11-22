const puppeteer = require("puppeteer-core");
const { spawn } = require("child_process");
const path = require("path");
const fs = require("fs");

async function waitForServer(url, timeoutMs = 20000) {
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

  const port = 3005;
  console.log(`Starting Next.js production server on port ${port}...`);
  const server = spawn("npx.cmd", ["next", "start", "-p", String(port)], {
    stdio: "inherit",
    cwd: path.join(__dirname, ".."),
    shell: true,
  });

  try {
    await waitForServer(`http://localhost:${port}/privacy`);
    console.log(`Server is ready on port ${port}!`);

    const browser = await puppeteer.launch({
      executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
      headless: "new",
      args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-gpu"],
    });

    const page = await browser.newPage();
    await page.setViewport({
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    });

    const routes = [
      { path: "/privacy", name: "privacy" },
      { path: "/terms", name: "terms" },
      { path: "/about-estimates", name: "about-estimates" },
      { path: "/offline", name: "offline" },
      { path: "/settings", name: "settings" },
    ];

    for (const r of routes) {
      const fullUrl = `http://localhost:${port}${r.path}`;
      console.log(`Navigating to ${fullUrl}...`);
      await page.goto(fullUrl, { waitUntil: "networkidle0" });

      // 1. Light Mode
      await page.evaluate(() => {
        document.documentElement.setAttribute("data-theme", "light");
      });
      await new Promise((res) => setTimeout(res, 250));
      const lightPath = path.join(artifactDir, `${r.name}-light.png`);
      await page.screenshot({ path: lightPath });
      console.log(`Saved ${r.name}-light.png`);

      // 2. Dark Mode
      await page.evaluate(() => {
        document.documentElement.setAttribute("data-theme", "dark");
      });
      await new Promise((res) => setTimeout(res, 250));
      const darkPath = path.join(artifactDir, `${r.name}-dark.png`);
      await page.screenshot({ path: darkPath });
      console.log(`Saved ${r.name}-dark.png`);
    }

    await browser.close();
    console.log("All hardening screenshots captured successfully!");
  } finally {
    server.kill("SIGTERM");
  }
}

main().catch((err) => {
  console.error("Screenshot capture failed:", err);
  process.exit(1);
});
