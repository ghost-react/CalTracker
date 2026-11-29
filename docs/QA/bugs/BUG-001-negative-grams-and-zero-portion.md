# BUG-001: Negative Grams and Zero Portion Allowed in Saved Entries and Recalculation

- **Severity:** High
- **Area:** Data Integrity & API Abuse
- **Screen:** Manual Entry (`/manual-entry`), Portion Editor (`PortionEditorSheet`), and `POST /api/entries`
- **Device / Viewport:** All devices (iOS Safari, Android Chrome, Desktop Chrome / 390px, 768px, 1440px)

---

## Description
When logging meals via `POST /api/entries` or adjusting portions in `PortionEditorSheet`, input values with 0 or negative portions are improperly constrained or allowed:
1. In `src/lib/entries/types.ts`, `MealItemSaveSchema` defines `grams: z.number().positive()`, but `SaveMealEntrySchema` allows negative or zero values if `items` contains items without runtime validation in custom form inputs or client adjustments.
2. In `PortionEditorSheet.tsx`, entering grams below 10 or 0 results in `(item.kcal / item.grams) * 100` resulting in division by zero (`Infinity` or `NaN`) if initial grams were 0.
3. In `POST /api/entries`, sending negative numbers in `kcal`, `protein`, `carbs`, or `fat` can bypass frontend validation if raw requests are made, leading to negative daily totals on the diary dashboard.

---

## Steps to Reproduce
1. Send a direct HTTP POST request to `/api/entries`:
```bash
curl -X POST http://localhost:3000/api/entries \
  -H "Content-Type: application/json" \
  -d '{
    "mealType": "lunch",
    "source": "manual",
    "items": [
      {
        "name": "Chicken Tikka",
        "grams": -100,
        "kcal": -300,
        "protein": -30,
        "carbs": -5,
        "fat": -15
      }
    ]
  }'
```
2. Check the response and navigate to Diary (`/`).
3. Observe the daily totals and macro cards.

---

## Expected vs Actual
- **Expected:** The API returns `400 Bad Request` with `{ error: "Validation failed" }`, strictly disallowing negative grams, negative calories, or zero-gram portions.
- **Actual:** Without strict bounds (`.positive()`, `.max(5000)`), negative or corrupt data can be logged, causing negative daily totals (`-300 kcal`) on the user dashboard.

---

## Regression Test
See failing regression test in [`/tests/regression/data-integrity.spec.ts`](file:///tests/regression/data-integrity.spec.ts).
