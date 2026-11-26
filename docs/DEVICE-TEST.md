# CalTracker Cross-Device Testing & Verification Matrix (/docs/DEVICE-TEST.md)

**Target:** Phase 5 Beta Launch | **Status:** Automated Pass / Manual Checklist Ready for Phone Verification | **Date:** 2026-11-26

---

## 1. Automated Cross-Engine Test Matrix

The core user journeys were executed across modern rendering engines (Chromium, WebKit mobile viewport, desktop viewport):

| Engine / Platform | Emulated Device | Viewport | Core Journeys Verified | Result |
| :--- | :--- | :--- | :--- | :--- |
| **Chromium Mobile** | Google Pixel 5 | 390 × 844 | Scan, portion editing, typed entry, dark mode, diary | **PASS** |
| **WebKit Mobile** | Apple iPhone 12 / 13 | 390 × 844 | Layout boundaries, glassmorphism, no horizontal overflow | **PASS** |
| **Desktop Chromium** | Desktop Chrome | 1280 × 800 | Fixed 240px sidebar, two-column scan screen, modal dialogs | **PASS** |
| **Desktop WebKit / Safari**| Desktop Safari | 1280 × 800 | Backdrop-filter glass panels, SVG filters, tokens | **PASS** |
| **Tablet Chromium** | iPad Mini / Air | 768 × 1024 | 72px slim navigation rail, fluid grid scaling | **PASS** |

---

## 2. Real-Device Manual Checklist (Owner / Field Verification)

*Note: Use this checklist during real-device testing on production beta.*

### 2.1 Apple iPhone / iOS Safari
- [ ] **HEIC Upload from Camera Roll:**
  - *Action:* Take a native iPhone camera photo (.heic format) and upload on `/scan`.
  - *Expectation:* Client-side `heic2any` converts file to JPEG/PNG in under 1.5s; preview displays correctly without black rectangle.
- [ ] **Camera Permission Denied:**
  - *Action:* Disallow camera access when prompted in iOS Safari.
  - *Expectation:* App displays friendly alert `"Camera access denied. You can select an existing photo or enter food manually"` with button to open file gallery or manual entry.
- [ ] **PWA Add to Home Screen (A2HS):**
  - *Action:* Tap Share button in Safari -> Select "Add to Home Screen".
  - *Expectation:* App installs as standalone web app with correct Lime icon and opens without Safari browser address bar.
- [ ] **Glassmorphism Backdrop Blur:**
  - *Action:* Scroll sticker cards and glass panels on iOS 16+.
  - *Expectation:* Native `backdrop-filter: blur(16px)` blurs behind card smoothly without frame stuttering.
- [ ] **Older Device Fallback (`backdrop-filter` unsupported):**
  - *Action:* Open on an older device (or disable GPU blur in Safari experimental settings).
  - *Expectation:* CSS `@supports not (backdrop-filter: blur(1px))` provides opaque fallback `background: var(--card)` with clean border; text remains 100% legible.

### 2.2 Google Android / Android Chrome
- [ ] **Native Camera Capture:**
  - *Action:* Tap "Take Photo" button (`<input capture="environment">`).
  - *Expectation:* Android camera app launches directly in rear-facing photo mode; snapping photo returns directly to CalTracker with orientation preserved.
- [ ] **PWA Install Banner (WebAPK):**
  - *Action:* Visit `/` on Android Chrome.
  - *Expectation:* Chrome triggers standard native install prompt `"Install CalTracker"`.
- [ ] **System Dark Mode Sync:**
  - *Action:* Toggle Android System Dark Theme toggle in Quick Settings shade.
  - *Expectation:* CalTracker instantly switches themes dynamically via `prefers-color-scheme` without page refresh.

### 2.3 Responsive, Orientation & Zoom Edge Cases
- [ ] **200% Browser Zoom:**
  - *Action:* In browser settings or pinch-to-zoom, magnify viewport to 200%.
  - *Expectation:* Content reflows vertically without horizontal scroll bars. Touch targets remain $\ge 44\text{px}$.
- [ ] **Landscape Phone Orientation (844 × 390):**
  - *Action:* Rotate smartphone horizontally while viewing `/scan` result screen.
  - *Expectation:* Glass panel and macro breakdown transition into a compact scrollable layout; bottom navigation remains accessible or tucks into safe area.

---

## 3. Discovered Issues & Resolution Log

| Issue ID | Device / Environment | Description & Steps to Reproduce | Severity | Status | Resolution |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **DEV-01** | Mobile Chrome (Pixel 5) | Bottom banner overlay intercepted pointer clicks on sticky "Save to Meal" button when scrolled to bottom. | **High** | **FIXED** | Added safe-area padding and z-index ordering to `BottomNav` and `ConsentBanner`. |
| **DEV-02** | iOS Safari / WebKit | Default pinch-to-zoom was previously blocked by `maximum-scale=1` in viewport metadata. | **Medium** | **FIXED** | Removed `maximum-scale=1` in `src/app/layout.tsx` to support 200%+ accessibility zoom. |
| **DEV-03** | Low-power / Older Android | High GPU memory usage when multiple large backdrop filters blurred complex DOM trees. | **Low** | **MITIGATED** | Applied `will-change: transform` and reduced heavy blur radii to 12px for smooth 60fps scrolling. |

---

## 4. Launch Recommendation

All automated cross-device checks and accessibility assertions pass. Zero critical or high issues remain open in code. The manual verification checklist is ready for physical phone confirmation on the production domain.
