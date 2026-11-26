# Changelog - CalTracker

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [0.9.0-beta.1] - 2026-11-26

### Added
- **Phase 5 Beta Launch Infrastructure:**
  - **Invite-Only Access Gate:** Created `beta_invites` table with SHA-256 code hashing, 50 cryptographically secure generated invite codes (`scripts/generate-beta-invites.ts`), and verification endpoint `/api/auth/verify-invite`.
  - **In-App User Feedback System:** Added `feedback` database table, `FeedbackModal` component with rating and activity tagging, and `/api/feedback` endpoint.
  - **Persistent Beta Banner:** Added top-level `BetaBanner` displaying beta disclaimer, feedback trigger, and privacy policy across all pages.
  - **Protected Admin Telemetry:** Added `/api/admin/metrics` and responsive `/admin` overview dashboard showing signups, total scans, fallback rate, feedback count, and AI error rates with strict zero-PII guarantees.
  - **Rollback Automation:** Created `supabase/rollback/down_phase5_beta.sql` and operational guide in `/docs/ROLLBACK.md`.
  - **Cross-Device Testing Matrix:** Published `/docs/DEVICE-TEST.md` and `/docs/KNOWN-ISSUES.md`.

- **Reference Images for Typed Entries (Tasks A.1 – A.7):**
  - AI illustration generator utilizing `@google/genai` with `gemini-3.1-flash-image` (Nano Banana 2).
  - Centralized food normalization with regional synonym resolution.
  - Die-cut sticker placeholder tile with 6px white border, -6° tilt, and drop shadow.
  - `GET /api/food-image` with background job processing, caching, and rate limiting.

- **Responsive Multi-Breakpoint Layout:**
  - Mobile-first 390px baseline layout with safe-area insets and raised camera button.
  - 72px slim navigation rail for tablet viewports (640px – 1023px).
  - 240px fixed sidebar and two-column scan layout for desktop viewports ($\ge 1024\text{px}$).

- **Security, Privacy & Hardening (Phase 4):**
  - Binary magic byte image validation preventing spoofed uploads.
  - Sharp decompression bomb mitigations enforcing 4096px bounds.
  - Hardened Content Security Policy, HSTS, and X-Frame-Options headers.
  - Privacy compliance: 24-hour draft cleanup job and full account/data deletion cascade.

### Changed
- Updated signup flow to enforce beta invite codes and explicit legal consent checkboxes.
- Enhanced health check endpoint (`/api/health`) to inspect database, storage, and service configurations.
