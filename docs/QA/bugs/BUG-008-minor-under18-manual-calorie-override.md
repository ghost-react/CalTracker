# BUG-008: Calorie Deficit Targets Not Enforced Against Manual Overrides for Users Under 18

- **Severity:** High
- **Area:** Privacy & Nutritional Safety Rules
- **Screen:** Onboarding (`/onboarding`), Profile Goals (`/api/profile`)
- **Device / Viewport:** All platforms

---

## Description
Per PRD Section 4 and Nutritional Safety rules:
*"CalTracker prohibits setting calorie deficit/weight-loss targets for minors under age 18. Food logging is permitted, but calorie restriction targets must remain disabled."*

While `calculateDietaryGoals` sets `targetKcal: 0` and flags `isUnder18: true`:
1. The user can navigate to `/onboarding` step 3 or open `/settings` and manually type a restrictive calorie goal (e.g., `1000 kcal`).
2. `PUT /api/profile` directly accepts `{ kcal: 1000, isUnder18: true }` without checking if `isUnder18 === true` and enforcing `targetKcal === 0`.
3. The diary dashboard displays remaining deficit calorie targets and rings to minors who entered manual overrides.

---

## Steps to Reproduce
1. Perform PUT request to `/api/profile`:
```bash
curl -X PUT http://localhost:3000/api/profile \
  -H "Content-Type: application/json" \
  -d '{
    "isUnder18": true,
    "kcal": 1000,
    "protein": 50,
    "carbs": 100,
    "fat": 30
  }'
```
2. Navigate to Diary (`/`).
3. Check displayed calorie target.

---

## Expected vs Actual
- **Expected:** `PUT /api/profile` returns `400 Bad Request` or resets `kcal: 0` when `isUnder18: true`, preventing calorie deficit tracking for minors.
- **Actual:** Profile accepts the 1000 kcal restrictive target and displays it to the under-18 user.

---

## Regression Test
See failing regression test in [`/tests/regression/privacy-rules.spec.ts`](file:///tests/regression/privacy-rules.spec.ts).
