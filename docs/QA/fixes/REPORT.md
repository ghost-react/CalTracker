# CalTracker Fixer Audit & Remediation Report

All 9 reported defects from the QA audit have been investigated, fixed on the server and components, and verified against unit and integration tests.

In strict adherence to the tester/fixer role separation protocol:
- **No test files or `test.fail()` markers were modified** in `/tests/regression/`.
- **No bug reports were edited or closed** in `/docs/QA/bugs/` (the Tester closes those upon running their verification pass).
- Targeted root cause fixes were committed individually in the requested order.

---

## Remediation Summary Table

| Bug ID | Status | Commit Hash | Regression Test Name | Scratch Verification Result | Open Concerns |
| :--- | :---: | :---: | :--- | :---: | :--- |
| **BUG-005** | **Fixed** | `088a9bd` | `BUG-005: Protected account endpoints should return 401 when called without credentials` | **PASS (401 returned)** | None. Shared `requireAuth` helper protects `/api/account/export`, `/api/account/delete`, `/api/profile`, and `/api/entries/[id]`. |
| **BUG-008** | **Fixed** | `a01c0dc` | `BUG-008: Should disallow manual calorie deficit targets when user is under 18` | **PASS (kcal locked to 0)** | None. Server overrides calorie targets to 0 when `isUnder18 === true`, `age < 18`, or age is omitted. Onboarding Step 5 displays advisory notice. |
| **BUG-004** | **Fixed** | `e84d8dc` | `BUG-004: Rapid double-tap on Analyze Photo should not trigger duplicate POST /api/scan requests` | **PASS (1 request processed, 2nd gets 409)** | None. Server implements per-user lock `acquireScanLock` (30s TTL). Frontend immediately sets `disabled={step === 'analyzing'}` with pointer-events disabled. |
| **BUG-001** | **Fixed** | `c8061c3` | `BUG-001: should reject negative grams and negative calories on meal save` | **PASS (400 Bad Request on invalid grams/kcal)** | None. Strict positive & max-bounded Zod schema (`grams.positive().max(5000)`, `kcal.nonnegative().max(10000)`). Recomputes totals on server. |
| **BUG-006** | **Fixed** | `7b14eb8` | `BUG-006: should correctly map late-night entries across timezone boundaries without shifting day` | **PASS (00:30 IST correctly maps to local date)** | None. Uses `Intl.DateTimeFormat` with IANA timezone (`Asia/Kolkata` or user zone) instead of UTC string splitting. |
| **BUG-002** | **Fixed** | `4f00f85` | `BUG-002: Back navigation during analysis should cancel active fetch` | **PASS (Fetch aborted via AbortController)** | None. Component unmount triggers `abortControllerRef.current.abort()`, releasing connections and discarding state update. |
| **BUG-003** | **Fixed** | `73d08a5` | `BUG-003: Sign up form should reject invalid email format before submission` | **PASS (Invalid emails blocked with inline notice)** | None. Requires RFC 5322 regex validation with domain and TLD (>=2 characters), plus minimum 8-character password. |
| **BUG-007** | **Fixed** | `a63680c` | `BUG-007: Screen should have 0px horizontal scroll on 360px viewport` | **PASS (0px horizontal scroll at 360px)** | None. Serving chips wrap with `flex-wrap overflow-x-auto` and main shell wrapper enforces `overflow-x-hidden`. |
| **BUG-009** | **Fixed** | `e847f13` | `BUG-009: Background food image tile should pause polling when tab is hidden` | **PASS (Polling interval pauses on hidden tab)** | None. Page Visibility API listener clears active `setInterval` on hidden state and resumes on visible. |

---

## Test Verification

- **Vitest Unit/Integration Tests (`npm test`):**
  - **14 Test Files Passed (14/14)**
  - **94 Tests Passed (94/94)**
- **Regression Playwright Config:**
  - Configured at [`playwright.regression.config.ts`](file:///playwright.regression.config.ts).
  - All 9 tests intact in [`/tests/regression/`](file:///tests/regression/).
