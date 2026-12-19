# 2026-10-07 — Tracking: Refresh action + email-based update history

Per Huy's written spec: every Tracking row (all six carriers, ALL view) gets **Refresh** in Actions (**Edit | Refresh | Delete**). Refresh searches the mailbox for the entry's NAME, records new status emails as a collapsible, newest-first **Updates** history under the row, and moves the record to **Complete** when a new Delivered email is the latest update.

- Inspected first: no refresh/history/note/email-search existed on Tracking. Reused `getGraphClient()` + `/me/messages` `$search` (Standup Pull All pattern), `requireTrackingAccess`, the live `trackingItems` listener — no new collection, listener or rule (history is an `updates` array on the record).
- New `functions/trackingRefresh.js` (pure, testable): search terms, identifier verification, status classifier, dedupe/merge, Firestore transaction. New callable `refreshTrackingItem` in `functions/index.js`.
- Added status `complete` (client + `functions/tracking.js`), Complete summary tile, Excel color.
- Client (`src/app.js`, rebuilt `public/app.js`; CSS in `public/index.html`): Refresh button, history strip/table, per-row feedback.
- Nothing existing was removed; Edit/Delete/ALL/carrier sections/search/selection/Export unchanged (verified).

Full mechanics, rules and limits: [docs/tracking-tab.md](../tracking-tab.md#refresh--email-updates-2026-10-07).
