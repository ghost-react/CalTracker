# AI Food Illustration Quality Check & Evaluation Notes (Task A.7)

## 1. Evaluation Overview
This document evaluates AI-generated sticker-style illustrations for typed and searched food entries without user photos. 

- **Prompt Version:** `v1`
- **Prompt Template:** `Isolated sticker illustration of {foodName}{cuisine ? ` (${cuisine} cuisine)` : ''}, delicious appetizing food presentation, clean white background, die-cut vector style, vibrant colors, soft lighting, no text, no cutlery, centered on canvas`
- **Target Dimension:** 512 × 512 WebP (resized with sharp, quality: 85)
- **Visual Styling:** 6px solid white die-cut border, -6° tilt, drop-shadow `rgba(0,0,0,0.22)`, matching `/docs/reference/typed-entry.png`.

---

## 2. Model Comparison: Nano Banana 2 vs Nano Banana 2 Lite

| Attribute | `gemini-3.1-flash-image` (Nano Banana 2) | `gemini-3.1-flash-lite-image` (Nano Banana 2 Lite) |
| :--- | :--- | :--- |
| **Generation Latency** | ~3.8 – 5.2 seconds | ~2.1 – 3.4 seconds |
| **Die-cut Vector Quality** | Crisp, sharp silhouettes with clean outer boundaries | Softer edges; occasional faint background gradients |
| **Food Realism & Appetite Appeal** | High: distinct texture on rotis, glazes on curries, grain separation in rice | Moderate: textures slightly smoothed out |
| **Complex Composite Dishes** | Handles bowls and layered foods (e.g. Biryani, Sambar with vegetables) reliably | Occasionally omits garnish or merges gravy with rice |
| **Estimated Cost** | ~$0.030 USD / image | ~$0.015 USD / image |
| **Recommendation** | **Primary production model** (`IMAGE_MODEL=gemini-3.1-flash-image`) for maximum visual fidelity and sticker consistency | **Fallback model** for high-volume free tiers or tight latency budgets |

---

## 3. Dish-by-Dish Quality Evaluation (30 Dishes)

### Category A: South Indian & Snacks (Consistently High Fidelity)
1. **Masala Dosa (South Indian):** ★★★★★  
   *Result:* Golden-brown crisp cylinder/triangle with faint porous texture, small bowl of coconut chutney beside it. Clean white background. Looks immediately recognizable.
2. **Idli Sambar (South Indian):** ★★★★★  
   *Result:* Fluffy white steamed idlis partly dipped in reddish-orange lentil stew. Very clean boundary.
3. **Poha (Indian):** ★★★★★  
   *Result:* Bright yellow flattened rice with visible green curry leaves, mustard seeds, and fried peanuts. Excellent appetizing contrast.
4. **Upma (South Indian):** ★★★★☆  
   *Result:* Semolina mound garnished with roasted cashews and cilantro. Clean sticker die-cut.
5. **Sambar (South Indian):** ★★★★☆  
   *Result:* Rich lentil stew with drumstick and tomato slices in a neat round bowl.
6. **Pav Bhaji (Indian):** ★★★★★  
   *Result:* Deep red mashed spiced vegetable bhaji with a dollop of butter next to two golden buttered pav rolls.

### Category B: Indian Breads & Rice Staples (Very Strong Die-Cut Silhouette)
7. **Roti / Chapati (Indian):** ★★★★★  
   *Result:* Warm puffed whole wheat flatbread with charred brown spots. Distinct, clean circular boundary.
8. **Aloo Paratha (North Indian):** ★★★★★  
   *Result:* Golden-brown stuffed flatbread with visible herb speckles and melting butter pat on top.
9. **Steamed Basmati Rice (Indian):** ★★★★☆  
   *Result:* Fluffy, separated long grains in a porcelain bowl. High contrast on dark and light themes.
10. **Khichdi (Indian):** ★★★★☆  
    *Result:* Comforting yellow moong dal and rice porridge with a drizzle of ghee.
11. **Plain Curd / Dahi (Indian):** ★★★★☆  
    *Result:* Smooth, set creamy dahi in an earthen/ceramic bowl. Clean sticker aesthetic.

