# BUG-009: Background Food Image Polling Lacks Backoff and Stale Polling Cleanup

- **Severity:** Medium
- **Area:** Image Generation
- **Screen:** Food Image Tile (`FoodImageTile.tsx`), Search Results (`/manual-entry`)
- **Device / Viewport:** All devices

---

## Description
When a food item has no cached illustration, `FoodImageTile` polls `GET /api/food-image?food=<name>` every 3 seconds up to 60 seconds (`startTimeRef.current`).
However:
1. It does not use exponential backoff (fixed interval polling at 3000ms), sending 20 rapid requests per pending item.
2. If multiple food tiles are in a pending state on a search screen (e.g., 5 items staged), each tile polls concurrently, generating ~100 requests per minute from a single client tab.
3. If the user minimizes the tab or puts the browser in the background, `setInterval` continues firing requests without checking `document.visibilityState === "visible"`, consuming bandwidth and client battery.

---

## Steps to Reproduce
1. Search for a rare food item with no generated image on `/manual-entry`.
2. Inspect the network tab as `FoodImageTile` mounts.
3. Switch tabs for 30 seconds, then switch back.
4. Observe uninterrupted background polling requests.

---

## Expected vs Actual
- **Expected:** Polling pauses when tab is hidden (`visibilitychange`), uses exponential backoff (e.g. 2s, 4s, 8s), and stops upon component unmount.
- **Actual:** Continuous 3-second polling persists even when tab is backgrounded.

---

## Regression Test
See failing regression test in [`/tests/regression/food-image.spec.ts`](file:///tests/regression/food-image.spec.ts).
