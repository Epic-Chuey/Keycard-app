# Keycard Request tab

> Part of the [doc map](../CLAUDE.md#documentation-map). Read before touching `KEYCARD_REQUEST_*` / `keycardRequest*` in `src/app.js`, `#keycardRequestView` in `public/index.html`, or `functions/keycardRequests.js`.

`KEYCARD_REQUEST_APP_KEY = "keycardRequest"` (added 2026-10-22). Sidebar button directly under Tracking. A simple request log: a form (Name, Email, Employee ID, Request Type) above a searchable list. Same shape as Tracking: own collection, always-live `onSnapshot` listener (`subscribeToKeycardRequests`), writes only through callables, special-cased via `currentApp === KEYCARD_REQUEST_APP_KEY` checks (not in `APPS`). **Save only — it sends no email.** (The email-sending Keycard flow is Cubework Email Request > Keycard.)

## Data model — `keycardRequests/{requestId}`

| Field | Notes |
|---|---|
| `name` | required, ≤120 chars |
| `email` | required, lower-cased, format-checked |
| `employeeId` | required, ≤60 chars |
| `requestType` | `new\|replacement\|activate\|deactivate\|troubleshoot` |
| `status` | `pending\|complete`; always `pending` on create, toggled by Mark Complete / Mark Pending |
| `createdAt`/`createdBy`, `updatedAt`/`updatedBy` | server-set |

Validation lives once in `functions/keycardRequests.js` (`sanitizeKeycardRequestInput`); the client repeats the same checks only for instant feedback.

## Access / write path

`firestore.rules`: read needs `hasAnyRole() && tabAllowed("keycardRequest")`, `write: if false`. Callables in `functions/index.js`: `addKeycardRequest`, `setKeycardRequestStatus`, `deleteKeycardRequest`, each behind `requireKeycardRequestAccess` (`requireRole(edit)` plus an explicit `keycardRequest` tab grant; owner = unrestricted). `"keycardRequest"` is in `MANAGEABLE_TABS` (client + server) and both never-implied lists, so it is opt-in per user in Manage Access, like Tracking (2026-09-02 no-automatic-access rule). `view` role sees the list but not the form or the Mark/Delete buttons.

## Not done / not verified

Nothing here has been deployed or driven in a browser — only `node --check`, the build, and a Node test of the sanitizer. Needs `firebase deploy --only hosting,functions,firestore:rules`.
