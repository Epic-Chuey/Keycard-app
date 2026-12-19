# Tracking tab

> Part of the [doc map](../CLAUDE.md#documentation-map). Read before touching the Tracking tab (`trackingItems`, `TRACKING_*` / `tracking*` in `src/app.js`, `#trackingView` in `public/index.html`, `functions/tracking.js`).

`TRACKING_APP_KEY = "tracking"`. Sidebar button directly under Issue (`data-app="tracking"`). Incoming-delivery tracker for six carriers: Amazon, LTS, UNIFI, FedEx, UPS, USPS. Same shape as Issue: its own collection, an always-live `onSnapshot` listener (`subscribeToTrackingItems`), writes only through callables. Special-cased via `currentApp === TRACKING_APP_KEY` checks, not in `APPS`.

## Terminology (do not genericize)

The UI never says plain "Location". Fields are **Received Location** (`receivedLocation`: where the package physically arrived) and **For Location** (`forLocation`: where it is intended for). Other exact labels: Tracking, Tracking #, ALL, Edit, Save, Delete, Export.

## Layout

Static shell in `#trackingView`; `buildTrackingSections()` builds seven collapsible sections once: **ALL** (open by default) + one per carrier (collapsed). Header: badge, "`<Company>` — N Entries" (adds "· M matches" while searching), chevron. Only each section's table body / pager / counts re-render afterwards (`renderTrackingSection`), so a section's search input keeps focus while typing. Above the sections: status summary tiles and the "+ New Tracking" create panel (`#trackingCreatePanel`).

- **Page size**: `TRACKING_PAGE_SIZE = 10` in every section (including search results); Previous/Next pager, nothing hidden permanently.
- **ALL table** has a Company column and searches Company too; carrier sections omit the column and search Tracking # / Name / Received Location / For Location.
- **Selection** is one shared `selectedTrackingIds` set across all sections (select in Amazon, it's ticked in ALL). Header checkbox = select/deselect the page currently shown in that section (indeterminate when partial); "Deselect all" clears everything.
- **Edit** converts the row to inputs (`trackingDrafts[id]`, kept across snapshot re-renders; edit fields appear only in the section where Edit was clicked, other sections show "Editing…"). Edit → Save (+ Cancel). ALL's edit row also allows changing Company. Locations use the shared catalog datalist (`populateLocationDatalist`).
- **Delete** = native `confirm()` naming company / Tracking # / name, then `deleteTrackingItem`.
- **Actions** column: **Edit | Refresh | Delete** (Save/Cancel/Delete while editing). Edit/Refresh/Delete/New are hidden for `view` role (`canEdit()`); selection, search and Export stay.
- Under every record a slim **Updates** strip (see "Refresh & email updates" below).

## Column sorting (2026-10-22)

Every data column header (Company in ALL, Tracking #, Name, Received Location, For Location, Status, Date / Time; not Actions) is a button (`data-trk-sort`). Click cycles ascending ▲ → descending ▼ → default order. State is per section (`trackingSectionState[key].sort = {col, dir}`), resets to page 1, and survives snapshots. Natural, case-insensitive compare (`TRACKING_SORT_VALUES` / `trackingSortItems`); blank values always sink to the bottom; Tracking # sorts by the first number, Status by its label, Date / Time by the `YYYY-MM-DDTHH:mm` string. While searching, an active sort overrides the relevance ranking. Export ignores sort (carrier, then newest).

## Fuzzy search (`trackingMatchScore`)

Client-side, per keystroke, no Enter. Every whitespace token must match some field: word-prefix (best), substring anywhere (tracking numbers compared with punctuation/spaces stripped, so middle/end fragments work), or a typo within 1–2 Damerau-Levenshtein edits (tokens ≥ 4 letters; digit strings ≥ 8 tolerate one wrong digit). Results re-rank by score. Search matches the *saved* values, not an in-progress draft, so a row doesn't vanish mid-edit.

## Export

`Export` in any section exports **only** `selectedTrackingIds` (cross-company OK), ordered by carrier then newest. Empty selection → inline message "Select at least one tracking entry to export." and no file. Output `CW_Tracking_<scope>_<YYYY-MM-DD>.xlsx` built with **ExcelJS** (lazy-loaded from cdnjs via `ensureExcelJS()`; SheetJS's free build can't write styles): green title banner, scope/count/generated line, dark header, borders, banded rows, colored status cells, frozen header, autofilter, landscape fit-to-width. Tracking # is written as text. If ExcelJS fails to load it falls back to a plain SheetJS workbook (same columns).

## Data model — `trackingItems/{itemId}`

| Field | Notes |
|---|---|
| `company` | `amazon\|lts\|unifi\|fedex\|ups\|usps` |
| `trackingNumbers` | array, required (1–20 entries, each ≤120 chars, trimmed, de-duplicated). Added 2026-10-21 — see "Multiple Tracking #" below |
| `trackingNumber` | the **first** entry of `trackingNumbers`, kept for older docs/readers. Records created before 2026-10-21 have only this field; the client reads both via `trackingNumbersOf(item)` |
| `name` | required, ≤120 chars |
| `receivedLocation` / `forLocation` | optional free text, usually catalog-matched |
| `status` | `pending\|in_transit\|delivered\|issue\|complete` (New form defaults to `pending`). **Received was removed 2026-10-23**: legacy `received` docs read as `delivered` in the client, `sanitizeTrackingInput` normalizes it, and `scripts/migrate-tracking-received.js` (dry run by default) can rewrite stored docs |
| `dateTime` | optional `YYYY-MM-DDTHH:mm` wall-clock string (no timezone — when a person at a site handled it). New form defaults to now |
| `updates` | array, newest first, written only by Refresh — see below. Edit never touches it (`updateTrackingItem` merges only the sanitized fields) |
| `attachments` | optional (2026-10-26), `[{path,name,contentType,size,uploadedAt,uploadedBy}]`, written only by the attachment callables — see "Attachments" below |
| `lastRefreshedAt`/`lastRefreshedBy` | server-set by Refresh when it changed something |
| `createdAt`/`createdBy`, `updatedAt`/`updatedBy` | server-set |

Validation lives once in `functions/tracking.js` (`sanitizeTrackingInput`), shared by add and update.

## Access / write path

`firestore.rules`: read needs `hasAnyRole() && tabAllowed("tracking")`, `write: if false`. Callables in `functions/index.js`: `addTrackingItem`, `updateTrackingItem`, `deleteTrackingItem` — each calls `requireTrackingAccess` (`requireRole(edit)` **plus** an explicit `tracking` tab grant; owner = unrestricted). `"tracking"` is in `MANAGEABLE_TABS` (client + server) and in the never-implied lists (`ACCESS_TABS_NEVER_IMPLIED` / `MANAGEABLE_TABS_NEVER_IMPLIED`), so it is opt-in: the owner sees it; everyone else needs "Tracking" checked in Manage Access (consistent with the 2026-09-02 no-automatic-access rule).

## Refresh & email updates (2026-10-07)

**Refresh** (per row, every carrier section and ALL) calls `refreshTrackingItem({itemId})` (`requireTrackingAccess`, so edit role + the `tracking` grant). It searches the shared delegated mailbox — same `getGraphClient()` + `/me/messages` `$search` as Standup Pull All, strictly read-only — for the record's **Name**, turns each *status* email into a history entry, and (only then) flips the record's status.

- **Search terms** (`buildSearchTerms` in `functions/trackingRefresh.js`): identifier-looking tokens from NAME (≥1 digit, ≥5 chars: `US6343515`, `112-1234567-1234567`) plus the record's **Tracking #** (≥6 chars) as a second, very specific identifier; a NAME with no identifier falls back to the whole NAME as a phrase; nothing usable → "Add an order number to this entry's Name…". Max 4 queries.
- **Avoiding unrelated mail**: a hit counts only if the identifier actually appears (punctuation-free) in subject/body — `$search` alone is fuzzy. Drafts and the mailbox owner's *own* sent mail are skipped (those are questions/forwards, not carrier updates). A message that mentions the order but carries no recognizable status is ignored.
- **Classification** (`classifyMessage`): subject first, then the first ~700 chars of body; ordered rules → Confirmed, Processing, Shipped, In Transit, Out for Delivery, Delivered, Delivery Attempted, Delayed, Lost in Transit, Returned, Cancelled, Exception. Future/negated phrasing ("will be delivered", "once it ships", "not yet delivered") is blanked before matching so a Shipped email that says "we'll tell you when it's delivered" stays Shipped. Heuristic like the mail parsers — wording a rule doesn't know is simply not recorded.
- **`updates[]` entry**: `{id, at (email received time, ISO), status, note (subject — preview, ≤300 chars), subject, from, webLink, source:"email"}`; capped at 200. `id` = sha1 of the email's `internetMessageId`.
- **No duplicates**: a candidate is dropped when its `id` is already stored **or** the same (status, normalized subject, day) is — so repeated Refresh clicks, a resent email, and two simultaneous Refreshes (the merge runs in a Firestore transaction, `commitTrackingRefresh`) never repeat an entry.
- **Status rule (2026-10-23)**: Refresh moves the record's status from the **newest update, only when that update is newly recorded** (so repeat Refreshes and manual edits aren't overwritten), via `RECORD_STATUS_FOR_UPDATE` in `functions/trackingRefresh.js`: Shipped / In Transit / Out for Delivery → **In Transit**; Delivered → **Delivered**; Delivery Attempted / Delayed (incl. rescheduled) / Exception / Lost / Returned / Cancelled → **Issue**; Confirmed / Processing → history only (record stays Pending). **Complete is manual only** — Refresh never sets or overrides it. A newer email wins over the current status (Issue → Delivered, Delivered → Issue). A new record starts as Pending. The callable returns `newStatus` and `newestUpdateStatus`.
- **Errors**: a Graph failure throws *before* any write ("Unable to refresh tracking information. Please try again.") — status and history untouched.
- **UI**: the strip under each row is collapsed by default: `Updates (4) · Last Update: Delivered — 10/07/2026` (or `Updates (0)`); click to expand a Date/Time · Status · Note table, newest first, with a ↗ link to the source email. Expanded state is per record (`trackingHistOpen`), shared across ALL/carrier sections; it auto-opens when a Refresh finds something. Feedback line in the strip: `Refreshing...` → `Updated — N new updates found.` / `Up to date — No new email updates found.` / `No matching email updates found.` / `<Email status> — Status moved to <In Transit|Delivered|Issue>.` / the error text (success/info lines fade after 20s, errors stay until the next action). History rows carry `data-trk-id` so the existing delegated handlers find the record.
- **Complete** is a status everywhere (dropdowns, summary tile, Excel colors, server `TRACKING_STATUSES`); a person sets it in Edit.
- Tests: pure logic + Graph-failure behavior covered by throwaway Node scripts (not committed); the transaction was exercised against the Firestore emulator; the UI was driven in a harness running the real tracking code. Real Graph search can only be verified deployed.

## Multiple Tracking # (2026-10-21)

One record can carry several Tracking # (e.g. one order shipped in multiple boxes).

- **Server**: `sanitizeTrackingInput` accepts `trackingNumbers` (array) or the legacy `trackingNumber` string, trims/dedupes, max `TRACKING_MAX_NUMBERS = 20`, and writes both `trackingNumbers` and `trackingNumber` (= first). No migration — old docs keep working through `trackingNumbersOf()`.
- **UI**: the New Tracking form and the inline Edit row share `trackingNumberInputsHtml()`: one input per number, ✕ remove (hidden when only one), "+ Add Tracking #". Create state is `trackingNewNumbers`; edit state is `trackingDrafts[id].trackingNumbers`. Handlers key off `data-trk-num` / `data-trk-num-rm` / `data-trk-num-add`. Display cell stacks one number per line.
- **Search**: each number is its own indexed field, so any of them matches (same fuzzy/compact-digit rules).
- **Refresh**: `buildSearchTerms` adds every Tracking # (≥6 chars) after the NAME identifiers; `MAX_SEARCH_TERMS` raised 4 → 8.
- **Export**: numbers joined with newlines in the one Tracking # cell (wrapped; row height grows per number).
- Delete prompt lists all numbers; flash/aria labels show `first (+N more)`.
- Not verified in a live browser/emulator yet — validation and search-term logic checked with Node scripts only.

## Attachments (2026-10-26)

Files can be attached when creating a record (New form) and added/replaced/renamed/removed on any existing record, in view or edit mode. Rules mirror the Issue tab's upload field: **images, PDF, Word (.doc/.docx), Excel (.xls/.xlsx), CSV; 8 MB per file; max 20 per record.**

- **Data**: `trackingItems/{id}.attachments` = `[{path, name, contentType, size, uploadedAt (ISO), uploadedBy}]`. Records created before this have no field and read as `[]` — **no migration is needed**. `updateTrackingItem` merges only the sanitized form fields, so Edit/Save and Refresh never touch `attachments`.
- **Storage**: `trackingAttachments/{itemId}/{timestamp}-{safeName}`. `storage.rules` is `read, write: if false` — unlike the Issue/Roadmap folders clients get **no** direct read, because Storage rules can't see the per-user `tracking` tab grant. Reads go through a callable (the `getRoadmapAttachmentData` pattern: base64 → Blob URL).
- **Callables** (`functions/index.js`, all via `requireTrackingAccess`): `addTrackingAttachment` (also does Replace via `replacePath`; saves the file, then updates the array in a Firestore transaction — on any failure the new file is deleted; the old file is deleted only after the swap commits), `renameTrackingAttachment` (extension is kept), `removeTrackingAttachment`, `getTrackingAttachmentData` (`view` role + grant is enough; the path must be listed on the record). Mutations need edit role + `tracking` grant. `deleteTrackingItem` also deletes the record's whole `trackingAttachments/{id}/` folder.
- **Validation** is in `functions/trackingAttachments.js` (pure; unit-tested): extension allow-list, **canonical content type chosen server-side from the extension** (the client's is ignored), magic-byte check for pdf/png/jpg/gif/xlsx/docx, size and count caps, names cleaned, paths must be inside `trackingAttachments/{itemId}/`. The client (`src/app.js`, `TRACKING_ATTACH_EXTS` / `trackingFileProblem`) runs the same list so errors show before upload; keep the two in step.
- **UI**: the New form has an "Attachments" picker (files are staged, validated on pick, removable ✕, uploaded one at a time after the record exists — a failed file never undoes the record and is named in the flash message). Every record has an **Attachments (N)** strip under its row (above Updates detail): a chip per file (View · ⟳ Replace · ✎ Rename · ✕ Remove, editors only) and **+ Attach**. Uploads/renames/removes persist **immediately**, also while a row is in Edit mode (they are not part of Save/Cancel); progress/errors use the same per-record status line as Refresh. Remove and record-Delete confirm first (`confirm()`).
- **Pop-out viewer** (`#trackingViewer`, body level; `openTrackingViewer`/`closeTrackingViewer`/`syncTrackingViewer`): one shared non-modal `role="dialog"` window, animated open/close (opacity+scale; no animation under `prefers-reduced-motion`), **drag by the title bar** (pointer, or arrow keys with the bar focused; Shift = bigger step) and **resize from the bottom-right grip** (pointer or arrow keys), clamped on screen, position/size remembered for the session, full-screen sheet ≤640px (drag/resize off). Images render in `<img>`, PDFs in an `<iframe>` on a Blob URL; every other type (and images the browser can't draw, e.g. HEIC) shows a "No preview — Download" card. Header: Replace · Rename · Download · Remove · ✕ (Esc also closes; focus returns to the chip). States: loading spinner, error (`role="alert"`) with Try again + Download. The window follows renames/replacements through the live snapshot (`pending`/`replacing` bridge the gap before the snapshot arrives) and closes itself if its file/record is removed or the user leaves the Tracking tab. Blob URLs are cached (8, LRU-ish) and revoked on removal.
- **Tests**: `node scripts/test-tracking-attachments.js` (pure rules, no setup) and `node scripts/test-tracking-attachments-emulator.js` (18 callable checks incl. access control, caps, races, cleanup — needs `firebase emulators:start --only firestore,auth,functions,storage`; local only). The UI was driven in the Browser pane against the emulators: create with files, add during Edit, view image/PDF/docx fallback, replace/rename/remove, reload persistence, drag/resize (pointer + keyboard), error state, mobile layout.
- **Deploy**: `npm run build`, then `firebase deploy --only hosting,functions,storage`. No new secrets/IAM beyond what the app already has; nothing to migrate. Functions emulator on this machine needs `FUNCTIONS_DISCOVERY_TIMEOUT=120` (index.js load exceeds the 10 s default on the OneDrive path).
