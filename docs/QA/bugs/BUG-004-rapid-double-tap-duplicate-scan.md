# BUG-004: Rapid Double-Tap on Scan Submits Duplicate AI Recognition Requests

- **Severity:** High
- **Area:** Scan Flow & Billing Abuse
- **Screen:** Scan Page (`/scan`)
- **Device / Viewport:** Touch devices (iOS Safari, Android Chrome / 390px)

---

## Description
On `/scan`, when a user selects a photo and reaches `step === "preview"`, the "Analyze Photo" button does not immediately disable its pointer events or set a disabled state upon initial tap:
```tsx
<button
  type="button"
  onClick={handleAnalyze}
  className="flex min-h-[52px] w-full items-center justify-center ..."
>
  Analyze Photo
</button>
```
If a mobile user rapidly double-taps the button (e.g., during latency on slow mobile connections), `handleAnalyze` is executed twice in parallel:
1. Two simultaneous image compression and cutout jobs are spawned.
2. Two separate `POST /api/scan` requests are dispatched with the same payload.
3. Both calls trigger Gemini Vision inference on the backend, doubling API costs and consuming 2 daily scan credits from the user's free quota instead of 1.

---

## Steps to Reproduce
1. Open `/scan` on a mobile browser or mobile emulation.
2. Choose a photo from gallery.
3. Double-tap the "Analyze Photo" button rapidly (within 100ms).
4. Monitor the Network tab.

---

## Expected vs Actual
- **Expected:** The button is immediately disabled (`disabled={loading}`) on the first touch event with a debounce guard, preventing duplicate triggers.
- **Actual:** Two POST requests to `/api/scan` fire concurrently, each billed to the user's scan quota and Gemini API usage.

---

## Regression Test
See failing regression test in [`/tests/regression/scan-flow.spec.ts`](file:///tests/regression/scan-flow.spec.ts).
