# CalTracker Tech Stack

**Project:** CalTracker (photo-based calorie and macro tracker) | **Platform:** Mobile-first web app / PWA | **Status:** Draft v1

This document recommends the technology stack for CalTracker, explains why each piece was chosen, and lists the alternatives. It follows the PRD and the UI design spec (sticker photo on a glass panel, light/dark themes). Free-tier limits and prices change often, so verify them on each vendor's site before committing.

## 1. Guiding Principles

1. **One language where possible.** TypeScript across frontend and backend keeps the team small and the code shareable.
2. **AI recognizes, a database calculates.** The vision model identifies foods and estimates grams; verified nutrition tables supply the calories and macros.
3. **Always degrade gracefully.** If the AI or cutout step fails, the user still gets manual entry or a plain photo.
4. **Private by default.** Food photos are personal data: private storage, signed URLs, easy deletion.
5. **Start lean, scale later.** Managed services first; split into separate services only when needed.

## 2. Stack at a Glance

| Layer | Recommended choice | Why |
| --- | --- | --- |
| Frontend framework | Next.js (App Router) + React + TypeScript | SSR/SPA mix, API routes in one repo, huge ecosystem |
| Styling | Tailwind CSS + CSS variables for tokens | Matches the design tokens and dark mode setup |
| UI primitives | shadcn/ui (Radix) | Accessible switch, sheet, dialog, tabs |
| Animation | Framer Motion | Sticker pop-in, bottom sheets, loading shimmer |
| Client data | TanStack Query | Caching and optimistic updates for the diary |
| Forms/validation | React Hook Form + Zod | One schema shared by client and server |
| Charts | Recharts | Weekly/monthly calorie and macro trends |
| Theming | next-themes | Dark mode switch with system-preference default |
| PWA | Serwist (or next-pwa) | Installable app, offline shell |
| Backend | Next.js Route Handlers / Server Actions | No separate API server for v1 |
| AI recognition | Claude vision model (Sonnet 5.5 default, Haiku 5.5 for low-cost tier) | Strong image understanding, structured JSON output |
| Sticker cutout | Client-side background removal, server-side fallback | Privacy, no per-image fee, fast on most phones |
| Database | PostgreSQL (Supabase or Neon) + pgvector + pg\_trgm | Relational data plus fuzzy and semantic food matching |
| ORM | Drizzle (or Prisma) | Type-safe queries and migrations |
| File storage | Supabase Storage, Cloudflare R2, or S3 | Private buckets, signed URLs, lifecycle rules |
| Auth | Supabase Auth (or Auth.js / Clerk) | Email + Google sign-in, row-level security |
| Jobs/queue | Inngest or Trigger.dev | Retries for cutout and AI calls without managing workers |
| Rate limiting/cache | Upstash Redis | Per-user scan quotas, result caching |
| Hosting | Vercel (web) + Fly.io/Railway/Render (optional Python service) | Zero-ops web deploys; heavy ML kept off serverless |
| Monitoring | Sentry + PostHog | Errors, funnels, session insights |
| Testing/CI | Vitest, Playwright, GitHub Actions | Unit, end-to-end, automated checks |

## 3. Architecture Overview

```text
Browser / PWA (Next.js, React, Tailwind)
  |  1. compress photo, remove background (sticker), upload
  v
Next.js API (Route Handlers on Vercel)
  |-- Auth check, rate limit (Upstash Redis)
  |-- Save image to private storage (Supabase / R2 / S3)
  |-- 2. Send downscaled image to vision model --> JSON {items, grams, confidence}
  |-- 3. Match each item to nutrition DB (pg_trgm + pgvector)
  |-- 4. Compute calories and macros = per-100g values x grams
  v
PostgreSQL (users, foods, meal_entries, meal_items, goals)
  |
  v
Response to client: sticker URL, items, macros, confidence
```

**Request flow for one scan**

1. User captures or selects a photo; the client resizes it (about 1024 px on the long side) and strips location data.
2. The client creates the cutout sticker (see section 6) while the upload starts in parallel.
3. The API verifies the session and checks the user's daily scan quota.
4. The vision model returns structured JSON: detected items, estimated grams, confidence.
5. Each item name is matched to the nutrition database; macros are computed from verified values.
6. High confidence: results auto-fill. Medium: top three candidates. Low or no food: manual entry opens.
7. The user confirms or edits portions, then saves the entry to a meal in the diary.

