# BUG-003: Sign-Up Form Allows Malformed Email Formats Without TLD Validation

- **Severity:** High
- **Area:** Auth & Sessions
- **Screen:** Sign-Up Page (`/(auth)/signup`)
- **Device / Viewport:** All devices (Mobile, Desktop)

---

## Description
In `src/app/(auth)/signup/page.tsx`, the sign-up form validates invite codes, terms acceptance, and the estimates notice, but fails to enforce standard RFC 5322 email formatting before submission:
1. Inputs such as `user@`, `test@local`, or `invalid-email` are accepted by the client handler.
2. If the user triggers sign-up with invalid emails, simulation succeeds or creates corrupted local session entries without server-side verification.
3. No password strength or minimum character length constraint is enforced on the frontend form input (accepts 1 character or blank string if submitted).

---

## Steps to Reproduce
1. Navigate to `http://localhost:3000/signup`.
2. Enter email: `not-an-email` or `bad@`.
3. Enter password: `a`.
4. Enter a valid beta invite code (e.g. `BETA-LAUNCH-2026`).
5. Check both checkboxes: "I agree to Terms & Privacy" and "I understand estimates notice".
6. Click "Create Beta Account".

---

## Expected vs Actual
- **Expected:** Form rejects malformed email with inline error: "Please enter a valid email address (e.g., name@domain.com)" and requires password length >= 8 characters.
- **Actual:** Form displays success message "Beta invite verified! Account created successfully. Redirecting..." with invalid email credentials.

---

## Regression Test
See failing regression test in [`/tests/regression/auth-abuse.spec.ts`](file:///tests/regression/auth-abuse.spec.ts).
