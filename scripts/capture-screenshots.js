const puppeteer = require("puppeteer-core");
const path = require("path");
const fs = require("fs");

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

  console.log("Navigating to http://localhost:3000/scan ...");
  await page.goto("http://localhost:3000/scan", { waitUntil: "networkidle0" });

  // 1. Initial Scan Page
  const scanIdlePath = path.join(artifactDir, "scan-initial.png");
  await page.screenshot({ path: scanIdlePath });
  console.log("Saved initial scan page screenshot to:", scanIdlePath);

  // 2. Upload sample image through native Puppeteer uploadFile
  const fileInput = await page.$('input[type="file"]');
  if (!fileInput) throw new Error("Could not find file input");
  await fileInput.uploadFile(sampleMealPath);
  await new Promise((r) => setTimeout(r, 600));

  // 3. Click "Analyze Photo"
  const buttons = await page.$$("button");
  let clickedAnalyze = false;
  for (const b of buttons) {
    const text = await page.evaluate((el) => el.innerText, b);
    if (text.includes("Analyze Photo")) {
      await b.click();
      clickedAnalyze = true;
      break;
    }
  }
  if (!clickedAnalyze) throw new Error("Analyze Photo button not found");

  // 4. Wait for Result Screen to render
  console.log("Waiting for analysis to complete...");
  await page.waitForFunction(
    () => document.body.innerText.includes("Save to Lunch") || document.body.innerText.includes("Identified"),
    { timeout: 15000 }
  );

  await new Promise((r) => setTimeout(r, 600));

  // 5. Force Light Theme & Capture Signature Result Screen
  await page.evaluate(() => {
    localStorage.setItem("theme", "light");
    document.documentElement.setAttribute("data-theme", "light");
  });
  await new Promise((r) => setTimeout(r, 300));
  const lightResultPath = path.join(artifactDir, "scan-result-light.png");
  await page.screenshot({ path: lightResultPath });
  console.log("Saved scan-result-light screenshot to:", lightResultPath);

  // 6. Open Portion Editor Bottom Sheet
  const editButtons = await page.$$("button");
  for (const eb of editButtons) {
    const text = await page.evaluate((el) => el.innerText, eb);
    if (text === "Edit") {
      await eb.click();
      break;
    }
  }

  await new Promise((r) => setTimeout(r, 500));
  const portionSheetPath = path.join(artifactDir, "portion-editor.png");
  await page.screenshot({ path: portionSheetPath });
  console.log("Saved portion-editor screenshot to:", portionSheetPath);

  // Close portion editor
  const doneButtons = await page.$$("button");
  for (const db of doneButtons) {
    const text = await page.evaluate((el) => el.innerText, db);
    if (text.includes("Done") || text.includes("Cancel")) {
      await db.click();
      break;
    }
  }
  await new Promise((r) => setTimeout(r, 400));

  // 7. Toggle to Dark Theme & Capture Result Screen
  await page.evaluate(() => {
    localStorage.setItem("theme", "dark");
    document.documentElement.setAttribute("data-theme", "dark");
  });
  await new Promise((r) => setTimeout(r, 400));
  const darkResultPath = path.join(artifactDir, "scan-result-dark.png");
  await page.screenshot({ path: darkResultPath });
  console.log("Saved scan-result-dark screenshot to:", darkResultPath);

  await browser.close();
  console.log("All Phase 2 screenshots captured successfully!");
}

main().catch((err) => {
  console.error("Screenshot capture failed:", err);
  process.exit(1);
});