## 4. Frontend

### 4.1 Framework and language

- **Next.js App Router with TypeScript.** Server Components for the diary and history pages, Client Components for camera, upload and the interactive result screen.
- Mobile-first layout based on the 390 px design; on desktop either center the column (max about 430 px) or use a two-column layout.

### 4.2 Styling and design tokens

- **Tailwind CSS** with the design tokens defined as CSS variables (`--bg`, `--ink`, `--card`, `--muted`, `--track`, `--accent`, glass variables) and mapped into the Tailwind theme.
- **next-themes** toggles `data-theme="dark"` on the root; default follows `prefers-color-scheme`, and the header switch overrides and persists the choice.
- **Font:** DM Sans via `next/font` (self-hosted, no layout shift).
- **Glassmorphism:** plain CSS `backdrop-filter` with a solid fallback inside `@supports not (backdrop-filter: blur(1px))`.

### 4.3 Key libraries

| Need | Library | Notes |
| --- | --- | --- |
| Accessible components | shadcn/ui + Radix | Switch, bottom sheet (Drawer), dialogs |
| Image compression | browser-image-compression | Resize and compress before upload |
| HEIC support | heic2any (or convert server-side with sharp) | iPhone photos often arrive as HEIC |
| Camera access | `<input type="file" accept="image/*" capture="environment">`, optionally `getUserMedia` | The simple input works on every mobile browser |
| Data fetching | TanStack Query | Optimistic diary updates |
| Validation | Zod | Same schemas for forms and API |
| Charts | Recharts | Lightweight, composable |
| Icons | lucide-react | Matches the simple stroke style of the camera icon |
| Animation | Framer Motion | Respect `prefers-reduced-motion` |

### 4.4 PWA

- Web manifest with name "CalTracker", theme color, and icons.
- Service worker (Serwist) caching the app shell and recent diary pages. Scanning requires a connection; queue manual entries offline and sync later (P2).

## 5. Backend and API

- **Next.js Route Handlers** (or Server Actions) for the v1 API. This keeps one repo and one deploy.
- Core endpoints:

| Endpoint | Purpose |
| --- | --- |
| `POST /api/scan` | Upload image, run recognition, return matched items and macros |
| `GET /api/foods/search?q=` | Type-ahead search over the nutrition database |
| `POST /api/foods` | Create a custom food |
| `POST /api/entries` | Save a meal entry with its items |
| `PATCH /api/entries/:id` | Edit portions or items |
| `DELETE /api/entries/:id` | Remove an entry |
| `GET /api/diary?date=` | Daily totals and entries |
| `GET /api/insights?range=` | Trend data |
| `PUT /api/profile` | Goals, units, theme preference |
| `DELETE /api/account` | Delete account and all data |

- **Validation:** every request body parsed with Zod; reject unexpected fields.
- **Rate limiting:** Upstash Ratelimit per user and per IP; a separate daily scan quota stored per user.
- **Background work:** Inngest or Trigger.dev for retries (AI timeouts, server-side cutout fallback, thumbnail generation, nightly cleanup of unsaved uploads).
- **When to split out a service:** if you need server-side ML (cutout fallback, custom food-recognition model), add a small Python FastAPI service on a container host (Fly.io, Railway, Render, or Cloud Run). Avoid running heavy ML dependencies inside serverless functions.

## 6. AI Recognition Pipeline

### 6.1 Model choice

- **Vision LLM with structured output.** Use a Claude vision model through the Anthropic API: **Claude Sonnet 5.5** (`claude-sonnet-5-5`) as the default for accuracy, **Claude Haiku 5.5** (`claude-haiku-5-5`) as a cheaper, faster option for the free tier or a first pass. Confirm current model names and pricing in the Anthropic docs before launch.
- Keep the model name in an environment variable so you can switch without a code change.
- **Keep the API key on the server only.** Never call the model directly from the browser.

### 6.2 Prompt contract

Ask for JSON only, with a strict schema, and tell the model to report uncertainty instead of guessing:

