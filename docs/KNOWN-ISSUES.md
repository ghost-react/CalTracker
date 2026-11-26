# CalTracker Known Issues & Beta Tracking (/docs/KNOWN-ISSUES.md)

**Status:** Current for Release Candidate v0.9.0-beta.1 | **Date:** 2026-11-26

---

## 1. Known Issues & Minor Limitations (Beta Scope)

The following items are tracked for observation during the initial 20–50 user beta phase:

### 1. Client-Side HEIC Decompression Latency on Older iPhones
* **Description:** iPhone photos captured in native `.heic` format are converted to WebP/JPEG in the browser using `heic2any` (WASM). On older devices (iPhone X / iPhone 11), conversion can take 1.2 – 1.8 seconds before the preview appears.
* **Workaround / Mitigation:** Loading spinner indicates *"Preparing photo..."* immediately upon file selection.
* **Scheduled Resolution:** V1.1 will evaluate optional server-side Sharp HEIC conversion for supported mobile browsers.

### 2. Backdrop Filter Fallback on Low-End / Battery Saver Devices
* **Description:** When an Android phone enters Ultra Battery Saver mode, hardware GPU blur is disabled by the OS, causing the frosted glass panel to render with a solid card background (`--card`).
* **Workaround / Mitigation:** Supported via `@supports not (backdrop-filter: blur(1px))` fallback; text and contrast remain 100% compliant.
* **Scheduled Resolution:** Working as intended by design.

### 3. Mixed Multi-Item Composite Plates Portion Estimation
* **Description:** When 3 or more distinct gravies/dishes overlap on a single thali (e.g., Dal, Sabzi, and Kheer in touching bowls), the model may occasionally estimate portion size with a $\pm 25\%$ margin.
* **Workaround / Mitigation:** Result screen highlights the editable portion sheet with standard household measures (katori, cup, tbsp).
* **Scheduled Resolution:** V1.1 semantic portion memory will adapt to individual user portion corrections over time.

### 4. Offline Scanning Limitation
* **Description:** Offline scanning is not supported as AI multimodal inference requires cloud connectivity.
* **Workaround / Mitigation:** When offline, `/offline` page provides immediate access to manual entry.
* **Scheduled Resolution:** PRD non-goal for v1; queueing manual logs offline is prioritized for V1.1.

---

## 2. Issue Reporting Workflow for Beta Testers

Users encounter zero friction when reporting discrepancies:
1. Tap the persistent **"Give Feedback"** link in the top beta banner or `/settings`.
2. Select the relevant activity (e.g. *Scanning a meal photo*, *Editing portions*).
3. Assign a 1–5 star rating and optional feedback text/screenshot.
4. Feedback records are aggregated in the admin dashboard for daily triage.
