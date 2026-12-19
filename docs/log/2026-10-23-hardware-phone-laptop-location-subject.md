# 2026-10-23 — Hardware > Phone / Laptop: Location registered from the entries, full-address subject

Per Huy's report on Cubework Email Request > Hardware > Preview Email: the Location on the form wasn't registered, and the subject line needed fixing.

## Cause

Phone and Laptop hide the shared Location card (each entry has its own Location), but `ut()` / `pt()` / `eraHwSave()` still read the hidden `era_location`. The request-level Location in the email came out blank — or held a stale value a previous mode left in the hidden input — and the Request table's Location row was wrong or missing.

## Fix

- `public/index.html`: new `eraHwEntryLocationOverrides(fields)` (next to `eraCollectExtraLocationBodyLines()`). For `phone`/`laptop` it resolves each entry's own Location against `CUBEWORK_LOCATIONS`; the first fills `locationText`/`locationSubjectName`/`locationBodyLine`, further distinct ones become `extraLocationBodyLines` (Location #2…), and every entry gets `locationSubject` (zip-stripped full address). Applied in Preview (`ut()`), Send (`pt()`) and Hardware Save. `eraHwRowsFromObject()` skips `locationSubject` so it never shows in Dashboard > Hardware Submission.
- `functions/emailRequest.js`: new `entrySubjectLocation()`; Phone and Laptop (Cubework) subjects use it instead of `locationWithoutState()`. Subject is now `<full address, state kept> - <Request> - <Title> - <Name>` (e.g. `218 Machlin Ct, Walnut, CA - New Laptop - Property Management - Baby Boo`), superseding the 2026-09-10 street+city-only shape. A free-typed Location passes through as typed.

## Not changed

Laptop > Unis has no per-entry Location field and the shared card stays hidden for it, so it still has no Location input. Printer is unaffected (shared Location is shown there).

## Verified

`node --check functions/emailRequest.js`; `buildEmailRequest` in Node for Phone/Laptop (subject + Request/entry Location rows, extra location). In `static-preview` with a stale hidden `era_location`, the Laptop and Phone payloads carried the entry's catalog-resolved Location. Not exercised against the real callable/Graph.
