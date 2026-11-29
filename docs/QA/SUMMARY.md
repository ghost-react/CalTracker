# CalTracker Beta QA Audit Summary

This document summarizes the comprehensive QA vulnerability, boundary, and stress testing conducted against **CalTracker v0.9.0-beta.1** across all 7 evaluation scopes defined in the QA audit specification.

Per QA instructions, **no application code was modified**. All identified vulnerabilities have been documented with reproduction steps, expected vs. actual behavior, severity ratings, and matching regression tests marked with `test.fail()` in `/tests/regression/`.

---

## 1. Defect Counts by Severity

| Severity | Count | Defect Identifiers |
| :--- | :---: | :--- |
| **Critical** | **1** | [BUG-005](file:///docs/QA/bugs/BUG-005-unauthenticated-access-and-id-tampering.md) |
| **High** | **4** | [BUG-001](file:///docs/QA/bugs/BUG-001-negative-grams-and-zero-portion.md), [BUG-003](file:///docs/QA/bugs/BUG-003-signup-malformed-email-validation.md), [BUG-004](file:///docs/QA/bugs/BUG-004-rapid-double-tap-duplicate-scan.md), [BUG-008](file:///docs/QA/bugs/BUG-008-minor-under18-manual-calorie-override.md) |
| **Medium** | **3** | [BUG-002](file:///docs/QA/bugs/BUG-002-back-navigation-in-flight-scan-leak.md), [BUG-006](file:///docs/QA/bugs/BUG-006-midnight-timezone-boundary-shift.md), [BUG-009](file:///docs/QA/bugs/BUG-009-food-image-polling-backoff.md) |
| **Low** | **1** | [BUG-007](file:///docs/QA/bugs/BUG-007-viewport-360px-horizontal-overflow.md) |
| **Total** | **9** | |

---

## 2. Top Five Launch Risks

### Risk 1: Unauthenticated Endpoint Access & In-Memory Fallback State Tampering (BUG-005)
- **Impact:** Critical.
- **Details:** When `/api/profile`, `/api/account/export`, or `/api/entries/[id]` are accessed without active Supabase session tokens, the endpoints fall back to operating on shared local mock states or guest accounts rather than immediately rejecting requests with `401 Unauthorized`. In a multi-user environment, unauthenticated attackers can mutate user profiles, export guest data, or delete meal entries.

### Risk 2: Minors Under 18 Setting Unsafe Calorie Deficits via Manual Override (BUG-008)
- **Impact:** High (Nutritional Safety & Legal Compliance).
- **Details:** Although `calculateDietaryGoals` flags `isUnder18: true` and sets automated targets to 0, `PUT /api/profile` does not enforce this constraint. A minor can manually input an extreme 1,000 kcal deficit target, violating PRD safety rules and exposing the platform to regulatory liability.

### Risk 3: Double-Tap Scan Race Condition Draining Gemini API Budgets (BUG-004)
- **Impact:** High (Cost & Rate Limiting).
- **Details:** The "Analyze Photo" button on `/scan` lacks immediate debounce or disabling on touch. Rapid double-taps fire duplicate concurrent calls to `/api/scan`, triggering two parallel Gemini Vision API calls for a single user action and double-counting the user's daily free scan quota.

### Risk 4: Negative Grams and Corrupt Data Logging on Diary (BUG-001)
- **Impact:** High (Data Integrity).
- **Details:** While the UI offers slider controls, direct POST requests to `/api/entries` accept negative numbers in nutritional fields. This corrupts daily aggregate totals (displaying negative calories or negative macros) and can trigger `NaN` or `Infinity` errors in portion calculations.

### Risk 5: Timezone Midnight Glitch Erroneously Shifting Meals to Yesterday (BUG-006)
- **Impact:** Medium (User Experience & Retention).
- **Details:** Date partitioning in `getMealEntriesByDate` splits ISO timestamps on `"T"`, taking UTC dates. For users logging late-night snacks or early morning meals in timezones east of UTC (e.g. UTC+5:30), entries logged after midnight local time are filed under the previous calendar day.

---

## 3. What Could Not Be Tested

1. **Hardware Camera Sensor & Flash Control on Physical Devices:**
   - Physical camera lens switching (wide-angle vs. ultra-wide) and hardware flash triggers cannot be tested in simulated headless browser environments.
2. **Third-Party Biometric Auth (FaceID / TouchID / Passkeys):**
   - WebAuthn and Apple FaceID hardware prompts require physical device hardware interactions.
3. **High-Concurrency Database Saturation (1,000+ Concurrent Multi-Tenant DB Connections):**
   - Stress testing was performed with in-memory and local mock Supabase environments. Live PostgreSQL connection pooler (Supavisor) limits under 1,000 concurrent writes require dedicated load testing infrastructure.
4. **Production Google OAuth Consent Screen Mid-Flow Dropoff:**
   - Real Google OAuth authentication redirections require live Google Cloud Client IDs and physical user interaction with accounts.google.com.

---

## 4. Recommended Next Testing Steps (Phase 6 QA Roadmap)

1. **Apply Hard Fixes in Application Code:**
   - Add strict Zod bounds (`.nonnegative()`, `.positive()`, `.max()`) on `/api/entries`.
   - Add strict `isUnder18` validation in `PUT /api/profile` rejecting `kcal > 0`.
   - Add debounce and pointer-event disablement on the "Analyze Photo" button.
   - Enforce `401 Unauthorized` responses on all `/api/account/*` and `/api/profile` routes when unauthenticated.
2. **Run Cross-Device Test Suite on Physical Test Matrix:**
   - Test HEIC uploads directly from physical iPhone 12/13/14/15/16 models running iOS 17+.
   - Test camera permissions denial and recovery on Android 14+ Chrome.
3. **Verify Regression Suite Passing Status:**
   - Run `npx playwright test tests/regression/` once application patches are implemented and remove `test.fail()` markers.
4. **Execute 24-Hour Sustained Memory Leak Profiling:**
   - Verify long-lived single-page application (SPA) sessions under continuous food-image generation polling.