```json
{
  "is_food": true,
  "items": [
    {
      "name": "Dal tadka",
      "cuisine_hint": "Indian",
      "estimated_grams": 180,
      "confidence": 0.86,
      "alternatives": ["Toor dal", "Yellow dal fry"]
    }
  ],
  "notes": "Rice portion partly hidden under dal"
}
```

Example server call (TypeScript, simplified):

````ts
import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";

const client = new Anthropic(); // reads ANTHROPIC_API_KEY from the server environment

const Result = z.object({
  is_food: z.boolean(),
  items: z.array(z.object({
    name: z.string(),
    cuisine_hint: z.string().optional(),
    estimated_grams: z.number().positive(),
    confidence: z.number().min(0).max(1),
    alternatives: z.array(z.string()).default([]),
  })),
  notes: z.string().optional(),
});

export async function recognize(base64: string, mediaType: "image/jpeg" | "image/png" | "image/webp") {
  const res = await client.messages.create({
    model: process.env.VISION_MODEL ?? "claude-sonnet-5-5",
    max_tokens: 1000,
    system: "You identify foods in photos. Reply with JSON only, matching the schema. Never invent nutrition values.",
    messages: [{
      role: "user",
      content: [
        { type: "image", source: { type: "base64", media_type: mediaType, data: base64 } },
        { type: "text", text: "List every distinct food item with estimated grams and confidence." },
      ],
    }],
  });
  const text = res.content.map(b => (b.type === "text" ? b.text : "")).join("");
  return Result.parse(JSON.parse(text.replace(/```json|```/g, "").trim()));
}
````

### 6.3 Confidence handling

| Confidence | Behavior |
| --- | --- |
| 0.80 or higher | Auto-fill, one-tap confirm |
| 0.50 to 0.79 | Show top three candidates (`alternatives`) |
| Below 0.50, or `is_food` false | Show "We couldn't identify this" and open manual entry |

### 6.4 Portion estimation

Portion size is the weakest part of any photo tracker. Mitigations: ask the model to estimate from plate and utensil size; show portions as editable grams or standard servings (katori, cup, slice); remember the user's corrections per food and use them as the default next time.

### 6.5 Quality and evaluation

- Build a labeled test set of 200 to 500 meal photos (include Indian and regional dishes) before launch.
- Track top-1 and top-3 identification accuracy and calorie error, and re-run the set whenever the prompt or model changes.
- Log (with consent) corrections users make; they are the best signal for improving prompts and the food database.

## 7. Sticker Cutout (uploaded photo as a sticker)

| Option | Pros | Cons | Verdict |
| --- | --- | --- | --- |
| Client-side background removal (WASM/ONNX, for example @imgly/background-removal) | Free, private, no upload needed for this step | Larger download, slower on old phones | **Default** |
| Server-side removal (rembg with U2-Net/ISNet, or BiRefNet) in a Python service | Consistent quality, works on any device | Needs a container host, adds latency and cost | **Fallback** |
| Third-party API (for example remove.bg) | Easiest to integrate | Per-image fees, photos leave your stack | Optional for MVP |

**Outline and shadow:**

1. Take the transparent cutout (alpha mask).
2. Dilate the mask by about 8 px, fill it white, and draw the cutout on top (Canvas on the client, or `sharp` on the server).
3. Save as a transparent WebP or PNG next to the original photo.
4. Apply `rotate(-6deg)` and `drop-shadow(0 6px 8px rgba(0,0,0,.22))` in CSS so the angle and shadow stay themeable.

**Fallback:** if the cutout fails or takes too long, show the original photo in a rounded rectangle with the same white border, tilt, and shadow.

## 8. Nutrition Data

### 8.1 Sources

| Source | Use |
| --- | --- |
| USDA FoodData Central | Global generic foods and ingredients (free, public) |
| Open Food Facts | Packaged foods (also enables barcode scanning later) |
| Indian Food Composition Tables (IFCT) | Indian staples and regional foods |
| Your own curated table | Common composite dishes (dal tadka, biryani, poha) with typical per-serving values and units like katori |
| User custom foods | Saved per user |

Check each source's license and attribution terms, then import into a single normalized `foods` table.

### 8.2 Matching and calculation

