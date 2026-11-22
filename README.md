# CalTracker 🥗📸

A mobile-first Progressive Web Application (PWA) where users take a photo of a meal and instantly receive identified foods, estimated portions, calories, and complete macronutrient breakdowns, with seamless manual entry fallback.

## 🚀 Tech Stack

- **Framework:** Next.js 15 (App Router, Strict TypeScript, Server Actions)
- **Styling & Tokens:** Tailwind CSS with CSS custom properties (`light` & `data-theme="dark"`), DM Sans via `next/font`
- **Vision AI:** Google Gen AI SDK (`@google/genai`) using `gemini-3.8-flash` with strict JSON schema outputs and automatic 1-retry backoff
- **Database & Auth:** Supabase (PostgreSQL with RLS, pg_trgm similarity matching for food search)
- **Testing:** Vitest, Playwright/Puppeteer for mobile viewport verification

---

## 🔒 Privacy & Gemini API Key Notice

> [!WARNING]
> **Data Privacy Policy (Free Tier vs. Paid Tier):**
> Google Gemini's **free-tier API** may use input data (including uploaded meal photos) to train and improve Google products and services.
> 
> - **Developer Testing Only:** The free-tier API key (`GEMINI_API_KEY`) is strictly intended for developer evaluation and testing using your own test photos.
> - **Production & Real Users:** Real users' meal photos **must not** be submitted under the free tier. For production deployments with real user data, you must configure a **paid-tier Gemini API key** (Pay-as-you-go / Google Cloud Vertex AI) where customer data is not logged or used for model training.

---

## 🛠️ Environment Configuration

Copy `.env.example` to `.env.local` and populate the required keys:

```bash
cp .env.example .env.local
```

### Vision Provider Settings
- `VISION_PROVIDER`: `gemini` (default) or `claude` (comparison stub).
- `VISION_MODEL`: `gemini-3.8-flash` (recommended by Google's API for multimodal recognition and JSON schema support).
- `GEMINI_API_KEY`: Server-side only Google AI Studio API key.

---

## 🧪 Testing & Quality Checks

Run the automated test suite:

```bash
# Unit & integration tests
npm run test

# Typecheck
npm run typecheck

# Linting
npm run lint

# Evaluation benchmark suite
npm run eval
```