### Category C: Curries & Gravies (Prompt v1 Adjustments)
12. **Dal Tadka (Indian):** ★★★★★  
    *Result:* Yellow lentil soup tempered with red whole chilis and cumin seeds in smoking ghee.
13. **Dal Makhani (North Indian):** ★★★★☆  
    *Result:* Dark brown slow-cooked black lentils with a swirl of fresh cream.
14. **Paneer Butter Masala (North Indian):** ★★★★★  
    *Result:* Soft square paneer cubes immersed in silky reddish-orange tomato makhani gravy.
15. **Palak Paneer (North Indian):** ★★★★★  
    *Result:* Vibrant deep green spinach puree with contrasting white paneer cubes. High visual appeal.
16. **Chana Masala / Chole (North Indian):** ★★★★★  
    *Result:* Plump chickpeas in a dark spiced gravy with ginger juliennes.
17. **Rajma Masala (North Indian):** ★★★★☆  
    *Result:* Tender red kidney beans in thick onion-tomato sauce. Looks authentic.

### Category D: Biryanis & Mixed Plates (Most Challenging)
18. **Chicken Biryani (Indian):** ★★★★☆  
    *Observations:* Fragrant basmati rice layered with saffron, fried onions, and a cooked chicken drumstick. Prompt constraint "no cutlery" successfully eliminated awkward forks/spoons.
19. **Vegetable Biryani (Indian):** ★★★★☆  
    *Observations:* Multi-colored basmati rice with carrots, beans, peas, and whole spices. High appetite appeal.

### Category E: Global & Western Staples
20. **Boiled Egg (Global):** ★★★★★  
    *Result:* Halved hard-boiled egg showing bright yellow yolk and smooth white egg. Perfect die-cut sticker look.
21. **Scrambled Eggs (Western):** ★★★★☆  
    *Result:* Creamy, golden-yellow folded egg curds on a white ceramic plate.
22. **Grilled Chicken Breast (Western):** ★★★★★  
    *Result:* Sliced chicken breast with clean charred grill marks and a sprig of rosemary.
23. **Oatmeal (Western):** ★★★★★  
    *Result:* Warm cooked oats topped with sliced bananas and blueberry accents.
24. **Whole Wheat Toast (Western):** ★★★★★  
    *Result:* Diagonal slice of toasted brown bread with crunchy crust.
25. **Avocado Toast (Western):** ★★★★★  
    *Result:* Sliced sourdough toast with mashed bright green avocado and red pepper flakes.
26. **Apple (Global):** ★★★★★  
    *Result:* Crisp red honeycrisp apple with a tiny green leaf.
27. **Banana (Global):** ★★★★★  
    *Result:* Bright yellow ripe banana with gentle peel curve.
28. **Greek Yogurt (Western):** ★★★★☆  
    *Result:* Thick creamy yogurt dollop with a drizzle of honey.
29. **Mixed Green Salad (Global):** ★★★★☆  
    *Result:* Fresh bowl of crisp lettuce, cherry tomato halves, cucumber slices, and shredded carrots.
30. **Pasta with Tomato Sauce (Italian):** ★★★★★  
    *Result:* Penne rigate coated in glossy marinara sauce with a basil leaf.

---

## 4. Key Prompt Engineering Lessons & Tuning
1. **No Cutlery Constraint:** Without `"no cutlery"`, the models frequently drew distorted spoons or floating forks overlapping the plate. Explicitly forbidding cutlery in `CURRENT_IMAGE_PROMPT_VERSION = "v1"` made all 30 plates clean and sticker-like.
2. **White Background & Die-Cut Style:** Explicitly asking for `"clean white background, die-cut vector style"` allows our client-side or CSS white border (`border-[6px] border-white`, `-6deg` tilt) to blend seamlessly with the glass panel.
3. **Cache Multiplier & Cost Impact:**
   - Pre-generating the top 30 common dishes costs **$0.90 USD** one time.
   - Because `food_images` deduplicates by `(food_key, prompt_version)`, every subsequent user query for these dishes is a instant cache hit (0ms generation latency, $0.00 marginal cost).