1. Normalize the model's item name (lowercase, strip qualifiers, map synonyms).
2. Find candidates with Postgres `pg_trgm` similarity for spelling variants and **pgvector** embeddings for semantic matches (for example "dal fry" to "dal tadka").
3. Pick the best match above a threshold; otherwise show candidates to the user.
4. Compute: `nutrient = per_100g_value x grams / 100` for calories, protein, carbs, and fat.
5. Sanity-check with Atwater factors: `kcal ≈ 4 x protein + 4 x carbs + 9 x fat`, and flag entries that differ by more than about 15%.

## 9. Database

- **PostgreSQL** on Supabase or Neon. Extensions: `pg_trgm`, `pgvector`.
- **ORM:** Drizzle for lightweight type-safe SQL (Prisma is a fine alternative).
- **Row-level security** so users can only read and write their own rows (especially with Supabase).

```sql
create table foods (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  source text not null,            -- usda | off | ifct | curated | user
  owner_id uuid,                   -- set for user custom foods
  kcal_100g numeric, protein_100g numeric, carbs_100g numeric, fat_100g numeric,
  default_serving_g numeric, serving_label text,
  embedding vector(384)
);
create index on foods using gin (name gin_trgm_ops);

create table meal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  meal_type text not null,         -- breakfast | lunch | dinner | snack
  logged_at timestamptz not null default now(),
  photo_path text, sticker_path text,
  source text not null             -- ai | manual
);

create table meal_items (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references meal_entries(id) on delete cascade,
  food_id uuid references foods(id),
  grams numeric not null,
  kcal numeric, protein numeric, carbs numeric, fat numeric,
  ai_confidence numeric, user_edited boolean default false
);
```

Other tables: `profiles` (units, theme, goals), `daily_goals`, `scan_usage` (per-user daily counts).

## 10. Storage

- **Private bucket** for originals and cutouts (Supabase Storage, Cloudflare R2, or S3).
- Serve images only through **short-lived signed URLs**.
- Strip EXIF (including GPS) on upload; store resized copies (for example 1024 px and a 400 px thumbnail).
- Lifecycle rules: delete unsaved uploads after 24 hours; delete everything on account deletion; let users choose whether originals are kept after analysis.

## 11. Authentication and Accounts

- **Supabase Auth** (simplest with Postgres RLS), or **Auth.js** / **Clerk** if you prefer a different provider.
- Methods: email + password and Google sign-in; optional guest trial with one or two free scans.
- Sessions in secure, HTTP-only cookies; CSRF protection on mutating routes.
- Account deletion endpoint that removes the database rows and stored images.

## 12. Hosting and Infrastructure

| Piece | Where | Notes |
| --- | --- | --- |
| Web app + API | Vercel | Preview deployments per pull request |
| Database + auth + storage | Supabase (or Neon + R2) | Choose a region close to your users, such as Mumbai or Singapore for India |
| Python ML service (optional) | Fly.io / Railway / Render / Cloud Run | Only if server-side cutout or custom models are needed |
| Rate limit / cache | Upstash Redis | Serverless-friendly |
| Jobs | Inngest or Trigger.dev | Managed retries and scheduling |
| DNS / CDN / WAF | Cloudflare | Caching and basic protection |

**Environments:** local, preview, production, each with its own database and keys. Keep secrets in the host's environment settings, never in the repo.

```text
ANTHROPIC_API_KEY=
VISION_MODEL=claude-sonnet-5-5
DATABASE_URL=
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
SENTRY_DSN=
NEXT_PUBLIC_POSTHOG_KEY=
DAILY_SCAN_LIMIT_FREE=5
```

## 13. Security and Privacy

- API keys and the service-role key stay on the server; only publishable keys reach the browser.
- Validate file type and size on the server (JPG, PNG, WEBP, HEIC; 10 MB max) and re-encode images to remove embedded payloads.
- Per-user and per-IP rate limits; daily scan quotas to cap AI cost.
- Row-level security on every user table; signed URLs for images.
- Do not use user photos to train models without explicit opt-in consent.
- Provide data export and deletion to meet GDPR and India DPDP Act expectations; publish a plain-language privacy policy.
- Add a visible "estimates, not medical advice" notice.

## 14. Performance and Cost Control

