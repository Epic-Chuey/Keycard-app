# Standup tab

> Part of the [keycard-app documentation map](../CLAUDE.md#documentation-map). Read this before touching the Standup tab, `standupSaves`/`standupLocationCatalog`, or anything with a `standup*` prefix in `app.js`/`functions/index.js`.

Single-user daily-standup workflow for Huy only (not multi-user like the mail dashboards). Full step-by-step rules are also kept in sync in `C:\Users\hunguyen\OneDrive - CubeWork\Claude\CW_EPIC_SKILLS\Standup\STANDUP_PROJECT_README.md` — update that file too when changing behavior here.

> **2026-09-11: `STANDUP_PROJECT_README.md` is currently stale relative to this file.** The redesign below (Pull All, default category labels, category filter, ticket-number detection, 4-line row layout, `conversationMessages` persistence) was applied here but not yet mirrored into that README — flagged rather than silently left out of sync; sync it by hand next time that file is touched.

Three steps under `#standupWorkflowNav` (`data-step` = `pull`/`report`/`saved`). All state is client-side except step 3 (Firestore-backed).

### Visual redesign (2026-09-11)

Card/section/spacing styling for all three steps was reworked to match CW Email Request's existing `.era-card` convention (`background: var(--surface)`, `1px solid var(--era-border)`, `12px` radius, `18px` padding) under new `.standup-card`/`.standup-section-title`/`.standup-filter-chip`-prefixed classes in `public/index.html`, so Email Request's own styling is untouched. No text that carries real information (labels, subjects, categories, ticket numbers) uses low-contrast grey — grey is reserved for genuinely secondary metadata like timestamps.

## Step 1: Pull

- Button `#standupPullBtn` (label "Pull") → `pullStandupEmailsWithSummaryFn` → `pullStandupEmailsWithSummary` (`functions/index.js`, `requireRole` "view", 300s timeout). This is the **only** pull action — the older plain `pullStandupEmailsFn`/`pullStandupEmails` (no thread-summary) is still defined server-side but unused/unwired, kept only in case needed again.
- Searches **Sent Items only**: `STANDUP_SOURCE_FOLDER_PATH = "/me/mailFolders/sentitems/messages"`. Converts the picked PT day(s) to a UTC range, paginates, then runs one supplemental free-text search as a safety net.
- Per result, `fetchConversationRootMessage` (try/catch, so one bad lookup can't crash the whole Pull) fetches the thread's original request by `conversationId`, since a sent reply's own body is often just "Thanks" + signature.
- `fetchConversationMessages` also fetches the full thread (`/me/messages` filtered by `conversationId`, **not** scoped to Sent Items — replies live in Inbox), up to `STANDUP_CONVERSATION_MAX_MESSAGES` (500) messages, and `summarizeConversation()` (Vertex AI, same wiring as `summarizeStandupEntries`, fails closed to `null` per thread on error) produces a `threadSummary` (1-2 sentences, ~30 words, request + status, no bare names — see AI section below). `STANDUP_CONVERSATION_SUMMARY_MAX_CHARS` (8000) is a defensive response cap, not a target length.
  - **Gotcha:** never combine `.orderby("receivedDateTime asc")` with `.filter(conversationId eq '...')` against `/me/messages` — Graph 400s every time (`InefficientFilter`). Both functions sort client-side by `receivedDateTime` instead (`fetchConversationRootMessage` pulls up to 25 unsorted candidates and picks the earliest).
- Both the date-filter `$search` call and the conversation lookups require the `ConsistencyLevel: eventual` header, or Graph returns empty/errors.
- `dedupeStandupMessagesBySubject()` collapses primary+supplemental results to one message per normalized subject before seeding the checklist — applied **per queued date**, not across a multi-day pull (same subject on two different days = two separate tasks).
- **2026-09-29:** each seeded row also carries `subject` (original, since `text` is hand-editable), `conversationId`, `sourceMessageId`, `senderEmail` (identifiers for Transfer to Issue's Issue-matching and for the learning rules), plus `autoTags`/`autoSource`/`learnedRuleId` (what the app auto-selected and why). Category auto-selection now goes through `standupAutoSelectCategories()`: a confident **learned** rule wins, else the keyword rules below — see [Learned categories](#learned-categories-2026-09-29). Right after the rows render, `standupRefreshIssueLinks()` asks the server which rows already belong to an Issue (see [Transfer to Issue from Pull](#transfer-to-issue-from-pull-2026-09-29)).
- Seeds `standupChecklistItems`, rendered inline via `renderStandupChecklist()` (sorted by tag — alphabetical, see [Tag ordering](#tag-ordering)). Each row: collapsed "View request"/"View original request" toggle (full original text) + checkbox/tag-dropdown/📍-location-`<select>`/remove controls.
- `guessStandupTag()` prefers `threadSummary` over subject/original-request body when auto-tagging.
- Rows with a `threadSummary` key (even if `null`) show it in an always-visible, editable `<textarea class="standup-task-summary">` (editing writes `item.threadSummary`, empty → `null`). `hasSummarySlot` = `Object.prototype.hasOwnProperty.call(item, "threadSummary")` distinguishes Pull-sourced rows from manually-added ones.
- Secondary sort key within each tag group: `effectiveEntryLocation(item)` (same-location items adjacent; unresolved sort last).
- **Requester name**: `standupRequesterName(item)` reads `item.requesterName` first (present after Load-from-Saved), else derives from `item.initial.senderName`; returns `null` (no prefix) for a self-started thread, a manual task, or `STANDUP_OWN_EMAIL`. If Graph's `sender.emailAddress.name` is missing/just the address, `standupNameFromEmail()` (`app.js`) / `nameFromEmail()` (`functions/index.js`, kept in sync by hand) infer "Firstname Lastname" from a `firstname.lastname@` local-part; a denylist (`noreply`, `info`, `support`, `admin`, ...) yields no name; a local-part with no separator is just title-cased as one word. `functions/index.js`'s `senderDisplayName(senderName, senderEmail)` wraps the same logic for `summarizeConversation` (which resolves the root sender itself, `messages[0]` after chronological sort, checked against `OWNER_EMAIL`).

### Multi-day pull

- `#standupDateInput` only stages one day via **"+ Add day"** (`#standupAddDateBtn`) → pushed onto `standupSelectedDates` (sorted, deduped) → rendered as removable `.standup-date-chip` pills in `#standupDateChips` (`renderStandupDateChips()`). `ensureStandupDateDefault()` only pre-fills today's date in the input; it does **not** auto-queue it.
- **"+ Add range"**: `#standupRangeFromInput`/`#standupRangeToInput` + `#standupAddRangeBtn`. Validates `from <= to`, walks days via `enumerateStandupDateRange(fromIso, toIso)` (UTC-noon arithmetic, avoids DST skip/dup), then calls `addStandupSelectedDate()` per day. Capped at `STANDUP_ADD_RANGE_MAX_DAYS` (31) per click (typo guard, not silent truncation — status line prompts a second click for more).
- `#standupPullBtn` requires a non-empty queue ("Add a target day first."), then calls `pullStandupEmailsWithSummaryFn({ date })` once per queued date sequentially (Graph has no multi-day filter), tagging each result with `pulledDate`. Item ids become `msg-<pulledDate>-<msgId>` to stay unique across days. `renderStandupChecklist()` shows a blue `pulledDate` badge per row only when `standupLastPulledDates.length > 1`.
- `standupLastPulledDate` (singular) = latest pulled day; unchanged as what `standupTargetDate()`, `saveStandupReport`'s `date` key, `standupReportFilename()`, `standupEmailSubject()`, and `buildStandupReportHtml()`'s default `dateStr` all read. `standupLastPulledDates` (array) = every day in the latest pull. `standupDateOrRangeLabel(dateStr)`/`standupFilenameStampOrRange(dateStr)` render a span (e.g. "08/05/2026 – 08/07/2026") instead of one date, only when `dateStr === standupLastPulledDate` and >1 day was pulled; used in the report header/subject/filename only — **not** threaded into Excel export or any Saved-tab call site (those always key off one explicit date).
- "Load into Checklist" resets `standupSelectedDates`/`standupLastPulledDates` to `[save.date]`.
- `#standupPullBtn` styled `background: #2563eb` / hover `#1d4ed8` (distinct from the default brand-green primary buttons).

### "Pull All" (mailbox-wide pull, 2026-09-11)

- `#standupPullAllBtn` sits next to `#standupPullBtn` and shares the exact same date-queue UI (`standupSelectedDates` chips/range picker — no second date picker was built). Both buttons now run through one shared `standupRunPull(buttonEl, pullFn, pullSourceTag)` pipeline in `app.js`; `#standupPullBtn` calls it with `pullStandupEmailsWithSummaryFn`, `#standupPullAllBtn` with the new `pullStandupMailboxAllFn` (`pullSourceTag: "mailboxAll"`). Same dedupe/tagging/seeding logic either way — only the server call and the resulting id/badge differ.
- Server side: `pullStandupMailboxAll` (`functions/index.js`, `requireRole` "view", 300s timeout) is a **full-mailbox** Graph search — deliberately *not* scoped to `STANDUP_SOURCE_FOLDER_PATH`/Sent Items. `fetchMailboxSearchInRange()` runs `/me/messages` `.search("received:<date>..<date>")` (`ConsistencyLevel: eventual`, paginated, capped at `STANDUP_MAILBOX_ALL_MAX_MESSAGES` = 400), then trims client-side to the exact UTC range since the search's own date KQL is day-granularity only — same defensive trim `searchSupplementalMessages` already does for the regular Pull.
- Strictly read-only: only `.get()` calls against the mailbox, never PATCH/DELETE/move/send. Results can come from any folder (Inbox, Sent Items, etc.) — `toStandupMessage()`/`fetchConversationRootMessage()`/`fetchConversationMessages()` already treat sender/subject/conversationId generically (no assumption the sender is Huy), so received-by-Huy mail tags/summarizes the same as a sent reply would.
- Rows pulled this way carry a small "source: mailbox" badge in the checklist (`renderStandupChecklist()`) so they're visually distinguishable from a normal Sent-Items Pull, but otherwise flow through the identical `standupChecklistItems` shape/id scheme (`msg-<pulledDate>-<msgId>`) — every downstream feature (tag, location, conversation toggle, Report, Save) works unmodified.
- Does not return `supplemental` (there's no separate supplemental search to run against a full-mailbox search — the response shape still includes an empty `supplemental: []` for parity with `pullStandupEmailsWithSummary`'s return shape).

## Step 2: Report

Two sections, generated on "Generate" click; every export/save action first calls `standupRefreshReportIfGenerated()` to rebuild from the live checklist/intro (so edits after Generate are never stale).

### Section 1 — "Summary for Kuan Goh"

- `buildStandupReportHtml()`'s boss-summary block, split so a textarea edit can never corrupt the structured part:
  - **Intro** — plain text, `standupSummaryIntroText` bound to `#standupSummaryInput`, reseeded only on Generate. Built by `buildStandupSummaryIntroText(items, whenLabel)` = **only** the Cali/Outside-Cali location breakdown — no lead sentence, no per-tag listing.
  - **Detail** — fixed, always-live colored per-tag breakdown via `buildStandupSummaryDetailSectionsHtml(items)`, never freeform-edited. Grouped alphabetically (see [Tag ordering](#tag-ordering); historically a distinct "Section-1-only" exception via `standupTagGroupsAlphabetical()`, now just an alias for `standupTagGroups()`).
- **Location breakdown**: `standupBuildLocationBreakdown(items)` buckets included items into Cali/Outside-Cali via `standupDetectLocationState()` against `window.CUBEWORK_LOCATIONS` (see [location-catalog.md](location-catalog.md)) — matches only when a street-number token AND ≥1 other token overlap (avoids false positives). `detectEntryLocationEntry()`/`detectEntryLocationLabel()` resolve the specific matched location; `groupItemsByLocation()` (shared with Daily To-Do) nests tasks under that location within the Cali/Outside-Cali buckets. Non-matches are omitted from the breakdown but still shown in the tag sections.
  - Manual override: every row has a 📍 `<select class="standup-task-location">` (`locationOverrideOptionsHtml()`/`allLocationCatalogLabels()`). `effectiveEntryLocation(item)` reads `item.locationOverride` first, else auto-detection; persisted via `saveStandupReport` alongside `text`/`tag`/`included`.
  - **Location-candidate prompts**: `standupLocationCandidates(items)` (runs every Generate) flags included, address-like (2+-digit token), unmatched items; `renderStandupLocationCandidates()` shows a per-item "+ California"/"+ Outside CA"/"Not a location" prompt with an editable label input (must be trimmed to the clean address — passing the raw ticket text caused self-matching bugs historically). Confirming calls `addStandupLocationFn` → `addStandupLocation` (`requireRole` "edit") → writes `standupLocationCatalog` collection (`allow write: if false` in `firestore.rules`); client also updates `allStandupCustomLocations`/`standupRebuildLocationIndex()` immediately (doesn't wait on `onSnapshot`). A manual 📍 pick also removes a row from this prompt.
  - "Manage saved locations" `<details id="standupLocationCatalogList">` lists catalog entries with per-row Delete → `deleteStandupLocationFn` → `deleteStandupLocation` (same role tier), plain delete-by-id. `window.CUBEWORK_LOCATIONS` (`public/locations.js`) is static and not listed/deletable here. `standupLocationCatalog` is the **only** way the address catalog grows without a deploy; `standupRebuildLocationIndex()` merges both sources into `STANDUP_LOCATION_INDEX` on every custom-catalog change.
- **Bullet text**: `standupItemDisplayText(item)` (used by Section 1 + Excel mirrors — **not** Section 2, which always shows raw `text`):
  - Prepends the requester name from `standupRequesterName(item)` unless the chosen body already seems to contain it (case-insensitive substring check — cosmetic heuristic only).
  - Body fallback order: `item.threadSummary` → `item.aiReportSummary` → raw `item.text`.
  - `standupSummarizeIncludedItemsForReport()` (Generate pre-step) skips items that already have a `threadSummary` (avoids a wasted AI call), and for the rest sends `ownReply` (Huy's own sent text) + `requesterName` to `summarizeStandupReportEntriesFn` → `summarizeStandupEntries`, whose prompt asks for 1-2 sentences (~30 words): the request, plus what was done/is pending if `ownReply` is present, naming the requester naturally only if a `Requester:` line was given.

### Report tables (2026-10-02)

Generate Report's document (`buildStandupReportHtml` — live iframe, Download HTML/PDF, saved `reportHtml`) and the Preview & Send email (`buildStandupReportEmailHtml`) render as Preview-Email-style tables, not loose text: Cali Issues / Outside Cali Issues (**Category | Issue | Notes**), Today's Standup (**Category | Location | Summary**), Attachments, and Section 2 (**Category | Entry | Location**, ✓/☐ in the Category cell). Shared helpers: `standupTableHtml`/`standupTdHtml`/`standupDetailTableHtml`/`standupIssuesTablesHtml` (`src/app.js`, "Report tables" block); the report's editable intro text is parsed back into rows by `standupParseIntroSections()` (unrecognized lines stay as rows, never dropped). The Saved tab's Summary panel and Excel export still use the old block layout. Details/pitfalls: [log](log/2026-10-02-standup-generate-report-tables.md).

### Section 2 — "Pull entries"

- `buildStandupReportEntriesEditorHtml()`/`standupReportEditRowHtml()` re-render step 1's checklist rows (checkbox/text/tag-`<select>` with "+ New tag…"/📍-location/Remove), as separate `standup-report-edit-*`-classed elements bound to `#standupReportEntriesEdit` (kept distinct from step 1's own classes and the Saved tab's `standup-save-edit-*` to prevent event-delegation cross-fire).
- No "Save"/"Cancel" — every edit mutates the matching `standupChecklistItems` entry **in place** (by `item.id`), then calls `standupRefreshReportIfGenerated()` and `renderStandupLocationCandidates()`. In-place mutation preserves fields the DOM doesn't own (original request text, thread summary).
- Hidden until Generate is pressed; re-rendered on every step visit.
- The exported/stored `buildStandupReportHtml()` document renders a parallel **static** copy (`standupReportEntriesStaticHtml()`, `.card`-classed), listing every entry regardless of `included` (matches this editor's "as-is" scope).

### "Transfer to Issue"

> **2026-09-29:** this is now available straight from the Pull step too, and it matches an existing Issue before creating one — see [Transfer to Issue from Pull](#transfer-to-issue-from-pull-2026-09-29) below. The Report-step toolbar described here is unchanged and shares the same pipeline/state.

Button in Section 2's toolbar; writes selected entries to the Issue tab (a genuine Firestore write per entry, unlike the local-push Daily To-Do↔Standup bridge). Originally a direct `addIssueItem` call per entry; now the `transferStandupEntryToIssue` callable (match-or-create).

- Own checkbox `.standup-report-transfer-select` ("→ Issue"), independent of `included` (**2026-08-18: defaults to unchecked** on first render — Huy must manually pick which entries transfer — then decoupled; "Select all"/"none" only touch this field).
- Region: `standupAutoIssueLocation()` reuses the location-catalog lookup; no match → inline California/Outside California/Skip prompt (`standupTransferManualRegion`); editing the row's 📍 and re-running Transfer also resolves it.
- Mapping: Title = raw `text` (not AI-summarized). Description = `threadSummary || aiReportSummary || ""`. Tag carries over only if one of the 8 fixed `STANDUP_TAGS` (custom tags have no Issue equivalent — same rule as the Daily To-Do bridge). Manual region with no matched address → `state: "CA"`/`"OTHER"`.
- `item.transferredToIssueId` (shows "✓ In Issue" badge) is **session-only** — does not round-trip through `saveStandupReport`, resets on reload (deliberate).
- Writes sequentially, one `addIssueItem` call per entry in its own try/catch; a `confirm()` summarizes counts first.

### Transfer to Issue from Pull (2026-09-29)

- **Where:** `#standupPullTransferBar` (Select all / Select none / **Transfer to Issue →**, status line, unresolved-location prompt) sits above the Pull checklist and is shown by `renderStandupChecklist()` as soon as there are rows (both branches set explicitly — pitfall #14). Each row also has its own "→ Issue" checkbox (`.standup-task-transfer-select`). Applies identically to day and date-range pulls (same `standupChecklistItems`); Report is not required.
- **One implementation, two entry points.** The Pull toolbar and Report Section 2's toolbar call the same `standupTransferButtonClick` → `standupBeginIssueTransfer` → `standupRunIssueTransfer`. Selection (`item.selectedForTransfer`) and result (`item.transferredToIssueId`, `item.transferredMode` = `created`/`updated`) are on the item, so both views agree; `setStandupTransferStatus()` / `renderStandupTransferLocationPrompt()` drive both surfaces' DOM (the prompt's Continue button is a class, not an id, for that reason). `standupTransferControlHtml()`/`standupIssueLinkBadgeHtml()`/`standupAutoCategoryBadgeHtml()` render the shared row pieces.
- **Existing-Issue matching is server-side** (`transferStandupEntryToIssue`, `functions/index.js`; pure logic in `functions/standupTransfer.js`). Order, strongest first: exact **Conversation ID** (`issue.conversationIds`) → **Issue ID** (`item.issueLink.issueId` from a prior preview) → **source message id** (`issue.sourceMessageIds`) → exact normalized **subject** (`RE:`/`FW:`/bracketed ticket stripped, case-insensitive) **and** same location / ticket / requester email → exact **ticket** alone. Never fuzzy. Ties inside a tier prefer a not-yet-complete Issue, then the newest.
- **Same Issue → update.** The Issue keeps its id, title, status, region, `createdAt`, `createdBy`, attachments and prior notes. Added: the entry's categories **unioned** into `tags` (existing first, never dropped; `tag` only set if the Issue had none), a dated `— Standup update MM/DD/YYYY —` block appended to `notes` (skipped if that text is already there), `conversationIds`/`sourceMessageIds`/`sourceSenderEmails` `arrayUnion`ed, and ticket/location filled only if the Issue had none. Re-transferring an already-linked message only merges categories (`alreadyLinked`), never re-appends. A Standup update never changes an Issue's status (a Complete Issue stays Complete).
- **Different Issue → create.** Built by the same `buildNewIssueDoc` `addIssueItem` uses (that callable was refactored onto it), plus the link fields and `tags`/`source: "standup"`. An entry with no categories still sends tag `other`, as before.
- **Multiple entries:** sent one at a time (each in its own try/catch), so a second entry of a thread just created by the first finds it by Conversation ID and folds in. The status line reports "N new Issue(s) (… → Cali/Outside Cali), M added to existing Issue(s)".
- **Preview (`lookupStandupIssueLinks`, read-only, same matcher):** `standupRefreshIssueLinks()` runs after every Pull, sets `item.issueLink`, shows "🔗 Existing Issue" (tooltip: which Issue, matched by what), and lets that Issue's categories pre-fill a row no learned rule or manual pick decided (`autoSource: "issue"`). A row with an `issueLink` skips the California/Outside California prompt (it joins an Issue that already has a region). The transfer re-matches authoritatively; the preview is a hint, not a lock.
- **Payload** (`standupBuildIssuePayload`): title = `item.text`, notes = `threadSummary || aiReportSummary`, `tag` = primary, `tags` = every selected category except `other`, plus `conversationId`, `sourceMessageId`, `senderEmail`, `existingIssueId`, `ticket` (bracketed ticket from the **subject** only — `standupSubjectTicket()`; the wider `standupExtractTicketNumber` reads bodies, where a quoted old ticket could falsely tie two Issues), `dateLabel`.

### Learned categories (2026-09-29)

Standup learns the categories the user finally selects and re-applies them on later Pulls. Engine is one block in `src/app.js` (`// ---- Learned categories (2026-09-29)`, right after `standupGuessSubjectCategories`).

- **Storage:** `standupCategoryRules/{ruleId}` (Firestore, persistent, **per user**): `owner`, `tokens[]`, `patternKey`, `lead`, `categories[]` (all of them, `other` excluded), `senders[]` (≤5), `count`, `exampleSubject`, timestamps. `firestore.rules`: read only when `resource.data.owner == request.auth.token.email.lower()` (the client queries with the same `where("owner","==",email)`), `write: false`. Written only by `saveStandupCategoryRules` (upsert; `requireRole` "edit") / `deleteStandupCategoryRule` (own rules only). Doc id = sha1(owner|patternKey) — the same pattern from another user is a separate doc. `allStandupCategoryRules` is fed by `subscribeToStandupCategoryRules()` (live, so a save/delete applies to the next Pull without a reload).
- **What a rule is:** the subject's normalized **token set** (`standupSubjectTokens`: lowercased, `RE:`/`FW:`, `[bracketed]` ids, dates, any token containing a digit, and stop-words dropped; `Wi-Fi`/`key card`/`Hik Central` canonicalized; light stemming so "Troubleshooting"≈"Troubleshoot"), not the email. So "…Not Working" generalizes to "…Not Responding" instead of memorizing one dated email.
- **Matching (`standupMatchLearnedRules`), deliberately conservative:** a rule needs **≥2 shared tokens** and Dice similarity **≥0.7** (**≥0.6** if that requester's email was seen on the rule). Candidates that disagree and score within 0.05 of each other are **ambiguous → nothing selected**. A **lead** ("Troubleshoot - …": delimited by " - ", ": " or " | ") is only ever *derived*, never stored: it applies to a new topic only once ≥2 different learned topics share that lead **and** the same categories (i.e. confirmed twice). A single shared keyword never matches — "Troubleshooting Documentation for New Wi-Fi Installation" is *not* auto-categorized Troubleshoot by a Gate Reader rule (it just falls through to the normal keyword rules → Wi-Fi). Categories whose tag no longer exists are dropped.
- **Precedence at Pull:** learned rule (authoritative — it's the user's own earlier correction, including "no category") → else the existing keyword rules, unchanged. `item.autoTags`/`item.autoSource` (`"learned"`/`"keyword"`/`"issue"`/null)/`item.learnedRuleId` record what the app chose. A row shows "🎓 learned" (or "🔗 from Issue") until its categories are touched by hand (`standupToggleItemTag` sets `item.tagsTouched`).
- **Always overridable:** the normal tag picker is unchanged (add/remove/change/multi-select). Nothing is locked.
- **When learning happens:** after a successful transfer, from each transferred row's **final** selection (`standupLearnFromTransferredItems`) — not on every checkbox click, so accidental toggles don't pollute it. `standupCollectLearningRules` skips a row that adds no information (no learned rule involved and the selection equals what the keyword rules already chose, or nothing was selected, or the subject has <2 meaningful tokens). A learned row the user *corrected* (or cleared) is saved against the **same `ruleId`**, so the correction overwrites that rule in place (server: same categories → `count`+1, different → `count` resets to 1) rather than forking a conflicting one. A row matched only via a derived lead saves a *new* topic rule (reinforcing the lead).
- **Manage / delete:** collapsed "Learned categories" `<details id="standupCategoryRulesWrap">` in the Pull step lists the rules (example subject, category chips, ×count) with a per-rule Delete — the escape hatch for a rule that learned something wrong.
- **Scope choice:** per-user, not global — the app has no admin-managed category-rules system to integrate with, and the spec asks not to expose one user's personal rules to everyone. Categories themselves are still the shared `sharedTagCatalog`.

### Exports / send

| Action | Function | Notes |
|---|---|---|
| Download PDF | `generateStandupReportPdf()` | `html2canvas` + `jsPDF`; custom pagination measures each `.boss-summary`/`.card` block's pixel position to avoid mid-page splits (no native `page-break-inside` support in html2canvas). |
| Export to Excel (`#standupExportExcelBtn`) | `buildStandupExcelWorkbook(dateStr, items, introText)` | 5 fixed sheets: **Section 1** (intro + alphabetical per-tag breakdown), **Section 2** (every entry, incl./excl., mirrors the live editor), **Cali**, **Outside Cali** (both via `groupItemsByLocation()`), **Categories** (alphabetical, per-category counts). `introText` optional — live call passes `standupSummaryIntroText`; Saved-tab export passes `save.summaryIntroText` (or regenerates if the day predates that field). Sheet names are fixed/short, so `standupExcelSheetName()` isn't needed here (still used by `exportAllStandupSavesToExcel`'s per-tag sheets — 31-char/forbidden-char rules, see [pitfalls.md](pitfalls.md)). |
| Filenames | `nextStandupExportFileTag()` | Per-day `localStorage` version stamp: `standupExportCount_<date>` → `..._V1.0.xlsx`, `..._V1.1.xlsx`, ... (same convention as Roadmap). |
| Open in Outlook Web (`#standupEmailOpenBtn`) | `buildStandupEmailBody()` | = current `standupSummaryIntroText` only (edits included); empty body if no task resolves to a location (expected). Deeplink: `outlook.office.com/mail/deeplink/compose`, never browser automation. `to` = **both** `kuan.goh@cubework.com` and `huy.nguyen@cubework.com` (not `cc` — silently dropped on this tenant). |

- The click handler rebuilds `body`/`to`/`subject` **synchronously** (href must be set before the browser processes the click's default action). Builds `shortLink` (to/subject) and `fullLink` (+body); if `fullLink.length < STANDUP_EMAIL_LINK_SAFE_LENGTH` (1500, conservative) use `fullLink` directly; otherwise fall back to `shortLink` + copy `body` to clipboard (`navigator.clipboard.writeText`, or a `prompt()` if that fails). Uses its own leaner `to=`/`subject=`/`body=` params rather than the Email Request tool's `mailtouri=` wrapping — double percent-encoding would hit the length cutoff sooner. See the AADSTS90015 note in [pitfalls.md](pitfalls.md).

### Duplicate-tag-header invariant

`addStandupTag` (`functions/index.js`) and the client's "+ New tag..." handler reuse an existing tag whose **label** matches case-insensitively instead of inserting a duplicate key. `standupTagGroups()` groups `standupAllTags()` by normalized label (merging any keys sharing a label) so rendering can't produce two identical-looking headers even if `standupTagCatalog` already has legacy duplicates.

## Step 3: Saved

- Firestore `standupSaves/{date}`, one doc per PT day, `allow write: if false` (writes only via the `saveStandupReport` callable, `requireRole` "edit").
- Reached from either the Report step's Save button or its "Open in Outlook Web" button — both call the shared `saveCurrentStandupSnapshot()` (sending the email also finalizes/saves the day). Saving the same day twice overwrites. `reportHtml` may be `null` (Generate never run) — optional field.
- **Load** button → jumps to step 1, rebuilds the checklist from the saved snapshot (restores `threadSummary`, `requesterName`, `locationOverride`).
- Per-row buttons: **Export to Excel** (same `buildStandupExcelWorkbook()`, fed `save.items` directly — no Load prerequisite); **Export Summary for Kuan Goh** (downloads the saved `reportHtml` as a standalone `.html`, Blob + `<a download>`); **Delete** → `deleteStandupSave` (`requireRole` "edit") behind a `confirm()`, no optimistic removal (the `standupSaves` `onSnapshot`/`subscribeToStandupSaves` re-renders once the delete lands).
- Toolbar: **Export All** → `exportAllStandupSavesToExcel()` — one workbook: "Overview" sheet (one row/day, newest-first, per-category counts) + one sheet per category pooling that category's items across all days (each row carries a `Date` column).
- **2026-08-21:** the list defaults to the **10 newest** saved days (`STANDUP_SAVED_DEFAULT_LIMIT`, a plain `.slice(0, 10)` off `allStandupSaves`, which the `standupSaves` query already returns newest-first). Toolbar also gained **From**/**To** date inputs (`#standupSavedFromInput`/`#standupSavedToInput`) + a **View** button (`#standupSavedViewBtn`) — both fields must be filled or it's treated as no filter (same half-entered-range rule as Pull's Add-range control); filling both and clicking View switches `renderStandupSavedList()` to every save whose `date` falls in `[from, to]` instead of the 10-newest default, however many that is. **Collapse all** (`#standupSavedCollapseAllBtn`) closes every row's expanded report panel in place (same close path as one row's own "Hide report" toggle, looped over every row on screen) without touching `allStandupSaves` or re-rendering.
- **Removed 2026-08-18** (backing Cloud Functions untouched, just unwired): "View Short Version"/"View Long Version" Vertex-AI Kuan-brief buttons (`summarizeStandupReportForKuanFn`/`summarizeStandupReportForKuanLongFn` → `summarizeStandupReportForKuan`/`summarizeStandupReportForKuanLong`, `requireRole` "view", sharing an internal `callStandupKuanBrief()`), and the From/To date-range "Generate Report then Open Outlook" ad-hoc summary button. Not Microsoft Copilot — reuses this app's own Vertex AI wiring.
- Each saved day's panel is **three stacked pieces, rendered already expanded** (2026-08-18 — the "View report"/"Hide report" button is now a manual collapse toggle only, no longer gating first view):
  1. **Summary for Kuan Goh** — `buildStandupSaveSummaryEditorHtml()`: editable intro (seeded from `save.summaryIntroText` if present, else freshly generated, phrased "on MM/DD/YYYY") above the always-live colored per-tag + location breakdown (rebuilt from `save.items`, never freeform). "Save changes" persists the intro + a freshly regenerated `reportHtml`. **Fallback intro** (no `summaryIntroText` yet) sources Cali/Outside-Cali Issues from the **Issue tab's own Active issues** (`standupSaveFallbackIntroText`/`standupFetchIssueRegions`) — matches the live Report step's 2026-08-15 behavior (this panel had kept an older checklist-based fallback until 2026-08-18).
  2. **Location-candidates prompt** — `standupRenderSaveLocationCandidates()`, same California/Outside CA/Not-a-location flow as step 1, via the same `addStandupLocationFn`.
  3. **Entries editor** — `buildStandupSaveEntriesEditorHtml()`/`standupSaveEditRowHtml()`, same controls as the live checklist, plus hidden round-trip fields `.standup-save-edit-summary` (`threadSummary`) and `.standup-save-edit-requester` (`requesterName`) so re-saving can't drop either. "Save changes" regenerates `reportHtml` (keeping the existing intro, or generating fresh) and re-renders pieces 1–2 in place (avoids the full `onSnapshot` re-render collapsing other open panels).
  - Every Save in this panel writes `items`/`reportHtml`/`summaryIntroText` together in one `saveStandupReportFn` call (can't drift apart); `emailSubject`/`emailBody` pass through unchanged.
- Shared functions parameterized to serve both the live checklist and a past `save.items` (all default to the live checklist/`standupSummaryIntroText`/`standupTargetDate()` when called with no args, so existing zero-arg call sites are unaffected): `standupIncludedItemsByTag(tagKey, items)`, `standupIncludedItems(items)`, `standupBuildLocationBreakdown(items)`, `standupLocationCandidates(items)`, `buildStandupSummaryIntroText(items, whenLabel)`, `buildStandupSummaryDetailSectionsHtml(items)`, `buildStandupReportHtml(items, introText, dateStr)`.
- `saveStandupReport` (`functions/index.js`) stores an optional `summaryIntroText` field on the doc, separate from the baked `reportHtml` string, so a hand-edited intro reseeds verbatim instead of being regenerated or parsed back out of escaped HTML.

### Historical backfill

`standupSaves` has docs for every PT day 2026-05-07 through 2026-07-31 (backfilled via the real `saveStandupReport` callable from the `Inbox > Kuan > Standup` archive folder, not a direct Firestore write). Only 10 of those days matched the current tag taxonomy and got real per-tag `items`; the rest predate it and were saved as a single `other`-tagged item summarizing that day. If a very old saved day looks unusually sparse/generic, this is why.

## Tag ordering

- `sharedAllTags()` (`app.js`) backs `standupAllTags()`/`dailyTodoAllTags()`/`issueAllTags()` and every tag picker in all three tabs. Its own order is still **fully alphabetical by label** — `[...STANDUP_TAGS, ...custom].sort(...)` — built-ins and custom tags interleaved. `STANDUP_TAGS` is unchanged as *data* (key/label/color per built-in, still read by key everywhere).
- **2026-08-18 (Standup only): partial priority reinstatement for display/grouping.** `STANDUP_TAG_PRIORITY_KEYS = ["critical", "followUp", "troubleshoot"]` (Critical/Urgent, Followup, then the new Troubleshoot tag — `#0891b2`) now sort ahead of every other tag wherever Standup entries are grouped into tag sections; every other tag (built-in or custom) remains purely alphabetical among itself. `standupTagGroups()` implements this by pulling the 3 priority tags to the front (in that fixed order) before doing its usual by-label grouping; `standupAllTags()`/`sharedAllTags()` themselves are untouched (still plain alphabetical) — the priority reordering is scoped to `standupTagGroups()` and its callers, so Daily To-Do/Issue tag pickers are unaffected. `standupTagGroupOrderIndex(tagKey)` looks up a tag's position in that order; `standupSortByTagThenLocation(items)` is the shared "sort by tag section, then location" helper used by the Pull checklist, Report Section 2 editor (+ its static/exported mirror), the Saved tab editor, and Excel Section 2.
- `standupTagGroupsAlphabetical()` is still just `return standupTagGroups();` (kept only because `buildStandupSummaryIntroText()` and the Excel "Section 1"/"Categories" sheets call it by that name) — despite the name, it now reflects the priority-then-alphabetical order above, not a purely alphabetical one.

## Default category labels + auto-categorization (2026-09-11, rewritten 2026-09-14)

- No new category store was added — per [architecture-core.md](architecture-core.md)/[tag-feature.md](tag-feature.md), the shared tag catalog (`STANDUP_TAGS` + `sharedTagCatalog`/`addSharedTag`) stays the single source of truth for every tab. `STANDUP_DEFAULT_EXTRA_TAG_LABELS = ["Network", "Wi-Fi", "Keycard", "Phone", "Laptop", "Camera"]` (`app.js`; "Camera" added 2026-09-14) are labels this redesign expects to exist alongside the two fixed `STANDUP_TAGS` that already covered part of the same list ("Helpdesk", "New Hire"). `ensureStandupDefaultTagsExist()` runs once per Pull-step render (called from the same place that seeds/renders the checklist) and, for each label not already present (case-insensitive match against `standupAllTags()`), calls the **existing** `addSharedTagFn` — same call the "+ New tag…" UI already makes, same case-insensitive-reuse dedupe, so calling it redundantly on every render is safe and never creates a duplicate. This is the only sanctioned way new categories get created; nothing in the Standup frontend hardcodes a parallel list.

### Subject keyword multi-category detection (2026-09-14 rewrite)

- The old `guessStandupTag()` (single first-match-wins guess over subject **+** thread-summary/body) was replaced with two pieces in `app.js`, kept as the one source of truth for keyword matching:
  - `STANDUP_SUBJECT_CATEGORY_RULES` — an ordered array of `{ test: RegExp, resolve: (allTags) => key|null }` entries, one per category (Critical/Urgent, New Hire, Wi-Fi, Network, Keycard, Camera, Phone, Laptop, Travel, Layout, Inventory, Helpdesk, Followup). `resolve` returns a literal key for the 8 fixed `STANDUP_TAGS`, or looks up a custom shared tag by label (`standupFindTagKeyByLabel`) for the categories seeded via `STANDUP_DEFAULT_EXTRA_TAG_LABELS`, returning `null` if that tag hasn't been created yet rather than guessing a different category.
  - `standupGuessSubjectCategories(subject, allTags)` — tests **every** rule against the **subject only** (not body/thread-summary — a deliberate narrowing from the old function, per the 2026-09-14 requirement to categorize purely off the subject line) and collects **every** match, deduped by resolved key. Returns `[]`, never a forced default, when nothing matches.
- Pull-seeding (`standupRunPull`'s per-message mapping, shared by `#standupPullBtn`/`#standupPullAllBtn`) calls `standupGuessSubjectCategories()` once per pulled message and seeds `item.tags` with the full match list (may be empty) instead of a single-entry array; `item.tag` (the legacy primary field, still read by the Transfer-to-Issue payload, Excel Section 2, etc.) is derived via the existing `standupPrimaryTag({tags: matchedTags}, allTags)`, falling back to `"other"` only when `matchedTags` is empty — that fallback is display/grouping-only and is never written back into `item.tags`.
- **A row can now genuinely carry zero tags.** `standupItemTags(item)` was tightened to only fall back to `item.tag`/`"other"` when `item.tags` is *absent* (a legacy pre-multi-tag row) — an explicit `[]` (no keyword matched) is returned as-is, so `standupTagPickerHtml()` renders every checkbox unchecked and its collapsed-popover summary shows **"Uncategorized"** instead of "Other". `standupPrimaryTag()` still resolves an empty-tags item to `"other"` for section-grouping/Excel-bucketing purposes (an entry has to live under *some* tag section on screen), but that resolution is display-only. Manually checking/unchecking boxes afterward goes through the pre-existing `standupToggleItemTag()`, unchanged — it still refuses to leave an entry at zero tags once a user has interacted with the picker (auto-adds "other" if the last box is unchecked), so this "genuinely empty" state only ever exists as the initial auto-detected result of a no-keyword-match Pull, never as something a user's manual edit produces.
- Server-side, `saveStandupReport` (`functions/index.js`) previously coerced an empty `tags` array to `null` on save (`s.tags.length ? ... : null`); that collapsed the auto-detected "no category" result back into the legacy-row fallback on reload. Changed to preserve `[]` as `[]` (`Array.isArray(s.tags) ? ... : null`) so a no-match row's empty selection round-trips correctly through Save → Load.
- Matching is case-insensitive and tolerates keycard/key-card/keycards-style variants (`/\bkey[- ]?cards?\b/`); a subject hitting multiple keywords for the same category (e.g. "Keycard ... Key Card ...") still only adds that category once (dedup by resolved key, not by which regex matched).

## Category Show/Hide filter (2026-09-11)

- A filter row (`renderStandupCategoryFilter()`, `#standupCategoryFilterWrap`) lists every tag from `standupAllTags()` (fixed + custom, not just the 5 defaults above) as a toggle chip. Unchecking one hides every checklist row whose resolved primary tag (`standupPrimaryTag()`) matches it; `standupIsTagVisible(tagKey)` is a pure display filter consulted by both `renderStandupChecklist()` and `buildStandupReportEntriesEditorHtml()` (Report step Section 2 shares the same filter state).
- State lives in `standupCategoryFilterHidden` (a `Set` of hidden tag keys), persisted to `localStorage` (`standupCategoryFilterHidden`) — session/device-local UI preference only, not app data. It never calls `addSharedTag`/`deleteSharedTag` and never touches `sharedTagCatalog` — hiding a category from view cannot create, delete, rename, or otherwise modify it.

## Ticket-number detection + row redesign (2026-09-11)

- `STANDUP_TICKET_ID_RE = /\[([A-Za-z]+-\d+)\]/` + `standupExtractTicketNumber(item)` detect a bracketed ticket like `[ITS-24402]` in the subject/original text (generalized from the `[ITS-\d+]` pattern already used by the mail-sync parser, `functions/parseEmail.js`) and render it as a badge on the checklist row's first line.
- Checklist rows (`renderStandupChecklist()`) were restructured into the 4-line layout: **(1)** checkbox / subject / ticket badge / mailbox-source badge / tag picker / Remove; **(2)** the existing always-editable `threadSummary` textarea, now with a **Clear** button (there was already no separate Edit/Save step — the textarea was already live-editing on keystroke, so Clear was added rather than introducing a redundant Edit/Save cycle); **(3)** the existing 📍 location `<select>`, unchanged in behavior, just restyled; **(4)** `standupConversationHtml(item)` — a "View Conversation" toggle rendering `item.conversationMessages` chronologically with "own vs. other sender" styling (chat-UI-style alternating alignment/background), collapsed by default.
- `item.conversationMessages` (capped to 30, most recent) is now populated by **both** pull paths — `pullStandupEmailsWithSummary` and `pullStandupMailboxAll` already fetch the full thread server-side (for `threadSummary`'s AI call) and now also return it, so the toggle needs no extra round trip. `saveStandupReport` validates and persists this field per item (each message's own string fields capped — see that function) so the expanded conversation survives Save/Load same as every other field; Load-from-Saved and `saveCurrentStandupSnapshot()` round-trip it. A day saved before this existed simply has `conversationMessages: []` per item (safe default, no migration needed).

## Multi-tag entries (2026-08-18)

- An entry can now carry more than one tag. `item.tags` (array) is the source of truth; `item.tag` (legacy single field) is kept in sync as **the primary tag** — see `standupPrimaryTag()` below — by every write path (`standupToggleItemTag()`, Pull-seeding, manual-add, Load-from-Saved), so any code that still reads `item.tag` directly (the Transfer-to-Issue payload, `exportAllStandupSavesToExcel`'s per-tag bucketing) keeps working unmodified. `standupItemTags(item)` reads `item.tags`, falling back to `[item.tag]` then `["other"]` for a row created before this existed (a manually-added item, an old `standupSaves` doc).
- **Rule: an entry displays under exactly one tag section, never duplicated.** `standupPrimaryTag(item)` resolves which one: the 3 `STANDUP_TAG_PRIORITY_KEYS` win over any other tag the entry also carries (in that fixed order); otherwise whichever of its tags sorts first alphabetically. Every "which tag section does this belong to" check (`standupIncludedItemsByTag()`, the Excel Section 1/Categories grouping in `buildStandupExcelWorkbook()`) is keyed off this resolved primary tag, not a raw "does it have this tag" membership check — that's what keeps an entry from appearing twice.
- UI: the old single `<select>` tag dropdown (Pull checklist, Report Section 2 editor, Saved tab editor) is now a `<details>`/checkbox popover (`standupTagPickerHtml()`) — its summary shows the primary tag's label (plus "+N" when more than one tag is selected). Checking/unchecking a box calls `standupToggleItemTag()` (never leaves an entry with zero tags — falls back to "other"); "+ New tag…" is its own button (`standupPromptAddTagToItem()`) reusing the same case-insensitive-label-reuse fix the old single-select had. The Saved tab editor has no backing JS item to mutate in place (it reads its rows straight off the DOM at Save time), so its own "+ New tag…" handler inserts a checkbox directly instead of calling `standupPromptAddTagToItem()`.
- Persistence: `saveStandupReport` (`functions/index.js`) now also validates/stores an optional `tags` array per item (same key whitelist as the single `tag` field, capped at 10 entries) alongside the existing `tag`; Load-from-Saved restores `item.tags` from it, falling back to `[item.tag]` for a day saved before this existed.

## No automatic sort + "Sort All" (2026-09-14)

- `renderStandupChecklist()` no longer calls `standupSortByTagThenLocation()` on every render. It used to - which meant picking a category for one row in its own tag picker (`.standup-task-tag-option`) immediately regrouped the *entire* checklist under the new tag order, visibly jumping every row around ("flicker"). The checklist (and the Category Show/Hide filter, which shares the same render path) now just displays `standupChecklistItems` in whatever order it's already in - Pull/Pull All append order, or wherever "Sort All" last left it - and only ever hides rows (`standupIsTagVisible`), never reorders them.
- `#standupSortAllBtn` (next to `#standupAddTaskBtn`) is now the only thing that reorders the array: its click handler runs the exact same `standupSortByTagThenLocation()` grouping once, mutating `standupChecklistItems` itself, then re-renders. Section 2 of the Report step (`buildStandupReportEntriesEditorHtml`), the Saved tab editor, and Excel export all still sort on every render regardless (unaffected by this change) - Sort All's mutation of the live array's order is visible there too, harmlessly.

## Tag-picker scroll-position preservation (2026-09-14)

- `standupTagPickerHtml()`'s scrollable options `<div>` now carries its own `${classPrefix}-options` class. Every checkbox toggle inside it re-renders the whole row/list (`renderStandupChecklist()`/`standupRefreshReportEntriesEditor()`), which destroys and rebuilds that `<div>` - a plain `innerHTML` swap otherwise silently resets its `scrollTop` to 0, so picking a category near the bottom of a long tag list (e.g. Wi-Fi) used to jump the popover straight back to the top. The `standup-task-tag-option`/`standup-report-edit-tag-option` change handlers now capture the open picker's `scrollTop` immediately before the re-render and `standupRestoreTagPickerScroll()` re-applies it to the freshly-rendered row afterward (found by item id, since the old row node is gone). Purely a scroll-position fix - doesn't touch tag/category ordering, sorting, or `standupPullOpenTagPickerId`'s own open/closed tracking.
- The Saved tab's own tag picker (`standup-save-edit-tag-option`) never re-renders on a checkbox toggle (its rows read straight off the DOM at Save time - see `standupSaveEditRowHtml`'s own comment), so it never had this bug and needed no change.

## Category/location report structure (2026-09-14)

- `buildStandupSummaryDetailSectionsHtml()`'s per-tag breakdown (Section 1) now nests one level deeper: each tag's included items are grouped by `groupItemsByLocation()` (the same Cali/Outside-Cali location matcher `standupBuildLocationBreakdown`/the Excel Cali/Outside Cali sheets already use) into "CATEGORY → • address bullet → - hyphen detail line" blocks (`standupCategoryLocationBlockHtml`), instead of a flat `<li>` list with no address anywhere. An item whose location never resolved is grouped under an explicit "• No location on file" bullet rather than inventing an address - every item still sits under *some* bullet, so the structure stays consistent.
- The intro's own Cali Issues/Outside Cali Issues breakdown (`standupBuildLocationBreakdown`, feeding `#standupSummaryInput`) is unchanged - this only restructures the always-live colored breakdown underneath it.

## Summary attachments (2026-09-14)

- Images/files can be attached to "Summary for Kuan Goh" from the live Report step: `#standupSummaryAttachBtn` opens a hidden file input (`#standupSummaryAttachmentsInput`, multiple, images/PDF/Office docs), each selected file uploads via `addStandupAttachmentFn` (`addStandupAttachment` in `functions/index.js`, `requireRole` "edit", 8MB cap) - mirrors `addIssueAttachment` exactly (same Storage-path-prefixed-by-id convention, `standupAttachments/{date}/...`, same `{merge:true}` `arrayUnion` onto the parent doc), just keyed by the target day's date instead of an item id. The `standupSaves/{date}` doc doesn't need to exist yet - the merge creates it, same as an issue attachment doesn't require the issue item to have been touched since creation.
- No new client-side store: `standupAttachmentsForDate()` reads straight off `allStandupSaves` (the existing `standupSaves` `onSnapshot` cache - see `subscribeToStandupSaves`), so an upload/remove shows up everywhere (the live upload widget, the generated report, the Saved tab's Summary panel) as soon as Firestore's own listener delivers it - no optimistic local state to keep in sync.
- `standupBuildAttachmentsHtml(dateStr)` renders the attachments block used inside `buildStandupReportHtml()` (so Download HTML/PDF, Save, and the live iframe preview all carry it) and inside `buildStandupSaveSummaryEditorHtml()` (read-only there - attachments are only added from the live Report step, not per past Saved day). It's synchronous (this HTML gets baked into a stored/downloaded document) - a download URL not yet in `attachmentUrlCache` renders a "Loading…" placeholder and resolves in the background via `resolveAttachmentUrl`, then calls `standupRefreshReportIfGenerated()` once it lands, same best-effort pattern Roadmap/Issue attachment thumbnails already use. An image renders inline (`isImageFileName`/`contentType` check); anything else renders as a 📎 filename link.
- `renderStandupSummaryAttachmentsList()` is the separate live-editing widget (thumbnails + a ✕ remove button calling `removeStandupAttachmentFn`) shown above the generated report, re-rendered on Generate, on every visit to the Report step, and whenever the `standupSaves` `onSnapshot` delivers a change while Report is showing.
- Storage rule: `storage.rules`' `standupAttachments/{allPaths=**}` match, read-only for `@cubework.com` users, same policy as `roadmapAttachments`/`issueAttachments`.

## Preview & Send Email: Format / Edit / Submit (2026-08-18)

`#standupEmailOpenBtn` ("Preview & Send Email") still opens `#standupEmailPreviewModal` showing exactly the HTML `sendStandupCaliIssuesEmailFn` would send — but the modal's buttons are now **Format / Edit / Submit**, mirroring the CW Email Request tool's own preview modal (`#era_previewModal` in `index.html`):

- **Format** (`standupEmailPreviewFormatBtn`) toggles `standupEmailPreviewBodyEl.contentEditable` on/off and shows/hides a small `execCommand`-based toolbar (`#standupEmailPreviewToolbar` — bold/italic/underline, font family/size selects, a color input), via `standupEmailExecCmd(cmd, val)`. Independent of Edit/Submit — turning it on doesn't close the modal or send anything by itself.
- **Edit** (`standupEmailPreviewCancelBtn`, relabeled from "Cancel" — same handler/behavior) closes the modal without sending, same as before.
- **Submit** (`standupEmailPreviewSendBtn`, relabeled from "Send") sends via `sendStandupCaliIssuesEmailFn` as before — but if Format was ever toggled on during this open (`standupEmailFormatModeOn`), it sends the *live* (possibly hand-edited) `standupEmailPreviewBodyEl.innerHTML` instead of the originally-built HTML, same `htmlBodyOverride`-on-Submit pattern as CW Email Request.
- `standupResetEmailFormatMode()` resets Format state back off both when the modal opens (so a previous open's edits can't leak into a fresh preview) and when it closes (Edit or Submit).

## AI summaries

- `summarizeStandupEntries` (`functions/index.js`) calls Vertex AI Gemini via the **`@google/genai`** SDK (`vertexai: true` mode) — do not reach for `@google-cloud/vertexai`, it's deprecated. Fails closed to `null` per item on any error.
- Model: `gemini-2.5-flash-lite` (`STANDUP_AI_MODEL`). Not `gemini-2.0-flash-001` (retired by Google 2026-06-01) or `gemini-3.5-flash` (never a real model) — both were silently 404-ing when previously wired to Pull.
- Not called from Pull anymore (removed 2026-08-02: the one-line pull-time summary never worked in production). Currently used by: `summarizeStandupReportEntries` (Report step Generate → `item.aiReportSummary`, read by `standupItemDisplayText`) and `summarizeConversation` (Pull's thread summary → `item.threadSummary`). The Kuan-brief callables (`summarizeStandupReportForKuan[Long]`) also use it but are currently unwired from the UI (see Step 3).
- This is **not** Microsoft Copilot — no Copilot API/license is configured anywhere in this app. See [docs/setup/vertex-ai-optional.md](setup/vertex-ai-optional.md) if re-wiring the Pull-time summary.

See also: [Issue tab](issue-tab.md) (`addIssueItem`, `issueRegionForState`), [Daily To-Do tab](daily-todo-tab.md) (the "Add to Standup checklist" bridge), [Shared location catalog](location-catalog.md), [Tag feature](tag-feature.md), [Known pitfalls](pitfalls.md).


## Additional updates, Access Level list and bottom cards (2026-12-18, ported from the Cubework IT Next.js Standup)

Ported from `cwapp-dev` `components/cubework-it/standup/*` in four stages (branch `standup-port-from-cwapp`). All of it lives in the `Additional updates ... / Current Roadmap + Open issues / Current Tracking / Saved search / Pull restore` blocks above `buildStandupReportHtml` in `src/app.js`, the Report-step markup in `public/index.html`, and `functions/standupAccessLevels.js` (registered from `functions/index.js` with `require("./standupAccessLevels")({...})`).

- **Additional updates** (`#standupNotesInput`): free text pasted on the Report step. `standupParseNotes` reads it: a line ending in `( ... )` or starting with a digit is a site (systems split on `/` or `,`); any other line is a title (trailing `:` dropped); a blank line ends a section; a `https://` link or a `- ` bullet under a title stays exactly as typed; under an Issue or Roadmap title every line is one free-text update; a block with no site lines is plain text. `standupPlacementOf(title)` puts a section on top or at the bottom (`access` = HikCentral/Access Level/Decommissioned/`Unis|Cubework ... site`, `issues`, `roadmap`, `tracking`). All plain notes merge into one Notes card (`standupMergeTopNotes`). Links render with a badge (GitHub PR as `repo #123`, else the host). Attribute values go through `standupAttr` (`escapeHtml` does not escape quotes).
- **AI organize**: on Generate (unless `#standupOrganizeToggle` is off) the `organizeStandupNotes` callable (Vertex `gemini-2.5-flash-lite`, same prompt and fail-closed parsing as the .NET `StandupRules.OrganizeSystemPrompt`) rewrites the plain notes as numbered topics + bullets + a one-sentence summary. It is only used while the notes text is unchanged since (`standupOrganizedSource`). A failure never blocks the report.
- **HikCentral Access Level Project list**: Firestore `standupAccessLevels/{id}` = `{ section: cubework|unis|decommissioned, site, systems[], first_added_date, addedBy, addedAt }`. Read by the client (`firestore.rules`: `hasAnyRole() && tabAllowed("standup")`), written only by `addStandupAccessLevels` / `deleteStandupAccessLevel` (edit role). On Generate, pasted site sections whose title maps to a group (`standupToAccessSection`; free-text sections are never recorded) are added; a site already in the same section (case/space-insensitive) is skipped. Collapsible card `#standupAccessLevelsWrap`, per-site delete.
- **Bottom cards** (collapsible, read-only, nothing recorded): **Open issues** (`#standupOpenIssuesWrap`: Issue tab Active+Pending by location, Cali / Outside Cali; the report's editable Cali Issues text is unchanged), **Current Roadmap** (`#standupRoadmapWrap`: Active/Pending/Planning by status, earliest deployment first, cost), **Current Tracking** (`#standupTrackingWrap`: Issue/Pending/In Transit/Delivered, newest first; legacy `received` reads as `delivered`). The Roadmap/Issue/Tracking tabs' own listeners only run while their tab is open, so `standupRefreshOpenCards()` reads them fresh with `getDocs` on Generate and when a card is opened. Roadmap and Tracking also go into the report and email as tables; a user without that tab's grant gets a note instead.
- **Report/email fragment**: `standupAdditionalUpdatesHtml(forEmail)` = notes on top, then for each of access / issues / roadmap / tracking its card tables followed by the notes placed with it. It is the 4th argument of `buildStandupReportHtml` (the Saved step's two rebuilds of a past day pass `""` so today's notes never leak into an old save) and the last section of `buildStandupReportEmailHtml`.
- **Include in the email**: checkboxes `#standupIncludeAccess/Issues/Roadmap/Tracking` (default ticked, remembered in `localStorage` key `keycard.standupEmailInclude`) via `standupEmailInclude()`. Unticking Open issues drops the Cali/Outside Cali sections from the email; the report is not affected.
- **Saved search** (`#standupSavedSearchInput`): fuzzy (`standupTokenScore`: word start 3, inside a word 2, typo 1; every word must match some field of an entry or of the day) over entry text, subject, summaries, requester, ticket, location, category and the date. While a query is typed the 10-newest limit and From/To range are set aside and matching days show best first. **Whole days are shown, never trimmed**: each Saved row is an editor over `save.items`, so trimming it to the matches could drop entries on Save (the Next.js page trims because it is read-only).
- **Pull restore** (`standupRestoreSavedChoices`): a day pulled again after being saved gets back the categories, location override and included flag of the entries with the same id (`msg-<date>-<message id>`); text and summaries stay fresh.
- **Location lines + AI reword** (Stage 5): a plain note line that names a location - a known property (`detectEntryLocationLabel` on the wording + the typed line), else an address-like phrase (`standupAddressPhrase`: a 2+ digit street number followed by capitalised words, stopping at a stop word or punctuation; "20 laptops" is not one) - leaves the Notes card and appears in the report and email under its location (and a guessed category, else "Other") like a pulled entry. These are **report-only items** (`standupNoteItems()`, ids `note-N`): `standupReportItems()` = step 1's checklist + them, and is the default for `buildStandupReportHtml`, `buildStandupReportEmailHtml` and Save; they are never added to the checklist. On Generate, the located lines that are real sentences (4+ words, not bullets or headings) go to the `polishStandupLines` callable (Vertex, prompt ported from `StandupRules.PolishSystemPrompt`: grammar/spelling, short past tense, never new facts); a failed or empty answer keeps the typed wording (`standupRephrased`, typed line -> AI line). The same "Use AI on Generate" checkbox turns both AI steps off. Lines that name a location are not sent to Organize. Not done: adding a brand-new address phrase to the location catalog prompt.

## Standup parity pass: live preview, include scope, Issue/Roadmap sync (2026-12-18, Stage 6-7)

- **Quick add + live preview** (`#standupNotesTemplates`, `#standupNotesPreview`, `renderStandupNotesPreview`): five buttons (HikCentral, Issue, Roadmap, Tracking, Links) append an example block to Additional updates; beside the box a preview shows each parsed section with its kind and where it goes (On top / Bottom - HikCentral / Issues / Roadmap / Tracking), updated on every keystroke, before Generate. A **Tracking** title now makes its lines free-text updates like Issue and Roadmap (they used to fall into a second plain-note section).
- **Include scope**: the four "Include in the report and email" checkboxes (`standupEmailInclude()`) now apply to the on-screen report, Download HTML/PDF, Save **and** the email through `standupAdditionalUpdatesHtml` (previously email only); toggling one refreshes a generated report. The Excel export has no card sections, but now lists the located note lines (`standupReportItems()`).
- **Issue/Roadmap sync** (`standupPlanSync`, `standupApplySyncActions`, modal `#standupSyncModal`): after Generate, pasted lines under an Issue or Roadmap title are matched to the real records and listed as New issue / Update issue / New roadmap item / Update roadmap item / No change. **Nothing is written until Apply.** Issue: a ticket (`ITS-123`) or an exact (word-normalised) title matches an existing Issue and the text is appended to its notes (skipped when already said); otherwise a new Issue is created (state `CA`/region `cali`, the Issue tab's own default; no location or tag). Roadmap: a normalised title matches an existing item and the text is appended only when new; otherwise a new item is created (a title equal to a catalog location label uses `roadmapTitleFromLocationLabel`). Writes go through `addIssueItem`/`updateIssueItem`/`addRoadmapItem`/`updateRoadmapItem` one at a time (a failure is named, the rest go), only offered when the account has the edit role **and** the Issue/Roadmap tab grant, and re-running is safe (a saved line reads "No change"). Update calls send the record's existing title/ticket/location/tag (Issue) and cost lines/dates/state (Roadmap) back unchanged so only notes change.
- **Deliberate fix of the CWAPP planner**: `planSync` in the Next.js app removes a ticket but leaves the "- " after it, so "ITS-123 - waiting on the vendor" never carried its text and always read "No change". Here a ticket-first line uses everything after the ticket as the update (dropping a leading copy of the Issue's own title).
- **Saved step parity** (2026-12-18): "Load into Checklist" and "Delete" are shown only when `canEdit()` (the server needs the edit role for both; Export / Export Summary / Hide report stay for everyone). Load also remembers the day's saved, possibly hand-edited intro (`standupRestoredIntro = { date, text }`); the next Generate for that same day uses it instead of reseeding a fresh intro, then it is cleared.
- **Excel export = the Cubework IT page's** (2026-12-18, ported from `cwapp-dev` `standup-export.ts`; now ExcelJS via `ensureExcelJS`, not SheetJS): one day = **Section 1** (navy band `CUBEWORK - DAILY IT - Standup - <date>`, a colored block per category with its count, Location | Entry), **Section 2** (every entry, ✓ included / ☐ left out, frozen navy header, striped), **Cali / Outside Cali** (the day's entries by location, then the Issue tab's open Active and Pending issues with Status and Ticket, pending reason in brackets; Issues are read fresh via `fetchActiveIssueItemsFresh`), **Categories** (included counts, alphabetical). Export All = **Overview** (Date | Entries | one column per category that occurs, newest first) + one sheet per category (Date | Entry | Location | Summary). File names `Cubework_Standup_<date>_V1.x.xlsx` and `Cubework_Standup_All_Saved.xlsx` (were `Huy_Nguyen_Standup_...`). **Intro text kept (keycard's addition to that layout)**: Section 1 lists the day's intro lines (the edited text, else a freshly built one) under the band, one wrapped merged row per line. **Dropped vs the old workbook, as on the Cubework IT page**: the `#` / `Included` columns and all-tags list on Section 2, and the Categories Total row. Builders: `buildStandupExcelWorkbook`, `buildStandupAllSavesExcelWorkbook`.

## Stage 8: learn on edit (Pull step)

Ported from the Cubework IT page (`standup-row.tsx`, `standup-learn.ts`). Changing a Pull row's categories by hand now shows a bar under the row: **Remember this for similar emails?** with **Remember** / **Not now**.

- **Remember** saves the same learned rule that Transfer to Issue saves (`saveStandupCategoryRules`, per user, nothing new on the server). Transfer to Issue still learns as before.
- Afterwards, other rows in the list that the new rule matches get an offer: **"N similar entries in the list can use this rule" - Apply**. Rows touched by hand, already learned, already sent to an Issue, or already carrying those categories are left out.
- The prompt only appears for users with the edit role, when the subject has at least 2 meaningful words, at least one real category is picked, and the choice differs from what the app chose (or last remembered) for that row.
- The bar is screen state only (`item.learnPrompt`), never saved. A save failure shows "Could not save the rule" and the row keeps its categories.
- Applying a rule to similar rows marks them "learned", so the existing 🎓 badge shows, and a later correction of one of them updates the rule by its pattern.

## Stage 9: type-and-Enter task box (Pull step)

Ported from the Cubework IT page. A text box next to **+ Add task** (`#standupAddTaskInput`, max 500 characters): type a task and press Enter (or click **+ Add task**) to add it as an included row with that text, category "Other". The box clears and keeps focus so several tasks can be typed in a row. With the box empty, **+ Add task** still adds a blank row to fill in, as before. Enter during IME composition is ignored.

## Stage 10: the Pull step follows the signed-in user's role

Matches the Cubework IT page, where only users who can write see the pull controls. Keycard roles are view, edit and full; `canEdit()` (edit or full) decides.

- **View-only users** see a one-line note instead of the day/range pickers, Pull, Pull All, the task box, Add task, Sort All, Learned categories and the Transfer bar. Rows already on screen are read-only (fields disabled, no Remove, no "-> Issue" tick box); "View Conversation" still opens. Report, Saved and the downloads are unchanged.
- **Edit and full users** see everything, as before.
- Applied when the role is set at login and again on sign-out (`applyStandupRoleGating`), and after every checklist render (`applyStandupRowGating`). The render cache is dropped on a role change so an editor who signs in after a view-only user gets live rows.
- A hidden control on a stale page does not work either: the Pull, Pull All, Add day, Add range, Add task and Sort All handlers check `canEdit()`, and capture-phase listeners on the row list stop click/input/change/keydown for a view-only user.
- **Server:** `pullStandupEmailsWithSummary` and `pullStandupMailboxAll` now need the **edit** role (they were view). Both read the one shared Microsoft sign-in, not the signed-in person's own mailbox, so view access was enough to read that mailbox. `lookupStandupIssueLinks` and the AI notes callables (`organizeStandupNotes`, `polishStandupLines`) stay at view: they only work on text already on screen.

## Stage 11: thread summaries in parallel, with progress (Pull step)

Ported from the Cubework IT page (`standup-pull.tsx`). Pull and Pull All used to wait until every thread was summarized before showing anything. Now:

- The page asks the pull for the rows only (`skipSummaries: true`), so they appear right away with the conversation still attached for "View Conversation".
- Then each thread is summarized by the new `summarizeStandupThread({conversationId})` callable (edit role, same Gemini summary as before), **six at a time**. The status line shows "Summarizing threads… 3 of 12"; each summary appears in its own row's Summary box as it arrives, without redrawing the list.
- Rows that share a thread cost one call. A box that already has text (saved, or typed meanwhile) is never overwritten. A thread that fails just has no summary and still counts as done.
- Starting a new pull stops the old summarizing run. The final status reads "N task(s) ... , M with summaries".
- Backward compatible: an old server ignores `skipSummaries` and returns summaries inline, in which case no per-thread calls are made.
- Server: `pullStandupEmailsWithSummary` and `pullStandupMailboxAll` skip the summary step when `skipSummaries` is set; `summarizeStandupThread` is new in `functions/index.js`. Deploy the functions before (or with) the page.

## Stage 12: separate Single day and Date range boxes (Pull step)

Ported from the Cubework IT page. The one day queue with a shared Pull button became two boxes under "Target day(s)":

- **Single day**: day picker, + Add day, its own chips, its own **Pull** and **Pull All**. Pulls only the days queued here.
- **Date range**: From / To, + Add range, its own chips (with the first-to-last span), its own **Pull** and **Pull All**. Pulls only the days queued here. The existing checks stay: both days required, start not after end, at most 31 days per click ("add the rest as another range").
- One shared status line under both boxes. All four Pull buttons are disabled together while a pull runs, so two pulls never overlap (before, only the clicked button was).
- Chips remove from their own queue. Load from Saved resets the single queue to that day and clears the range queue. The view-only hiding (Stage 10) still hides the whole "Target day(s)" card.
- Ids: `#standupPullBtn` / `#standupPullAllBtn` / `#standupDateChips` belong to the single-day box; new `#standupRangeChips`, `#standupRangePullBtn`, `#standupRangePullAllBtn` to the range box. `standupRunPull(button, pullFn, sourceTag, days)` takes the days to pull.

## Stage 13: editable email recipients (Report step, Preview email)

Ported from the Cubework IT page's Preview Email popup. The To line was fixed text (kuan.goh@ and huy.nguyen@, both in To, no Cc). Now the popup has **To / Cc / Bcc** rows of address chips:

- Type an address and press Enter, comma, semicolon or space (or just click away); paste a list; Backspace on an empty box removes the last chip; click × to remove; **drag a chip** to another row to move it. An address sits in one row only.
- The choice is remembered per browser (`localStorage` key `keycardStandupEmailRecipients`). It starts as the two original recipients, both in To, so nothing changes until someone edits it.
- Only **@cubework.com** addresses are accepted, at most **50** in all, at least one in To. A refused address stays in the box with the reason shown. The server repeats every check, so a hand-made call cannot bypass them.
- Suggestions (a native address list) are local: addresses used before plus the people in the pulled conversations. The shared Microsoft sign-in only has Mail.Read and Mail.Send, so CWAPP's directory search is not possible without a new consent.
- **Server:** `sendStandupCaliIssuesEmail` now needs the **edit** role (it was view), validates `to`/`cc`/`bcc`, drops an address from Cc/Bcc when it is already in To/Cc, and sends with Graph `toRecipients` / `ccRecipients` / `bccRecipients`. A page that sends no `to` still gets the two original recipients. Subject is capped at 300 characters, body at 2,000,000.
- A view-only user clicking Preview & Send Email sees "You have view access. Sending email needs edit access."
- The old comment that Cc "silently drops on this licensee" was about the Outlook deeplink; Graph `sendMail` handles Cc and Bcc normally.

## Stage 14: email attachments (Report step, Preview email)

Ported from the Cubework IT page's Preview Email popup. A new strip between the recipients and the body:

- **Attach files**: pick your own files (shown as chips with size and a remove button).
- **Send with**: two switches, **Attach HTML report** (the generated Report, as Download HTML gives) and **Attach Excel report** (the day's workbook, built on Submit, the same one as Export to Excel). **Both are ON by default**, as on the Cubework IT page; a switch is disabled when there is nothing to attach (no generated report / no entries). The switches are remembered until the page reloads; picked files are forgotten when the popup closes.
- Everything goes out as real file attachments (Graph `fileAttachment`).
- **Limits: 10 files and 3 MB in all** (CWAPP allows 20 MB). The send is one Graph `sendMail` request from the shared Microsoft sign-in, which only has Mail.Send; larger files would need draft/upload-session permission (Mail.ReadWrite) and a new consent. Program and script types (.exe, .bat, .cmd, .com, .scr, .msi, .js, .jse, .vbs, .vbe, .wsf, .ps1, .jar, .dll, .lnk, .reg) are refused. Images are attached, not embedded in the body (CWAPP embeds them).
- The page checks the limits while picking and again after the reports are built; the server repeats every check (count, total size, file name, type) and replaces unsafe characters in the name and an odd content type. A page that sends no `attachments` works as before.
- An Excel export made for the email uses the next `V1.n` file tag, like a normal export.

## Stage 15: sticky action bar and hint (Report step)

Ported from the Cubework IT page. The row of buttons moved from the top of the Report panel to the **bottom** of it (`#standupReportActionBar`) and is `position: sticky; bottom: 12px`, so **Generate report**, **Preview & Send Email**, Download HTML / PDF, Export to Excel, Save and the status text stay in reach while a long report scrolls. At the end of the panel the bar settles in place. No ids changed. (CWAPP's bar holds only Generate and Open in Outlook; Excel, Download and Save are inside its preview popup, so keycard keeps them in the bar.)

A line at the top of the panel (`#standupReportHint`) says what to do next until a report has been generated: "Press Generate report to write the one-line summaries and build the report." when there are entries or notes, otherwise "No entries yet. Pull some mail in step 1, or type notes below, then press Generate report." It updates when the step is opened and while notes are typed, and disappears once a report exists.

## Stage 16: Report day picker (Report step)

Ported from the Cubework IT page. A **Report day** date box (`#standupReportDayInput`) sits at the top of the Report panel. Until now the report's day was whatever the last Pull covered; now it can be set by hand, as on the Cubework IT page.

- It sets the day everything already follows (`standupTargetDate()`): the report heading, the file names, the email subject, the Excel file, the day Save stores it under, and the attachments list. Changing it refreshes a generated report and re-keys all of those at once; the entries themselves stay as pulled.
- Picking a day makes it a **single-day** report: a multi-day pull's range label goes away (the note beside the box says so while a range is in play).
- If a saved report already exists for the picked day, a note says **Save replaces it** (saving the same day again always did).
- Clearing the box or typing something that is not a date keeps the current day. The box shows the current report day each time the Report step opens; the Pull step's own day picker is separate and unchanged.
- Not limited by role: view-only users can still change the day for what they see and download.

## Stage 17: address count line (Report step)

The Cubework IT page shows "N entries look like addresses but match no property" after Generate. Keycard already had a fuller version of that: the "ask before adding" prompt under the report (`renderStandupLocationCandidates`) lists every included entry that has a 2+ digit number but no matching location, with + California / + Outside CA / Not a location buttons. What it lacked was the count, so its first line now starts with it ("3 entries look like they mention a location that's not in the catalog yet", or "1 entry looks like it mentions…"). The prompt is still hidden when nothing needs asking, and it is rebuilt every time Generate runs.

## Stage 18: Download / Excel / Save inside the email preview

Ported from the Cubework IT page, whose preview popup carries these actions. A row of four buttons (**Download HTML**, **Download PDF**, **Export to Excel**, **Save**) now sits between the email preview and the Submit row, so the report can be kept without closing the popup. They do not duplicate any logic: each one clicks the Report step's own button (same handler, same file name, same Save to the picked day), then shows the result beside the row because the Report step is hidden behind the popup.

- The row is disabled while one action runs (Save/PDF wait for the page button to finish), then shows "Downloaded.", "Excel file downloaded.", "Saved ✓", or the error text ("Could not export to Excel: …", "Save failed", "Generate the report first.").
- The message clears when the popup closes. The popup itself, recipients, attachments and Submit are unchanged. View-only users cannot open the popup, so the row follows the same role rule as the existing buttons.

## Stage 19: full email editor ribbon

Ported from the Cubework IT page's email preview ribbon. Turning **Format** on in the email preview used to show one row (bold, italic, underline, font, size, color). It now shows a ribbon with a group drop-down:

- **Basic text** (default): undo / redo, font, size, bold, italic, underline, strikethrough, text color, highlight, bullets, numbering, align left / center / right, clear formatting.
- **Paragraph**: style (Normal, Heading 1-3, Quote), justify, indent / outdent, line spacing.
- **Font**: bigger / smaller text, subscript, superscript, UPPERCASE, lowercase, Title Case.
- **Insert**: link (web or mail addresses only; a selection becomes the link text, otherwise the address is inserted), remove link, horizontal line, today's date, symbols.
- **Table**: insert rows × columns, add / delete row and column, shade a cell, delete table (these are enabled only while the cursor is in a table).
- **Find**: find next (wraps, ignores case), replace all, with a "Replaced N" / "Not found" note.
- **View**: zoom 75-150% (the zoom is display-only and is not part of the sent HTML) and a word count.

Buttons keep the text selection (mousedown is cancelled); drop-downs and boxes put the cursor back where it was before acting. The ribbon is built by `standupRibbonBuild()` the first time Format is turned on; it resets (group, zoom, notes) when the popup closes. The old element ids for font, size and color are kept. Submit still sends the edited body when Format was used.

Differences from CWAPP: **no Insert picture** (a pasted picture becomes a data: URL that Outlook does not display; sending it properly would need inline attachments), a find match that spans two formatting runs is not found, and keycard's ribbon uses text/emoji icons rather than an icon set. Fixed while porting: adding a column to a table now creates a header cell in the header row (CWAPP's version made a plain cell that kept the header look).

## Stage 20: draggable / full-screen email popup

Ported from the Cubework IT page's email preview. The popup header (the "Preview email" title row) is now a drag handle: press and drag to move the popup anywhere, kept at least half on screen. A **⛶** button on the right of the header toggles **full screen**: the popup fills the window (no rounded corners, the email body grows to use the room, no dragging) and the button becomes 🗗 to go back. **Escape** leaves full screen first, and only then does anything else.

A popup that opens (or closes) is always centered and not full screen, so a previous position or size never carries over. Pressing the button, or anything inside the header that is a control, does not start a drag. Recipients, the ribbon, attachments, the Download / Excel / Save row and Submit are unchanged; they just have more room in full screen. Full screen sizes to the page's popup layer rather than the screen units, so it also fits when a browser's own toolbar changes the window height.

## Stage 19b: Insert picture (ribbon, Insert group)

Completes the ribbon port. The Insert group has a 🖼 button that picks a png, jpeg, gif or webp picture and puts it in the email body at the cursor.

- **Size:** a picture up to 8 MB can be picked; anything over 1000 px wide (or over 400 KB) is scaled down to at most 1000 px wide first (png stays png, jpeg stays jpeg, a gif up to 1.5 MB is kept as is), so a screenshot does not use the 3 MB the whole email may carry. A refused file (svg, not a picture, corrupt) shows a message and inserts nothing.
- **Sending:** Outlook does not show `data:` pictures, so Submit swaps each one for a `cid:` reference and sends it as an **inline attachment** (`standupExtractInlineImages`). The same picture used twice is attached once. Inline pictures count toward the same 10-file / 3 MB limits as attachments and the reports, with the same clear message when over. Pictures from the web (http/https) are left as they are.
- **Cannot be sent:** a picture that is not png / jpeg / gif / webp (for example an svg or a pasted blob) stops Submit with a message to delete it, rather than sending a broken image.
- **Server (`sendStandupCaliIssuesEmail`):** an attachment may carry `contentId` (letters, digits, `_ . -`, up to 80). It is sent to Graph as `isInline` with that `contentId` only when the file is really a png, jpeg, gif or webp (checked by its first bytes, not just the claimed type); anything else with a `contentId` is refused. Normal attachments are unchanged. **This needs the function deployed together with the page.** With the old function the picture would arrive as an ordinary attachment and the body would show a broken image.

## Stage 21: Saved step - search clear button, Export All state

Two small items from the second Saved-step comparison with the Cubework IT page.

- **Search clear button:** a ✕ inside the right end of `#standupSavedSearchInput` (`#standupSavedSearchClearBtn`), shown only while something is typed. It empties the box, shows the normal list (10 newest / From-To) at once without waiting for the 200 ms typing delay (a pending delayed search is cancelled), and puts the cursor back in the box. **Escape** in a non-empty box does the same. The browser's own clear mark is hidden so there is only one.
- **Export All state:** `standupUpdateExportAllState()` greys out **Export All** (tooltip "Nothing saved yet") while no day is saved, and enables it when one exists. It runs every time the list renders and when the saves listener restarts; the click handler also does nothing when there is nothing to export, so there is no failing click.

Not done (left as optional): the "N entries in M days" count line, a styled delete dialog with a success message, the timeline / weekday-badge day header, and a per-day chevron. Search still shows whole days (each row is an editor), unlike the Cubework IT page, which trims each day to the matching entries.

## Stage 22 - Styled delete dialog (2026-12-19)

Deleting a saved day no longer uses the browser's `confirm()`. A dialog titled "Delete this saved day?" opens instead (as in CWAPP), saying the saved standup for that date will be removed and that this cannot be undone.

- Buttons are Cancel and a red Delete. Cancel has focus first, so a stray Enter does not delete. Escape or a click on the dark backdrop also cancels.
- While the delete runs the row button shows "Deleting…". On success a line above the list says "Deleted the saved standup for MM/DD/YYYY." and fades after 6 seconds. On failure a red "Could not delete: ..." line shows and the row's button comes back (it was a browser alert before).
- Page-only. Code: `standupConfirmDelete`, `standupShowDeleteMsg` in `src/app.js`; markup `#standupDeleteModal` and `#standupSavedDeleteMsg` in `public/index.html`.
- The Daily To-Do saved-day delete (a separate list) still uses `confirm()`.

## Stage 23 - Per-day chevron collapse (2026-12-19)

Each saved day's header now starts with a chevron and the date as one button (▾ open, ▸ collapsed, with `aria-expanded`), as in CWAPP. Clicking it opens or closes that day.

- It does the same as the existing "Hide report" / "View report" button, and the two stay in step. "Collapse all" flips every chevron too.
- A day you collapse stays collapsed when the list refreshes (for example after a save or a new snapshot) until you open it again. Collapsed days are not built, which also saves work. A typed search always shows days open.
- Reopening rebuilds the day from the saved data, so unsaved edits in a day's entries editor are lost when it is collapsed (same as "Hide report" before).
- Page-only. Code: `standupSavedCollapsedIds`, `standupSaveSyncChevron` in `src/app.js`; the click handler for `.standup-save-chevron` shares the `.standup-save-view` branch. The Daily To-Do saved list is not changed.

## Stage 24 - "N entries in M days" search count (2026-12-19)

The line above the Saved search results now reads, for example, "3 entries in 2 days match "badge", best match first." (CWAPP: "{entries} entries in {days} days"), with singular forms ("1 entry in 1 day").

- The entry count is the number of entries that match the search, summed over the matching days. `standupSearchSaves` now also returns `matched` per day. An entry counts when its own fields match (text, subject, summaries, requester, ticket, location, tag labels) or when the day's date matches, so searching a date counts that day's entries.
- A day that matches only through its summary intro text counts 0 entries, so the line can read "0 entries in 1 day".
- Keycard still shows whole days while searching (CWAPP trims each day to its matching entries). Not changed.
- Page-only. Code: `standupSearchCountText` and `standupSearchSaves` in `src/app.js`.

## Stage 25 - Timeline and weekday-badge day header (2026-12-19)

The Saved list now looks like CWAPP's timeline: a vertical line runs down the left, each saved day hangs off it with a green-ringed dot, and the day header shows a dark weekday badge (FRI, THU, ...) before the date, inside the chevron button.

- The weekday comes from the saved date at local midnight (`standupSaveWeekday`); an invalid date shows no badge.
- Page-only, cosmetic. Code: `renderStandupSavedList` in `src/app.js` wraps the rows in `.standup-saved-timeline`; each row gets a `.standup-save-dot`. Search results use the same layout, with the count line above the timeline.
- The dot position is tuned for the 2px line and the row's 1px border (left -31px); change it together with them.
- Saved-step comparison with CWAPP: all items from the 2026-12-19 comparison are now done.

## Stage 26 - Notes box follows the user's role (2026-12-19)

A view-only user can read the Report step's "Additional updates" box and its live preview but not change them, as in CWAPP. For an edit or full user nothing changes.

- The notes textarea is disabled (its text stays visible, with a tooltip saying it needs edit access), the Quick-add row is hidden, and the "Use AI on Generate" tick box is disabled. A Quick-add click that still reaches a stale page does nothing.
- It is applied by `applyStandupNotesGating()`, which `applyStandupRoleGating()` (Stage 10) calls at login and sign-out, so it follows the signed-in role.
- Not changed: Generate, Save and Send. The server already needs the edit role for what they write; only the typing is blocked here.

## Stage 27 - Excel respects the include switches (2026-12-19)

With "Open issues" unticked in the Report step, the live report's Excel no longer lists the open Issues (Active / Pending) on the Cali and Outside Cali sheets, whether it comes from the Export to Excel button (also the one in the email preview) or the Excel attached to the email. The Issue tab is not even read in that case. This matches CWAPP, where the Excel carries only the Issues from the include switches.

- The other three switches (HikCentral Access Level, Roadmap, Tracking) have nothing in the Excel to leave out: those cards were never in the workbook.
- A saved day's Excel (Saved step) and Export All are unchanged: they are built from the saved day, not the live switches, and keep the Issues sheets as before.
- Code: `buildStandupExcelWorkbook(..., { includeIssues })` and `exportStandupToExcel(..., options)` in `src/app.js`; the two live callers pass `standupEmailInclude().issues`.

## Stage 28 - Generate is greyed out when there is nothing to report (2026-12-19)

"Generate report" is disabled (with a tooltip) while there is no checked-in task in step 1 and no pasted Additional updates, as in CWAPP. It enables as soon as either exists and greys out again if they are removed. Before, it stayed enabled and showed a "Nothing to report" message when pressed.

- Same test as the button's own click check (`standupHasIncludedItems()` or non-blank notes). That click check stays as a backstop.
- `standupUpdateGenerateState()` runs when the Report step opens, when the notes change, after every checklist render and on any change inside the checklist. While Generate is running it leaves the button alone (`standupGenerateBusy`), and re-checks when it finishes.
- Not gated by role: a view-only user's Generate follows the same rule as before (server enforces what it writes).

## Stage 29 - Return to the Pull step after a send (2026-12-19)

After the email is sent and the day is saved, the page now starts over on the Pull step, as in CWAPP's `startOver`: the checklist, queued days and date range, pasted notes, generated report, intro and the Report step's buttons are cleared, the date goes back to its default, and the Pull status line says "Sent ✓ — saved to step 3 (Saved). Ready for the next day." The day itself stays in the Saved step.

- It happens only after the save succeeds (`standupStartOver` is called from the Submit handler right after `saveCurrentStandupSnapshot()`). If the send works but the save fails, or the send fails, nothing is cleared: the Report step stays with the message, as before.
- The Download HTML / PDF / Excel / Save buttons are not affected for a day that is only previewed; only a completed send clears.
- Page-only. Code: `standupStartOver` in `src/app.js`.

## Stage 30 - The four cards move below the report (2026-12-19)

On the Report step the HikCentral Access Level, Open issues, Current Roadmap and Current Tracking cards now sit below the report (after "Section 2 - Pull entries") instead of above the summary editor, in the same order as the email, as on the Cubework IT page. Each is still a collapsed card with its count, and nothing about what they show or how they refresh changed.

- Markup move only (`public/index.html`): the four `<details>` are now inside `#standupBottomCards`, placed between Section 2 and the sticky action bar. No ids changed, so no JavaScript changed.
- The include switches stay where they were, under the notes box. A separate include bar below the report (CWAPP) was not added.
- Before Generate there is no report yet, so the cards follow the (empty) report area and Section 2 stays hidden.

## Stage 31 - Include bar below the report (2026-12-19)

The four include switches (HikCentral Access Level, Open issues, Current Roadmap, Current Tracking) moved from under the notes box to their own bar directly below the report, labelled "Include in the email report:" with the hint "Unticked cards (and the updates pasted with them) are left out of the email, the HTML and the Excel.", as in CWAPP.

- Same checkbox ids, so `standupEmailInclude()` and the remembered choice are unchanged. The bar (`#standupIncludeBar`) shows with Section 2 after Generate and hides again on start over.
- The notes box keeps only the "Use AI on Generate" switch.

## Stage 32 - Include bar placement, switch labels, Section 2 count (2026-12-19)

Report step, compared with CWAPP again.

- The include bar moves to where CWAPP has it: after "Section 2 - Pull entries" and just above the four cards, and it is always visible (before, Stage 31 put it above Section 2 and showed it only after Generate). `#standupIncludeBar` no longer has JavaScript show/hide.
- Switch labels follow CWAPP: "HikCentral Access Level", "Open Issues", "Roadmap", "Tracking" (were "Open issues", "Current Roadmap", "Current Tracking"). The card titles keep "Current Roadmap" / "Current Tracking".
- Section 2's heading shows the entry count (`#standupReportSection2Count`), refreshed whenever the entries list is rebuilt (`buildStandupReportEntriesEditorHtml`).
- Already covered, no change: the address warning (Stage 17) and the empty-state line (the Report hint reads "No entries yet. Pull some mail in step 1, or type notes below…", Generate is greyed out per Stage 28).

## Stage 33 - Saved step wording follows CWAPP (2026-12-19)

Saved step, compared with CWAPP again. Wording and two buttons only; behavior is unchanged.

- Day header says "N entries" / "1 entry" (was "N tasks"); the "saved <time> - by <name>" part stays.
- The "View report" / "Hide report" button is gone: the chevron and the date already expand and collapse the day (its handler is untouched and ignores a missing button).
- "Export Summary for Kuan Goh" is now "Download report" and, as in CWAPP, only appears for a day that has a saved report (before, it showed always and alerted when there was none). File name unchanged.
- Search box: "Search all saved entries..."; no match: "No saved entries match."; nothing saved (or an empty range): "No saved standups here yet."
- Delete dialog: title "Delete this saved standup?", body "The standup for <date> will be deleted. This cannot be undone."; after deleting: "Saved standup deleted."
- Load failure: "Failed to load the saved standups". "Export All" is "Export all".
- Not changed on purpose: search shows whole days (editors), Delete follows edit access, Load into Checklist and the saved-by line stay. Daily To-Do's Saved step is untouched.

## Stage 34 - Pull step wording and Transfer bar follow CWAPP (2026-12-19)

Pull step, compared with CWAPP again. Wording, plus the Transfer to Issue button.

- Labels: "Day", "From", "To" (no colons, no "(PT)"); the "Target day(s)" heading is gone; Pull All tooltip "Read every folder of your mailbox, not just Sent Items"; task box placeholder "Add a task by hand"; "Sort all"; the rules panel is "Learned rules".
- Empty list: "No entries yet. Add a day and press Pull."; the pull result says "N entries" (was "N task(s)"); the rest of that line (days, merged duplicates, date window, summaries) stays.
- Day and range messages: one range error "Choose a From day that is not after the To day."; a capped range says "Added the first N days. Click again to add more."; a successful add clears the line; Add day with no date does nothing.
- Transfer to Issue (Pull step and Report Section 2): the button reads "Transfer to Issue → (N)" with the ticked count and "Sending…" while it runs; the browser confirm popup is gone, so it sends straight away; result "N new Issues (x → Cali, y → Outside Cali), N added to existing Issues." plus any failures; nothing ticked says "Tick at least one entry to transfer."
- Not changed on purpose: the inline region prompt and "Continue transfer", the richer pull status line, the row labels.

## Stage 35 - Daily To-Do follows CWAPP (2026-12-19)

The Daily To-Do tab (Log / Report / Saved), compared with CWAPP's Daily To-Do page.

- **Log:** a "Day" picker (`#dailyTodoDayInput`) sets the day the log, report, file names and Save are for (changing it refreshes a generated report; an emptied field goes back to the current day; Load into Log sets it). Dictation button reads "Dictate" / "Stop"; the unsupported-browser line and the empty-list line use CWAPP's wording; the location box shows "Detected: <place>" while empty and the text names a known place, else "Auto-detect".
- **Report:** empty message "Nothing to report. Check off or add at least one task in the log first."; after Save the status line says "Saved <date>" (the button still shows Saved ✓).
- **Saved:** "Export all to Excel" on the right, greyed out until a day is saved; empty line "Nothing saved yet. Build a report, then press Save."; the Saved tab shows the count ("3. Saved (N)"); Load into Log and Delete show only with edit access; Delete uses the styled dialog (title "Delete this saved day?", body "The saved Daily To-Do for <date> will be removed. This cannot be undone.") instead of the browser confirm, then says "Deleted <date>"; Load says "Loaded <date> into the log"; load failure says "Failed to load saved days". `standupConfirmDelete(dateText, { title, body })` takes optional text.
- Not changed on purpose: no live report (still Generate report), the report stays an iframe, a saved day still opens its stored snapshot, the tag picker, Manage custom tags and Add to Standup checklist stay, the report's "Huy Nguyen" byline.
