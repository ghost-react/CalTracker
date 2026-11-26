# CalTracker Production Rollback Plan (/docs/ROLLBACK.md)

**Status:** Signed Off | **Environment:** Production & Staging | **Owner:** Lead Engineer

---

## 1. Overview & Trigger Conditions

A rollback is executed immediately if:
1. **Critical Data Integrity Issue:** Unhandled corruption in nutrition calculations or meal entries.
2. **Security or Privacy Breach:** Exposure of user data, unauthorized RLS bypass, or API key leak.
3. **Severe Operational Downtime:** High error rate (>10% HTTP 500s) persisting for >5 minutes post-deploy.
4. **Runaway Cost Spike:** Excessive third-party vision/image API errors or spend threshold alerts.

---

## 2. Web Application Rollback (Vercel)

Vercel maintains immutable build deployments per pull request and release:
1. Open the [Vercel Dashboard](https://vercel.com) -> CalTracker Project -> **Deployments**.
2. Identify the last known stable deployment (e.g. tag `v0.9.0-beta.1`).
3. Click the three dots (`...`) next to the stable deployment -> Select **Instant Rollback**.
4. Traffic routes to the previous build in under **5 seconds** without rebuild time.

---

## 3. Database Migration Rollback (Supabase / PostgreSQL)

Database rollbacks require applying the corresponding down-migration script using the Supabase CLI or direct SQL console with `service_role` credentials:

### Phase 5 Rollback (`down_phase5_beta.sql`):
```bash
# Apply down migration via Supabase CLI
supabase db execute --file supabase/rollback/down_phase5_beta.sql
```
Or execute SQL in the Supabase Dashboard SQL Editor:
```sql
drop table if exists feedback cascade;
drop table if exists beta_invites cascade;
```

### Reference Images Rollback (`20261122000000_food_images.sql`):
```sql
drop table if exists food_images cascade;
```

---

## 4. Emergency Kill Switches (Zero-Deploy Mitigations)

Before initiating a full rollback, consider toggling the environment kill switches in Vercel settings:
1. **Emergency AI Vision Halt:** Set `AI_SCAN_KILL_SWITCH=true` in Vercel Environment Variables.
   * *Effect:* Disables camera AI calls and seamlessly routes users to manual database search.
2. **Emergency AI Image Illustration Halt:** Set `IMAGE_GEN_ENABLED=false`.
   * *Effect:* Replaces AI image generation with immediate static placeholder tiles; diary logging continues unimpeded.
3. **Tighten Daily Quotas:** Lower `DAILY_SCAN_LIMIT_FREE` (e.g. from 5 to 2) or `AI_DAILY_HARD_CAP` to stop unexpected traffic surges.

---

## 5. Post-Rollback Checklist

1. [ ] Confirm `/api/health` returns HTTP 200 `{ status: "healthy" }`.
2. [ ] Check Sentry for cessation of critical errors.
3. [ ] Verify that active sessions remain valid and auth cookie rotation did not disrupt users.
4. [ ] Notify engineering lead and draft a post-mortem within 24 hours.
