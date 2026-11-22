# CalTracker Implementation Plan

**Project:** CalTracker (photo-based calorie and macro tracker) | **Status:** Draft v1 | **Owner:** Laksh

**Source documents:** [PRD](https://claude.ai/artifact/SJtpoYSgp5QHsPVZFPF3z5) · [UI design file](https://claude.ai/artifact/Niu8mEP86afEDReWNF8zyj) · [UI design spec](https://claude.ai/artifact/2aesBmfo7SfDcMg5kUfFnX) · [Tech stack](https://claude.ai/artifact/RSZZcYVfVCcXWvNVebpa4n)

This plan turns the PRD, the UI design and the tech stack into a build sequence: phases, tasks with estimates, milestones, testing, risks and a launch checklist. It scopes the **MVP** (PRD P0 items plus the essentials of P1). Later phases are listed at the end.

## 1. Assumptions

- **One full-time developer** (you), working about 5 productive days a week. Estimates are in dev-days and include self-review, not long design iterations.
- The stack in the tech stack doc is used as written: Next.js + TypeScript + Tailwind, Supabase (auth, Postgres, storage), a Claude vision model, client-side cutout, Vercel.
- The UI follows the design spec (glass panel, sticker photo, light and dark themes) for the mobile screen. Other screens (diary, upload, manual entry, onboarding, insights) are not yet designed and are built in the same style.
- Estimates are rough. Re-plan at the end of each phase using the real pace.

## 2. Plan at a Glance

| Phase | Weeks | Dev-days | Goal | Exit criteria |
| --- | --- | --- | --- | --- |
| 0. Setup and decisions | 1 | 3.5 | Repo, accounts, CI, tokens, decisions made | A deployed "hello" app with the design tokens and light/dark theme |
| 1. Foundation | 1–3 | 9.5 | Auth, database, shell UI, storage, nutrition data | Log in, see the app shell, query foods from the database |
| 2. Core scan flow | 3–6 | 14.5 | Photo in, sticker + foods + macros out | A real photo produces the result screen from the design |
| 3. Manual entry and diary | 6–7 | 8.5 | Fallback, saving, daily tracking, goals | A user can log a full day without using the camera |
| 4. Hardening | 8–9 | 9 | Accuracy, security, privacy, accessibility, monitoring | Eval targets met; privacy and quota controls working |
| 5. Beta launch | 10 | 6 | Real users on production | 20–50 beta users onboarded, critical bugs fixed |
| **Total** | **\~10 weeks** | **51** |  |  |

The PRD estimated 6–8 weeks for the MVP. At 51 dev-days, one person needs about 10 weeks. Section 11 shows how to reach 8 weeks (cut scope or add help).

## 3. Phase 0: Setup and Decisions (Week 1, 3.5 days)

| ID | Task | Deliverable | Days |
| --- | --- | --- | --- |
| 0.1 | Settle the open decisions from the tech stack doc: Supabase all-in-one vs alternatives, Drizzle vs Prisma, client-only vs server cutout fallback, model tier for the free plan | Decision log (one page) | 0.5 |
| 0.2 | Create the repo with Next.js (App Router), TypeScript, Tailwind, ESLint, Prettier, Husky | Running project on GitHub | 0.5 |
| 0.3 | Create accounts and keys: Vercel, Supabase, Anthropic, Upstash, Sentry, PostHog | Keys in environment settings (never in the repo) | 0.5 |
| 0.4 | CI with GitHub Actions (lint, typecheck, tests) and Vercel preview deploys | Green pipeline on a pull request | 0.5 |
| 0.5 | Implement design tokens as CSS variables mapped into Tailwind; load DM Sans with `next/font`; wire next-themes | Tokens page showing light and dark | 0.5 |
| 0.6 | Start the labeled photo set: collect about 100 meal photos with the true foods and grams (include Indian dishes and mixed plates) | `evals/` folder with labels | 1 |

**Exit check:** the app deploys to a preview URL, the theme switches, and the first 100 labeled photos exist.

## 4. Phase 1: Foundation (Weeks 1–3, 9.5 days)

| ID | Task | Deliverable | Days |
| --- | --- | --- | --- |
| 1.1 | Database: create extensions (`pg_trgm`, `pgvector`), tables (`foods`, `meal_entries`, `meal_items`, `profiles`, `scan_usage`), migrations, row-level security policies | Migrations applied; RLS tested with two users | 1.5 |
| 1.2 | Auth: email + password and Google sign-in, session handling, protected routes, sign-out | Working sign-up and login | 1.5 |
| 1.3 | App shell from the design: Header (logo, date pill, dark-mode switch), BottomNav with the raised scan button, page layout (390 px column, 20 px padding, 16 px gaps) | Shell visible on all pages, both themes | 1.5 |
| 1.4 | Storage: private bucket, signed-URL helper, EXIF/GPS stripping, resize to about 1024 px plus a thumbnail | Upload and read back an image safely | 1 |
| 1.5 | Nutrition import: script to load a USDA FoodData Central subset (common foods) into a normalized `foods` table; trigram index | Searchable foods table | 2 |
| 1.6 | Curated regional table: about 100 common Indian dishes with per-100 g values and serving units (katori, roti, cup), plus an IFCT subset for staples | Starter regional data, checked against source tables | 2 |

**Exit check:** log in, see the shell in light and dark, and search the foods table by typed name with misspellings.

## 5. Phase 2: Core Scan Flow (Weeks 3–6, 14.5 days)

This is the heart of the product; the sticker result screen is the signature piece.

| ID | Task | Deliverable | Days |
| --- | --- | --- | --- |
| 2.1 | Upload UI: camera/gallery input, HEIC conversion, client-side compression, preview and retake | Photo captured and shrunk in the browser | 1.5 |
| 2.2 | Sticker cutout: lazy-loaded client-side background removal, white outline by dilating the alpha mask (Canvas), rounded-photo fallback on failure or timeout | Transparent sticker image with white border | 2 |
| 2.3 | `POST /api/scan`: auth check, daily quota, rate limit (Upstash), save image, call the vision model, validate the output with Zod | Endpoint returning structured items | 2 |
| 2.4 | Prompt v1: JSON schema, "report uncertainty" instructions, alternatives list, timeouts and one retry | Prompt file plus test results on the first 100 photos | 1 |
| 2.5 | Matching and macros: normalize names, `pg_trgm` match, threshold, compute macros as per-100 g value × grams, Atwater sanity check | Items with calories, protein, carbs, fat | 2 |
| 2.6 | Result screen from the design: glass panel with blobs, tilted sticker, info column (confidence chip, name, kcal, portion), macro cards with bars, item list with Edit buttons, Save and manual-entry buttons | Screen matches the design file in light and dark | 3 |
| 2.7 | Confidence states: loading skeleton with status text, high (auto-fill), medium (top 3 candidates), low or not food (manual entry opens) | All three paths working | 1.5 |
| 2.8 | Portion editor bottom sheet: grams input or slider, live recalculation of calories and macros | Edited portions update the screen | 1.5 |

**Exit check:** upload a real meal photo and get the sticker, identified foods, calories and macros in under about 6 seconds on a decent connection, in both themes.

## 6. Phase 3: Manual Entry and Diary (Weeks 6–7, 8.5 days)

| ID | Task | Deliverable | Days |
| --- | --- | --- | --- |
| 3.1 | Food search: `GET /api/foods/search` plus a type-ahead UI | Search finds foods in under a second | 1.5 |
| 3.2 | Custom food form (name, serving, calories, protein, carbs, fat) and saved custom foods | User-created foods reusable in search | 1 |
| 3.3 | Save flow: `POST /api/entries`, meal type selector (breakfast, lunch, dinner, snack), success state | Entries saved from both AI and manual paths | 1 |
| 3.4 | Diary page: daily totals, entries grouped by meal, edit and delete, date navigation | Full day view | 2.5 |
| 3.5 | Onboarding and goals: age, sex, height, weight, activity, goal; calculate calories and macro targets (Mifflin–St Jeor), allow manual override, units toggle | Goals saved to profile | 2 |
| 3.6 | Wire macro bars and the daily remaining-calories strip to the user's goals | Progress reflects real targets | 0.5 |

**Exit check:** a user logs a whole day with a mix of photo and manual entries and sees correct totals against their goal.

## 7. Phase 4: Hardening (Weeks 8–9, 9 days)

| ID | Task | Deliverable | Days |
| --- | --- | --- | --- |
| 4.1 | Evaluation harness: script that runs the labeled set through the pipeline and reports top-1/top-3 accuracy and calorie error; tune the prompt and matching | Accuracy report; target at least 85% top-3 | 2 |
| 4.2 | Security review: server-side file validation, per-user and per-IP limits, daily scan quotas, API key handling, RLS checks, signed URL expiry | Checklist signed off | 1 |
| 4.3 | Accessibility pass: contrast in both themes, focus rings, switch and scan-button labels, 44 px targets, reduced motion | Checklist signed off | 1 |
| 4.4 | PWA: manifest, icons, service worker for the app shell | Installable on phones | 1 |
| 4.5 | Monitoring: Sentry, PostHog events and funnels (upload → result → saved, fallback rate, correction rate), AI latency and token logging | Dashboards live | 1 |
| 4.6 | Privacy: account deletion with image cleanup, data export, privacy policy, "estimates, not medical advice" notice, 24-hour cleanup of unsaved uploads | Working delete and export | 1.5 |
| 4.7 | End-to-end tests (Playwright): sign-up, scan, edit portion, manual entry, save, theme switch | Tests green in CI | 1.5 |

**Exit check:** accuracy and latency targets met, no open high-severity security or accessibility issues, deletion verified end to end.

## 8. Phase 5: Beta Launch (Week 10, 6 days)

| ID | Task | Deliverable | Days |
| --- | --- | --- | --- |
| 5.1 | Cross-device testing: iOS Safari, Android Chrome, desktop; check the `backdrop-filter` fallback, HEIC photos, camera permissions | Device test log | 2 |
| 5.2 | Production setup: domain, environment variables, backups, error alerts, cost alerts for the AI API | Production live behind a beta flag | 1 |
| 5.3 | Invite 20–50 beta users; add an in-app feedback link | Feedback channel active | 1 |
| 5.4 | Triage and fix critical issues from the first week of use | Stable release candidate | 2 |

## 9. Week-by-Week Milestones (single developer)

| Week | Milestone to demo at the end of the week |
| --- | --- |
| 1 | App deployed with tokens, theme switch and the database schema; first labeled photos collected |
| 2 | Login works; app shell and bottom nav match the design; USDA data imported |
| 3 | Regional dishes loaded; upload with compression and preview working |
| 4 | Sticker cutout with white outline; `/api/scan` returns items from the vision model |
| 5 | Matching and macro calculation correct; result screen built in light and dark |
| 6 | Confidence states and portion editor done; food search and custom foods started |
| 7 | Saving, diary, goals and onboarding done |
| 8 | Evaluation harness run; first prompt and matching improvements |
| 9 | Security, privacy, accessibility, PWA, monitoring and tests complete |
| 10 | Beta launch and bug fixing |

## 10. Dependencies and Critical Path

**Critical path:** database schema → nutrition data import → matching and macro calculation → result screen → save flow → diary. Anything that delays the nutrition data delays the whole scan feature.

**Can run in parallel or early:**

- Labeled photo collection (start in week 1, add steadily).
- Sticker cutout work (independent of the AI pipeline).
- Regional food data curation (can overlap with UI work).
- Designing the screens that do not exist yet (diary, upload, manual entry, onboarding) so they are ready before their build week.

**External dependencies:** API access and spending limits for the vision model; licenses and attribution requirements of the nutrition datasets; Google OAuth client setup; an Apple/Android device for camera and HEIC testing.

## 11. Fitting the PRD's 8-Week Target

The plan totals 51 dev-days. To finish in 8 weeks (about 40 dev-days), either add a second person for the middle phases or cut about 11 days:

| Cut or defer | Days saved |
| --- | --- |
| PWA install and service worker (move to V1.1) | 1 |
| Onboarding and automatic goal calculation (start with manual goal entry) | 1.5 |
| Custom food form (use search only at first) | 1 |
| Curated dishes 100 → 50, IFCT subset smaller | 1.5 |
| E2E tests reduced to a single smoke test of the scan flow | 1 |
| Evaluation set 2 days → 1 day (smaller labeled set) | 1 |
| Beta bug-fix buffer shortened | 1 |
| Data export (keep account deletion only) | 0.5 |
| Cross-device testing limited to two phones | 1 |
| Monitoring limited to Sentry plus basic PostHog events | 0.5 |
| Portion editor as numeric input only (no slider) | 0.5 |
| **Total** | **11** |

Protect these even under pressure: the manual entry fallback, deletion of user data, rate limits and scan quotas, and the "estimates" notice.

## 12. Testing Strategy

| Level | What | Tools |
| --- | --- | --- |
| Unit | Macro math, Atwater check, name normalization, Zod schemas, goal calculation | Vitest |
| Integration | `/api/scan` with a mocked model response, RLS policies, quota logic | Vitest + test database |
| AI evaluation | Run the labeled photo set; report top-1, top-3 and calorie error; compare before and after every prompt or model change | Script in `evals/` |
| End-to-end | Sign-up, scan, edit, save, manual entry, dark mode | Playwright |
| Manual | Real phones, poor networks, large and HEIC images, camera permission denied, non-food photos, empty and very full plates | Device checklist |
| Accessibility | Contrast, keyboard use, screen reader labels on the switch, scan button and sticker | Lighthouse, axe, manual |

**Definition of done for any task:** code reviewed, tests added, works in light and dark, meets the 44 px touch target and contrast rules, no secrets in the repo, and the behavior matches the design spec.

## 13. Risks and Mitigations

| Risk | Likelihood | Impact | Mitigation | Early signal |
| --- | --- | --- | --- | --- |
| Portion estimates are poor | High | Wrong calories | Editable grams, per-user remembered corrections, clear "estimate" label | Large calorie error in the eval set |
| Weak coverage of regional dishes | Medium | Frequent fallbacks | Curated dish table, add dishes from user corrections, easy manual entry | Fallback rate above 25% |
| Cutout quality or speed on older phones | Medium | Ugly or slow sticker | Timeout, rounded-photo fallback, lazy-load the model, optional server fallback | Cutout time above a few seconds |
| AI cost grows faster than expected | Medium | Margin pressure | Resize images, cache by image hash, free-tier quota, cheaper model for the free plan, spend alerts | Cost per active user trending up |
| Nutrition data licensing or quality issues | Low–Medium | Legal or accuracy problems | Check licenses early, attribute sources, sanity-check macros | Mismatched Atwater totals |
| `backdrop-filter` unsupported or slow | Low | Glass looks flat or lags | Solid fallback, no animated blur, test on low-end phones | Frame drops on test devices |
| Scope creep (insights, barcode, social) | High | Delays | Keep to the MVP list; park ideas in the V1.1/V2 backlog | New features appearing before phase 3 ends |
| Users over-trust the numbers | Medium | Health harm for sensitive users | Disclaimer, conservative goal limits, no medical claims | Support or feedback mentions |
| Single-developer bottleneck | Medium | Schedule slips | Weekly demo, cut list from section 11, replan each phase | Two weeks behind plan |

## 14. Success Metrics and How the Plan Measures Them

| PRD metric | Target | Where it is tracked |
| --- | --- | --- |
| First meal logged in first session | 60% or more | PostHog funnel (sign-up → scan → saved) |
| AI result accepted without edit | 65% or more | `user_edited` flag on `meal_items` |
| Fallback to manual entry | 25% or less | Share of `meal_entries` with `source = manual` after a scan attempt |
| Median time to log a meal | 15 seconds or less | Timestamps from upload to save |
| Week-4 retention | 25% or more | PostHog retention |
| Average meals logged per active day | 2.5 or more | Diary queries |
| Photo-to-result p95 latency | Under 6 seconds | Latency logs in the scan endpoint |
| Top-3 recognition accuracy | 85% or more | Evaluation harness |

## 15. Launch Checklist

**Product**

- [ ] Scan, manual entry, diary and goals work end to end in both themes
- [ ] Low-confidence and non-food photo paths show the right messages
- [ ] "Estimates, not medical advice" notice is visible

**Quality**

- [ ] Evaluation targets met (top-3 at least 85%)
- [ ] E2E tests pass in CI; tested on iOS Safari and Android Chrome
- [ ] Accessibility checklist passed

**Security and privacy**

- [ ] RLS verified; images only reachable by signed URLs; EXIF removed
- [ ] Rate limits and daily scan quotas active; AI spend alert set
- [ ] Account deletion removes rows and images; data export works
- [ ] Privacy policy and terms published; dataset attributions included

**Operations**

- [ ] Production environment variables set; database backups on
- [ ] Sentry alerts and PostHog dashboards configured
- [ ] Rollback path known (previous Vercel deployment, migration plan)
- [ ] Feedback link live; beta invite list ready

## 16. After the MVP

| Release | Scope | Rough effort |
| --- | --- | --- |
| **V1.1** (about 4 weeks) | History and trend charts (Recharts), PWA install if deferred, saved meals and quick re-log, pgvector semantic matching, correction-driven improvements to the food table, CSV export, optional guest trial scans | 4 weeks |
| **V2** (to be planned) | Barcode scanning (Open Food Facts), recipe breakdown, wearables sync, premium plan, Python cutout service, optional specialized food-recognition model as a first-pass filter, native wrapper if the PWA is not enough | To be planned |

## 17. Next Steps (this week)

1. Make the decisions in task 0.1 and write them down.
2. Create the repo, accounts and CI (tasks 0.2–0.4).
3. Implement the design tokens and theme switch from the UI design spec (0.5).
4. Start collecting labeled meal photos, including everyday Indian meals (0.6).
5. Sketch the screens that are not designed yet (upload, manual entry, diary, onboarding) so they are ready before their build weeks.
