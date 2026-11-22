# PRD: Photo-Based Calorie & Macro Tracker

**Author:** Laksh | **Status:** Draft v1 | **Platform:** Responsive web app (mobile-first)

## 1. Overview

A website where users snap or upload a photo of their meal, and the app identifies the food, estimates portion size, and returns calories and macros (protein, carbs, fat). If the AI can't identify the food or the user disagrees, they can search or enter it manually. All meals are logged to a daily diary so users can track intake against personal goals.

## 2. Problem Statement

Manual calorie tracking is tedious: users must search a database, pick the right item, and guess portions. This friction is the #1 reason people abandon tracking apps within weeks. Photo-based logging removes most of the friction, and a manual fallback keeps the product reliable when AI is wrong.

## 3. Goals and Non-Goals

**Goals**

- Log a meal in under 10 seconds from photo to saved entry.
- Return calories plus protein, carbs and fat for every logged item.
- Always give the user a path forward: if AI fails, manual entry is one tap away.
- Let users set a daily calorie/macro target and see progress.

**Non-Goals (v1)**

- Medical or clinical diet advice, or disease-specific meal planning.
- Barcode scanning, restaurant menu integrations, wearable sync (candidates for v2).
- Social features, meal-sharing feeds, or coaching marketplace.
- Native iOS/Android apps (the web app should be installable as a PWA).

## 4. Target Users

| Persona | Description | Key Need |
| --- | --- | --- |
| Weight-loss seeker | Wants a calorie deficit, easily bored by logging | Fast, low-effort logging |
| Fitness enthusiast | Tracks protein and macros for training | Accurate macro breakdown |
| Health-conscious beginner | Curious about what they eat | Simple insights, no jargon |
| Indian / regional-cuisine user | Eats dishes poorly covered by Western apps | Good coverage of regional foods (dal, roti, biryani, etc.) |

## 5. User Stories

1. As a user, I can upload or capture a photo of my meal so the app tells me what it is and its nutrition.
2. As a user, I can correct the AI's identification or portion size if it's wrong.
3. As a user, if the app can't recognize my food, I can search or manually enter it with calories and macros.
4. As a user, I can see calories, protein, carbs and fat for each item and for the full meal.
5. As a user, I can set a daily goal and see how much I have left.
6. As a user, I can review my past days and weekly trends.
7. As a user, I can sign up, log in, and have my data saved across devices.

## 6. Functional Requirements

### 6.1 Photo Upload and Capture (P0)

- Upload from device gallery or capture directly from the camera.
- Supported formats: JPG, PNG, WEBP, HEIC; max size 10 MB (compress client-side before upload).
- Preview, crop and retake before submitting.
- Clear loading state with progress indicator (target result in under 5 seconds).

### 6.2 AI Food Identification (P0)

- Detect one or more food items in a single photo (e.g. rice, dal, salad on one plate).
- Return for each item: name, confidence score, estimated portion (grams or standard serving), and bounding region if available.
- Confidence handling:
  - **High (≥ 0.80):** auto-fill results, user confirms with one tap.
  - **Medium (0.50–0.79):** show top 3 candidate matches for the user to pick.
  - **Low (< 0.50) or no food detected:** show "We couldn't identify this" and open manual entry.
- Reject non-food images with a friendly message.

### 6.3 Manual Entry Fallback (P0)

- Searchable food database (type-ahead) by name.
- Custom food form: name, serving size, calories, protein, carbs, fat (fiber and sugar optional).
- Users can save custom foods for reuse.
- Entry point appears: on AI failure, on every result screen ("Not right? Edit"), and from the diary ("Add food manually").

### 6.4 Nutrition and Macro Output (P0)

- Per item and per meal: calories (kcal), protein (g), carbohydrates (g), fat (g).
- Optional (P1): fiber, sugar, sodium.
- Macro split shown as a visual (donut or stacked bar) with percentages.
- Portion editor: slider or numeric input that recalculates nutrition live.
- Display a clear "estimate" label; values are approximations.

### 6.5 Food Diary and Daily Tracking (P0)

- Save meals under Breakfast, Lunch, Dinner, Snacks, with timestamps.
- Daily summary: calories consumed vs goal, remaining, macro totals vs targets.
- Edit or delete any logged entry.
- Date navigation to view previous days.

### 6.6 Goals and Profile (P1)

- Onboarding: age, sex, height, weight, activity level, goal (lose / maintain / gain).
- Auto-calculate suggested daily calories and macro targets (e.g. Mitchell/St Jeor equation); user can override.
- Unit toggle (metric / imperial).

### 6.7 History and Insights (P1)

- Weekly and monthly calorie and macro trend charts.
- Average daily intake, streak of days logged.
- Export data as CSV (P2).

### 6.8 Authentication and Accounts (P0)

- Email + password and Google sign-in.
- Guest mode: allow one or two trial scans before sign-up to reduce friction (P1).
- Account deletion and data export.

## 7. User Flow

