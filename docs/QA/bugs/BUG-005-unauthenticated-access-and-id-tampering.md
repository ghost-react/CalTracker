# BUG-005: Unauthenticated and Foreign User ID Access on Account Data Endpoints

- **Severity:** Critical
- **Area:** Security & API Abuse
- **Screen:** API Routes (`/api/profile`, `/api/account/export`, `/api/account/delete`, `/api/entries/[id]`)
- **Device / Viewport:** All platforms / HTTP API

---

## Description
Several data and mutation endpoints do not strictly enforce session token validation or authorization ownership checks when called in development or fallback mode:
1. `GET /api/profile` and `PUT /api/profile`: updates global in-memory state or fallback profile without requiring an `Authorization: Bearer <token>` or active session cookie.
2. `GET /api/account/export`: when no session cookie is provided, falls back to exporting `"guest-user-trial"` without returning `401 Unauthorized`.
3. `DELETE /api/entries/[id]`: deletes meal entries by ID without verifying that the requesting user's `userId` matches the entry's `userId` when called directly.
4. Malformed JSON payloads with unknown or prototype pollution keys (`{"__proto__": ...}`) are not strictly stripped on endpoints lacking strict Zod schemas.

---

## Steps to Reproduce
1. Dispatch an unauthenticated DELETE request to `/api/entries/<entryId>`:
```bash
curl -X DELETE http://localhost:3000/api/entries/entry-12345
```
2. Dispatch an unauthenticated PUT request to `/api/profile`:
```bash
curl -X PUT http://localhost:3000/api/profile \
  -H "Content-Type: application/json" \
  -d '{"kcal": 5000, "isUnder18": false}'
```

---

## Expected vs Actual
- **Expected:** Protected account routes return `401 Unauthorized` with `{ error: "Authentication required" }` whenever session headers or cookies are absent. Cross-user ID mutations return `403 Forbidden`.
- **Actual:** Routes execute against fallback defaults or return `200 OK` / `500 Internal Server Error`, exposing backend state to unauthenticated tampering.

---

## Regression Test
See failing regression test in [`/tests/regression/api-integrity.spec.ts`](file:///tests/regression/api-integrity.spec.ts).
