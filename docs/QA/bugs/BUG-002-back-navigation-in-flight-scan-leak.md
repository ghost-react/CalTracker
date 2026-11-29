# BUG-002: In-Flight Photo Analysis Not Cancelled on Back Navigation

- **Severity:** Medium
- **Area:** Scan Flow & Resource Leak
- **Screen:** Scan Page (`/scan`)
- **Device / Viewport:** Mobile devices (iOS Safari, Android Chrome / 390px, 360px)

---

## Description
When a user selects/snaps a photo on `/scan` and clicks "Analyze Photo", the frontend initiates two concurrent asynchronous tasks (`compressMealPhoto` + `generateStickerCutout` and `fetch('/api/scan', { method: 'POST', body: formData })`). 

If the user taps the browser back button or navigates away while the loading screen displays (`step === "analyzing"`):
1. The pending HTTP request to `/api/scan` is not aborted (`AbortController` is absent).
2. The Gemini Vision API inference and Supabase storage upload complete in the background on the server, consuming paid AI API inference quota and storage space for a discarded scan.
3. The promise resolution attempts to update unmounted component state, throwing React memory leak warnings in console.

---

## Steps to Reproduce
1. Navigate to `/scan` on mobile viewport (390px).
2. Choose a food photo (~5 MB).
3. Click "Analyze Photo".
4. While the skeleton spinner displays "Detecting food & portion sizes...", immediately click browser Back button or Home icon.
5. Inspect server logs and network activity.

---

## Expected vs Actual
- **Expected:** In-flight network request is immediately cancelled using `AbortController.abort()`, releasing connection resources and avoiding orphaned processing.
- **Actual:** Analysis request proceeds to completion on backend, consuming paid API credit and writing orphaned storage images.

---

## Regression Test
See failing regression test in [`/tests/regression/scan-flow.spec.ts`](file:///tests/regression/scan-flow.spec.ts).
