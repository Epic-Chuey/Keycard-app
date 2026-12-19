# 2026-10-20 — Welcome / Welcome Back popup with rotating slogans

**What:** after sign-in, a small popup greets the user — "Welcome" (first-time, 10 slogans) or "Welcome Back!" (returning, 11 slogans). Nothing existed before; the sign-in screen's own "Welcome Back" `<h2>` is unrelated and untouched.

**Where:** `src/app.js` (block between `WELCOME-POPUP:BEGIN`/`END`, just above `onAuthStateChanged`; call `showWelcomePopup(user)` right after `appScreen.style.display = "block"`), CSS in a `<style>` block at the end of `<head>` in `public/index.html`. `public/app.js` regenerated via `npm run build`.

**Behavior**
- Shown only from the auth success path (after `getMyRole` resolves, role granted) — never while auth is loading, never on the sign-in screen, no change to login/roles/permissions.
- Once per tab per account: `sessionStorage.welcome_session_uid` (a refresh neither re-pops nor advances rotation). Sign-out removes any open popup.
- Classification: `localStorage.welcome_seen_<uid>` marker (set when the popup is shown) → returning; else Firebase `metadata.lastSignInTime − creationTime > 1h` → returning (account-level history, no schema change); else first. Limitations: cleared storage + brand-new account re-shows "Welcome"; OTP accounts are created at `requestEmailOtp`, hence the generous 1h threshold. No cross-device recognition for a brand-new account beyond that metadata check.
- Rotation: `welcome_first_visit_rotation` / `welcome_returning_visit_rotation` = `{order, pos}`; Fisher–Yates; reshuffle after a full cycle, avoiding the previously shown slogan; invalid/missing/outdated state silently re-initialised; unavailable storage never throws.
- Presentation: theme variables only (dark/light/cubework), fixed-position (no layout shift), 250ms fade + 10px rise, no animation under `prefers-reduced-motion` or `body.no-animations` (staff roles get that class unconditionally — see the `onAuthStateChanged` comment), close button + Escape, `role="dialog"`, non-modal (no backdrop).

**Testing note:** no test framework exists; a throwaway Node script extracted the BEGIN/END block and ran it against fake storage/DOM (cycle permutations, boundary repeats, corruption, persistence, classification, duplicate suppression). Not committed.
