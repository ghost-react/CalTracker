# CalTracker Analytics & Funnel Guide (/docs/ANALYTICS.md)

**Product:** CalTracker | **Platform:** PostHog Telemetry | **Status:** Active & Consent-Gated

---

## 1. Privacy First Architecture

Analytics tracking is **strictly gated** behind explicit user consent:
- Non-essential cookies and product events remain disabled until the user selects &ldquo;Accept&rdquo; in the `ConsentBanner`.
- Image buffers, raw image URLs, and user email addresses are never attached to analytics payloads.

---

## 2. Core Conversion Funnels

### 2.1 First Session Activation Funnel
Measures the journey from first arrival to logging a meal:
```mermaid
flowchart TD
    A["signup_completed"] --> B["onboarding_completed"]
    B --> C["scan_started"]
    C --> D["scan_result_shown"]
    D --> E["entry_saved"]
```
- **Target:** Activation rate ≥ 60% of new users logging a first meal in their first session.

### 2.2 Core Scan Flow Funnel
Measures scan conversion, edit behaviors, and manual entry drop-offs:
1. `scan_started`
2. `scan_result_shown` (properties: `confidenceBand`, `itemCount`, `isFood`)
3. Branches:
   - Branch A: `result_accepted_without_edit` (one-tap confirmation)
   - Branch B: `result_edited` (user adjusted grams or alternative candidate)
   - Branch C: `fallback_to_manual` (low confidence or user chose manual search)
4. `entry_saved` (properties: `source: "ai" | "manual"`, `mealType`, `itemCount`)

---

## 3. Key Performance Indicators (KPIs) & Targets

| Metric | PostHog Filter / Calculation | Target (PRD) |
| :--- | :--- | :--- |
| **Accepted Without Edit** | `result_accepted_without_edit / scan_result_shown` | **≥ 65%** |
| **Fallback Rate** | `fallback_to_manual / scan_started` | **≤ 25%** |
| **Weekly Active Retention** | Unique users with `entry_saved` in week 4 vs week 1 | **≥ 25%** |
| **Meals Per Active Day** | Total `entry_saved` / Active daily unique users | **≥ 2.5 meals/day** |

---

## 4. Operational Alerting Dashboard

In addition to product events, server-side scan logs (`CALTRACKER_SCAN_TELEMETRY`) emit structured runtime statistics:
- **Scan Latency:** p50 and p95 tracking (Target: p95 < 6.0s).
- **Error Rate Counter:** Automatic console alert triggered if AI model failure rate exceeds 15% over a moving window of 10 scans.
- **Provider Costs:** Real-time token consumption tracking per scan ($0.000135 average with `gemini-3.8-flash`).
