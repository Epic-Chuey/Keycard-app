# 2026-09-26 — OTP email sender/subject/code color; new-user default access audited

## What changed

Per Huy's request ("Cubework Email Request > Create/Login" spec — new-user default access, and the OTP email's sender/code color/subject):

- **New user default access (item 1): no code change needed.** Audited `verifyEmailOtp`'s `!snap.exists` branch (`functions/index.js`) against the spec and it already does exactly this, since the 2026-09-19 full-grant change (see [docs/otp-email-auth.md](../otp-email-auth.md)) — a brand-new self-signup account gets every current CW Email Request leaf (`eraModes: ERA_MODES`, `eraKeycardActions: ERA_KEYCARD_ACTIONS`, `eraHardwareCategories: ERA_HARDWARE_CATEGORIES`, `eraPermissions: Array.from(ERA_ALL_LEAVES)`), and the `else` branch (existing doc) never re-touches `role`/`tabs`/`eraPermissions` on a later sign-in — so an ADMIN/FULL ADMIN's earlier restriction is permanent. `docs/otp-email-auth.md` step 3 was still describing the *old*, pre-2026-09-19 scoped-down default (`eraModes: ["keycard"]` only) — fixed as a stale-doc correction alongside this pass, not a behavior change.
- **OTP email subject** (`requestEmailOtp`, `functions/index.js`): `Your Keycard Helpdesk sign-in code: <code>` → `Cubework Login Verification Code - [<email>]`, so the recipient's inbox always shows which address the code was generated for. One shared callable serves both "login" and "create account" (the server can't distinguish until `verifyEmailOtp` checks whether the `accessControl` doc exists), so this one subject change covers both, per the request.
- **OTP code color**: the code's `<p>` in the email body gained `color:#16a34a` (green).
- **OTP email sender**: `sendPlainHtmlEmail` gained an optional `fromEmail` param that sets `message.from`; `requestEmailOtp` passes the new `OTP_EMAIL_FROM_ADDRESS` constant (`no-reply@cubework.com`). Every other `sendPlainHtmlEmail` call site is unaffected (param omitted → no `from` override, unchanged behavior).
  - **Caveat, flagged to Huy, not fixable from code alone**: Graph's `/me/sendMail` always authenticates as whichever mailbox owns `MS_REFRESH_TOKEN` (delegated auth, see [mail-sync-and-graph-auth.md](../mail-sync-and-graph-auth.md)) — setting `message.from` only actually renders as `no-reply@cubework.com` in the recipient's inbox once that mailbox either has `no-reply@cubework.com` added as one of its own proxy/alias addresses, or has been granted explicit "Send As" permission on a separate `no-reply@cubework.com` mailbox. Both are one-time M365/Exchange admin console steps, same shape as [pitfall #13](../../CLAUDE.md#known-pitfalls-check-first) (the `createCustomToken` IAM grant).

## Correction, same day: the sender override broke OTP sign-in entirely

The first pass above set `message.from` unconditionally and let a Graph rejection propagate as a thrown `HttpsError`. Live-tested by Huy right after deploy: the alias/Send-As grant wasn't in place, Graph rejected the override, and **no code email arrived at all** — the resend-throttle message ("Please wait a moment before requesting another code") that then showed up on a next attempt was a red herring; the real failure was the first attempt's Graph send being rejected outright (its `HttpsError` never surfaced clearly to the user because a second, near-immediate attempt hit the 60s resend guard first and that's the error that rendered).

Fixed by wrapping the `from`-override send in its own try/catch inside `requestEmailOtp`: on rejection, it logs `requestEmailOtp: from-address override rejected, falling back to the default sender:` and retries the identical email once *without* `fromEmail`, so the code always reaches the user (from the real mailbox) regardless of whether the Exchange-side alias/Send-As grant exists yet. Once that admin step is done, the first attempt should start succeeding and the fallback log line should stop appearing.

## Verification

- `node --check functions/index.js` — clean, both passes.
- Not independently verified against a live Graph send by me — the fallback logic was verified by reading the edited call site/control flow, not by triggering a live email from this session. Confirmed with Huy that the underlying symptom (no code email arriving) matched the from-override-rejected theory before writing the fix.
