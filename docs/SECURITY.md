# CalTracker Security Review & Audit (/docs/SECURITY.md)

**Status:** Completed & Signed Off | **Date:** 2026-11-22 | **Owner:** Lead Engineer

---

## 1. Scope & Methodology

This security review audited all components of CalTracker against OWASP Top 10 API Security Risks, data integrity, credential protection, and denial-of-service vulnerabilities.

---

## 2. What Was Checked

1. **Authentication & Authorization:**
   - Every API endpoint (`/api/scan`, `/api/foods`, `/api/entries`, `/api/entries/[id]`, `/api/profile`) verifies session token authenticity.
   - Ownership validation: verified that user ID attached to entries and custom foods originates from verified session tokens, preventing horizontal privilege escalation.
2. **Input Validation & Parameter Tampering:**
   - Audited all Zod schemas (`CustomFoodFormSchema`, `MealItemSaveSchema`, `SaveMealEntrySchema`, `SearchQuerySchema`).
   - Confirmed whether unknown or injected keys are rejected.
3. **Upload Security & File Validation:**
   - Evaluated server-side upload handling: mime-type headers, file extensions, payload sizes, and raw file bytes.
   - Evaluated potential image decompression bombs (large dimension images intended to exhaust server memory).
4. **Data Isolation & Row-Level Security (RLS):**
   - Verified PostgreSQL RLS policies across `meal_entries`, `meal_items`, `foods`, `profiles`, and `scan_usage`.
   - Verified that storage objects are stored in private buckets and accessed strictly via short-lived signed URLs.
5. **Rate Limiting, Quotas, & Cost Controls:**
   - Audited abuse vectors that could lead to runaway vision API bills.
   - Verified enforcement of free scan daily limits and emergency cutoffs.
6. **Secret Leakage & Client Bundles:**
   - Scanned git commit history and source code for API keys.
   - Verified that server-only keys (`GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) are excluded from Next.js client bundles.
7. **HTTP Security Headers & CSP:**
   - Audited response headers for clickjacking, cross-site scripting (XSS), MIME sniffing, and framing.

---

## 3. What Was Fixed

### Fix 1: Binary Magic Byte Validation
- **Risk:** Malicious users uploading executables, HTML, or shell scripts renamed with a `.jpg` or `.png` extension.
- **Fix:** Implemented `validateImageMagicBytes()` in `src/lib/storage/image.ts`. The server inspects the first 12 bytes of uploaded buffers for authentic magic signatures (JPEG `FF D8 FF`, PNG `89 50 4E 47`, WEBP `RIFF...WEBP`, and HEIC `ftyp`). Spoofed files are rejected before image processing.

### Fix 2: Decompression Bomb Mitigation
- **Risk:** Attackers uploading small file-size images with extreme pixel dimensions (e.g. 30,000 × 30,000 px) that cause Sharp to exhaust server RAM during decompression.
- **Fix:** Enforced `metadata.width <= 4096 && metadata.height <= 4096` in `processMealImage()`. Oversized dimensions are aborted immediately.

### Fix 3: Strict Schema Validation (`.strict()`)
- **Risk:** Mass assignment vulnerabilities allowing extra fields (e.g. `role: "admin"`) to pass through unvalidated.
- **Fix:** Chained `.strict()` to `CustomFoodFormSchema`, `MealItemSaveSchema`, and `SaveMealEntrySchema`. Any unmapped property causes immediate 400 validation failure.

### Fix 4: Layered AI Cost Protection & Global Kill Switch
- **Risk:** Spikes in automated scanning or compromised accounts generating high vision model costs.
- **Fix:**
  - Enforced `DAILY_SCAN_LIMIT_FREE` (default: 5) in `POST /api/scan`.
  - Added a hard daily safety ceiling `AI_DAILY_HARD_CAP` (default: 20).
  - Added an emergency global kill switch `AI_SCAN_KILL_SWITCH=true` which immediately pauses AI scanning and routes users to manual meal logging without downtime.

### Fix 5: Hardened HTTP Headers & Content Security Policy
- **Risk:** Cross-site scripting, framing, and clickjacking.
- **Fix:** Added comprehensive security headers in `next.config.ts`:
  - `Content-Security-Policy`: Restricts scripts, workers (`blob:`), styles, connections, and forbids framing (`frame-ancestors 'none'`).
  - `Strict-Transport-Security`: `max-age=63072000; includeSubDomains; preload`
  - `X-Content-Type-Options`: `nosniff`
  - `X-Frame-Options`: `DENY`
  - `Referrer-Policy`: `strict-origin-when-cross-origin`
  - `Permissions-Policy`: `camera=(self), microphone=(), geolocation=()`

### Fix 6: Information Leakage & Error Sanitization
- **Risk:** Database error messages or server stack traces exposed in HTTP responses.
- **Fix:** Sanitized all route handler error catches to return generic messages (`"Failed to analyze meal photo"`, `"Failed to save meal entry"`) while logging operational details server-side only.

---

## 4. Secret Scan Results

- **Git History Scan:** Scanned full repository log for API key patterns. **0 secrets found in git commits.**
- **Client Bundle Isolation:** Confirmed that `GEMINI_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` are only referenced within server-only modules (`src/lib/ai/recognizer.ts`, `src/lib/supabase/server.ts`).
- **Log Verification:** Verified that no base64 image data or API keys are printed in server logs.

---

## 5. Dependency Audit & Residual Items

`npm audit` identified advisories in upstream dependencies with breaking major updates:
1. `postcss <= 8.5.22`: Bundled transitively inside `next@15`. Next.js 16 will resolve this upstream.
2. `vitest <= 4.1.10` / `tinypool`: DevDependency only; used for local test execution, never shipped in production bundle.
3. `zod < 4.6.6`: Recommends upgrade to Zod v4 (breaking API changes across schemas).
4. `sharp <= 0.35.5-rc.1`: Native binary upgrade requires verifying platform prebuilds.

**Recommendation:** Retain current stable package versions for Phase 4; schedule major framework bumps (`next@16`, `zod@4`) post-beta launch.
