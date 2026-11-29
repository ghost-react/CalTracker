# BUG-006: Local vs UTC Midnight Date Boundary Partitioning Glitch

- **Severity:** Medium
- **Area:** Data Integrity
- **Screen:** Diary Screen (`/`) and `GET /api/entries?date=YYYY-MM-DD`
- **Device / Viewport:** All devices across non-UTC time zones (e.g., UTC+5:30 IST, UTC-8 PST)

---

## Description
In `src/lib/entries/store.ts`, entries are logged with ISO timestamp (`new Date().toISOString()`), which stores UTC time.
When filtering by date in `getMealEntriesByDate`:
```typescript
const entryDate = entry.loggedAt.split("T")[0];
return entryDate === dateStr;
```
It splits on `"T"`, extracting the **UTC date**, rather than the user's **local timezone date**:
- For a user in India (UTC+5:30) logging a dinner at 11:30 PM on `2026-11-27`:
  - Local Time: `2026-11-27 23:30:00`
  - ISO UTC String: `2026-11-27T18:00:00.000Z` -> matches `2026-11-27`.
- For a user logging dinner at 00:15 AM on `2026-11-28`:
  - Local Time: `2026-11-28 00:15:00`
  - ISO UTC String: `2026-11-27T18:45:00.000Z` -> Date part is `2026-11-27`!
  - The entry erroneously appears on yesterday's diary (`2026-11-27`) instead of today (`2026-11-28`).

---

## Steps to Reproduce
1. In a timezone east of UTC (e.g. Asia/Kolkata UTC+5:30), log an entry between 00:00 and 05:29 AM.
2. Observe the diary page for the current local date.
3. Observe that the entry is missing from today's diary and is logged under the previous calendar day.

---

## Expected vs Actual
- **Expected:** Entries logged at 00:01 AM local time appear under the user's active local day view (`2026-11-28`).
- **Actual:** Direct string splitting on UTC ISO timestamp assigns early morning entries to the previous day.

---

## Regression Test
See failing regression test in [`/tests/regression/data-integrity.spec.ts`](file:///tests/regression/data-integrity.spec.ts).