| Lever | Approach |
| --- | --- |
| Latency (target p95 under 6 s) | Downscale images, run cutout and upload in parallel, stream UI states ("Detecting food…", "Calculating macros…") |
| AI cost | Resize to about 1024 px, use Haiku for the free tier, cache results by image hash, cap daily scans |
| Database | Index `meal_entries (user_id, logged_at)` for diary queries; pre-compute daily totals if charts get slow |
| Frontend | Lazy-load the WASM cutout model and charts; self-host fonts; avoid animating `backdrop-filter` |
| Storage | Thumbnails for lists, lifecycle cleanup of drafts |

## 15. Observability, Testing, and CI/CD

- **Sentry** for errors, **PostHog** for funnels (upload to saved entry, fallback rate, week-4 retention) and feature flags.
- Log AI latency, token usage, confidence distribution, and correction rate for each scan (without storing the image in logs).
- **Vitest** for unit tests (macro math, matching, Zod schemas), **Playwright** for end-to-end flows (upload, edit, save, dark mode), and a recorded AI evaluation run against the labeled photo set.
- **GitHub Actions:** lint, typecheck, tests, and preview deploy on every pull request; migrations run through Drizzle on merge.
- Tooling: ESLint, Prettier, and Husky pre-commit hooks.

## 16. Suggested Repository Structure

```text
caltracker/
  src/
    app/
      (auth)/login, signup
      (app)/diary, scan, insights, settings
      api/scan, foods, entries, diary, insights, profile, account
    components/ (Header, ThemeSwitch, GlassPanel, StickerPhoto, MacroCard, ItemRow, BottomNav)
    lib/
      ai/recognize.ts, prompts.ts
      nutrition/match.ts, compute.ts
      image/compress.ts, cutout.ts, outline.ts
      db/schema.ts, queries.ts
      auth/, storage/, ratelimit/
    styles/tokens.css
  evals/            (labeled photos + accuracy script)
  drizzle/          (migrations)
  tests/
  services/cutout/  (optional Python FastAPI + rembg)
```

## 17. Alternatives Considered

| Decision | Chosen | Alternative | Why not (for v1) |
| --- | --- | --- | --- |
| Full-stack framework | Next.js | SvelteKit, Remix | Next.js has the largest ecosystem and easiest hosting |
| Backend | Next.js API routes | FastAPI, Express, NestJS | Separate backend adds ops; add FastAPI later only for ML |
| Database | Postgres | MongoDB, Firebase | Nutrition data is relational; Postgres gives fuzzy and vector search in one place |
| Recognition | Vision LLM + nutrition DB | Custom-trained food classifier (for example Food-101 models) | Limited cuisine coverage, needs training data and maintenance; consider later as a first-pass filter |
| Nutrition lookup | Own database | Paid nutrition APIs (Nutritionix, Edamam, FatSecret) | Per-call cost and weak regional coverage; can supplement later |
| Cutout | Client-side + fallback | Paid API only | Recurring cost, privacy trade-off |
| Auth | Supabase Auth | Clerk, Auth.js | All viable; Supabase fits best with RLS |
| Mobile | PWA | React Native / Flutter | Slower to ship; revisit if camera or offline needs outgrow the PWA |

## 18. Phased Rollout

| Phase | Stack focus |
| --- | --- |
| **MVP (6–8 weeks)** | Next.js + Tailwind, Supabase (auth, Postgres, storage), Claude vision recognition, USDA + curated Indian table, client-side cutout, manual entry, daily diary, Vercel deploy, Sentry |
| **V1.1** | Goals and onboarding, Recharts trends, custom foods, PWA install, Upstash rate limits, PostHog funnels, evaluation set in CI |
| **V2** | Barcode scan (Open Food Facts), pgvector semantic matching tuned from user corrections, Python cutout service, optional native wrapper, premium tier |

## 19. Open Decisions

1. Supabase all-in-one, or Neon + Cloudflare R2 + a separate auth provider?
2. Drizzle or Prisma as the ORM?
3. Client-side cutout only, or also a server fallback from day one?
4. Which model tier powers the free plan (Haiku 5.5, or Sonnet 5.5 with a lower scan limit)?
5. Which regional food data to license or curate first beyond IFCT?