1. Land on home page → sign up / log in → short onboarding for goals.
2. Tap **Add Meal** → choose Take Photo or Upload.
3. Photo is analyzed → results screen lists detected items with nutrition.
4. User confirms, edits items/portions, or taps **Enter manually** if wrong.
5. User selects meal type → **Save** → entry appears in the daily diary.
6. Dashboard updates calories and macros remaining.

**Failure path:** photo unrecognized → message "We couldn't identify this food" → manual search/entry form pre-opened → save.

## 8. Technical Approach

**Suggested stack (adjustable)**

| Layer | Option |
| --- | --- |
| Frontend | Next.js / React, Tailwind CSS, PWA support |
| Backend | Next.js API routes or Node/FastAPI service |
| Database | PostgreSQL (users, meals, foods, logs); object storage for images |
| Auth | NextAuth / Clerk / Supabase Auth |
| Vision / AI | Multimodal vision LLM (e.g. Claude) for food and portion identification, returning structured JSON |
| Nutrition data | USDA FoodData Central, Open Food Facts, and IFCT (Indian Food Composition Tables) for regional foods |
| Hosting | Vercel or similar, with CDN for images |

**Recommended recognition pipeline**

1. Client compresses image and uploads to storage.
2. Backend sends image to a vision model with a strict JSON schema prompt: items, estimated grams, confidence, cuisine hint.
3. Each detected item name is matched to the nutrition database (fuzzy match) to fetch verified per-100 g values.
4. Calories and macros are computed from database values × estimated grams, rather than trusting the model's raw numbers.
5. Low-confidence results route to the manual flow.

This hybrid approach (AI for recognition, database for nutrition values) improves consistency and makes numbers auditable.

**Sample structured output**

```json
{
  "items": [
    {"name": "Dal tadka", "confidence": 0.86, "estimated_grams": 180},
    {"name": "Steamed rice", "confidence": 0.92, "estimated_grams": 150}
  ]
}
```

**Core data model (simplified)**

- `users` (id, email, profile, goals, units)
- `foods` (id, name, source, per\_100g calories/protein/carbs/fat, default\_serving)
- `meal_entries` (id, user\_id, meal\_type, logged\_at, image\_url, source: ai | manual)
- `meal_items` (id, entry\_id, food\_id, grams, calories, protein, carbs, fat, ai\_confidence, user\_edited)

## 9. Non-Functional Requirements

- **Performance:** photo-to-result p95 under 6 seconds; pages load under 2 seconds on 4G.
- **Accuracy target:** top-3 identification accuracy ≥ 85% on a test set of common foods; calorie estimate within ±20% for single-item plates (benchmark and track).
- **Privacy and security:** HTTPS everywhere; images stored privately and deletable by the user; no selling of data; compliance with GDPR / India DPDP Act as applicable; photos not used for model training without explicit consent.
- **Accessibility:** WCAG 2.1 AA; usable one-handed on mobile.
- **Reliability:** 99.5% uptime; graceful degradation to manual entry if the AI service is down.
- **Cost control:** per-user daily scan limits on the free tier; cache repeated lookups; downscale images before inference.

## 10. Success Metrics

| Metric | Target (first 3 months) |
| --- | --- |
| Activation: users who log first meal in first session | ≥ 60% |
| Photo recognition accepted without edit | ≥ 65% |
| Fallback to manual entry rate | ≤ 25% |
| Median time to log a meal | ≤ 15 seconds |
| Week-4 retention | ≥ 25% |
| Avg meals logged per active day | ≥ 2.5 |

## 11. Release Plan

| Phase | Scope | Timeline (est.) |
| --- | --- | --- |
| MVP | Auth, photo upload, AI identification, macros, manual entry, daily diary | 6–8 weeks |
| V1.1 | Goals/onboarding, history charts, custom foods, PWA install | +4 weeks |
| V2 | Barcode scan, meal templates, recipe breakdown, wearable sync, premium tier | TBD |

## 12. Risks and Mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Portion size is hard to estimate from a photo | Inaccurate calories | Editable portions, reference-object hints, clearly labeled estimates |
| Poor recognition of regional or mixed dishes | User frustration | Regional nutrition datasets, user corrections feed a feedback loop, easy manual fallback |
| AI inference costs scale with usage | Margin pressure | Image downscaling, caching, free-tier scan limits |
| Users over-trust estimates (health risk) | Harm for sensitive users | Disclaimer, no medical claims, conservative goal bounds, avoid extreme calorie targets |
| Privacy concerns about food photos | Trust loss | Private storage, delete controls, transparent policy |

## 13. Open Questions

1. Which cuisines should be prioritized at launch (e.g. Indian, global)?
2. Free vs. paid model: how many scans per day on the free tier?
3. Build on a vision LLM only, or add a specialized food-recognition model later?
4. Should the app store original photos long-term or discard them after analysis?
5. Is a mobile PWA enough for v1, or is a native app expected soon after?

## 14. Disclaimer

Nutrition values are estimates and not medical advice. Users with medical conditions or specific dietary needs should consult a qualified professional.
