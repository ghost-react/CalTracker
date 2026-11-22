const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

async function generateIcons() {
  const publicDir = path.join(__dirname, "..", "public");

  // Create 512x512 SVG of CalTracker logo: lime circle with dark border & camera dot
  const svg512 = `
  <svg width="512" height="512" viewBox="0 0 512 512" xmlns="http://www.w3.org/2000/svg">
    <rect width="512" height="512" rx="128" fill="#1B1B18"/>
    <circle cx="256" cy="256" r="180" fill="#C6F432" stroke="#1B1B18" stroke-width="16"/>
    <circle cx="256" cy="256" r="60" fill="#1B1B18"/>
    <circle cx="340" cy="180" r="24" fill="#1B1B18"/>
  </svg>`;

  const svgBuffer = Buffer.from(svg512);

  // 512x512 PNG
  await sharp(svgBuffer)
    .resize(512, 512)
    .png()
    .toFile(path.join(publicDir, "icon-512.png"));

  // 192x192 PNG
  await sharp(svgBuffer)
    .resize(192, 192)
    .png()
    .toFile(path.join(publicDir, "icon-192.png"));

  // 512x512 Maskable PNG
  await sharp(svgBuffer)
    .resize(512, 512)
    .png()
    .toFile(path.join(publicDir, "icon-maskable.png"));

  console.log("PWA Icons generated successfully in /public");
}

generateIcons().catch(console.error);
