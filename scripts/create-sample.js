const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

async function createSampleMealImage() {
  const samplePath = path.join(__dirname, "sample-meal.png");
  // Create a 400x400 image of a meal plate with dal and rice
  const svgBuffer = Buffer.from(`
    <svg width="400" height="400" viewBox="0 0 400 400" xmlns="http://www.w3.org/2000/svg">
      <circle cx="200" cy="200" r="180" fill="#F7F3EA" stroke="#D9D2C0" stroke-width="4"/>
      <!-- Steamed Rice -->
      <ellipse cx="150" cy="200" rx="90" ry="70" fill="#FFFDF6" stroke="#E3DCCB" stroke-width="2"/>
      <!-- Dal Tadka -->
      <ellipse cx="250" cy="200" rx="80" ry="60" fill="#E3A634"/>
      <!-- Coriander garnish -->
      <circle cx="250" cy="190" r="6" fill="#4A7C2C"/>
      <circle cx="260" cy="205" r="5" fill="#4A7C2C"/>
    </svg>
  `);

  await sharp(svgBuffer).png().toFile(samplePath);
  console.log("Created sample meal image at:", samplePath);
  return samplePath;
}

createSampleMealImage();
