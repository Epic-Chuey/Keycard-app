# 2026-09-29 — Standup Pull: Transfer to Issue, existing-Issue detection, category learning

**Ask (Huy, written spec):** (1) make the existing Transfer to Issue available immediately after Pull, without opening 2. Report; (2) check whether an entry already belongs to an Issue before creating one — same Issue updates, different Issue creates; (3) learn the categories the user finally selects so later Pulls pre-select them, multi-category, overridable, persistent, per-user, and never aggressive.

## Inspection findings (what shaped the design)

- Transfer to Issue existed only in Report Section 2 (hidden until Generate) and always called `addIssueItem`, which always creates.
- Issues had **no** `conversationId`, no source-message link, and a single `tag`. Pulled rows also dropped `conversationId` / message id / sender, so nothing existed to match on.
- No category-rule / learning storage existed anywhere (`roadmapSettings` is the nearest precedent: a shared self-learning price catalog).
- Standup rows already carry multi-tag `tags`; the shared `sharedTagCatalog` stays the only category list.

## What changed

**Transfer from Pull.** `#standupPullTransferBar` (index.html) appears the moment the checklist has rows, plus a per-row "→ Issue" checkbox. It is a second entry point onto the one existing pipeline (`standupBeginIssueTransfer` → `standupRunIssueTransfer`), not a second implementation; Report Section 2's toolbar still works and both surfaces mirror one status line and one location prompt (`setStandupTransferStatus`, `standupTransferPromptEls`). Works for day and range pulls (same `standupChecklistItems`).

**Existing-Issue matching (server).** New `transferStandupEntryToIssue` callable replaces the direct `addIssueItem` call. Match order (`findMatchingIssue`, `functions/standupTransfer.js`): exact Conversation ID → Issue ID → source message id → exact normalized subject **plus** same location / ticket / requester → exact ticket. Match ⇒ the existing Issue is updated (id, title, status, region, `createdAt`, history untouched): categories are unioned, a dated "— Standup update —" block is appended to `notes` (idempotent), and the conversation / message / sender links are added. No match ⇒ a new Issue via the shared `buildNewIssueDoc` (now also used by `addIssueItem`, so both build identically). Entries are sent sequentially, so two entries of one thread consolidate into one Issue. Never fuzzy — near-identical subjects don't merge. `lookupStandupIssueLinks` is a read-only preview using the same matcher: after Pull, rows already tracked in an Issue get a "🔗 Existing Issue" badge, skip the Cali/Outside-Cali prompt (they join an Issue that already has a region), and pre-fill from that Issue's categories if nothing else decided them.

**Issue data model (additive).** `conversationIds[]`, `sourceMessageIds[]`, `sourceSenderEmails[]`, `tags[]` (all categories; `tag` stays the primary), `source: "standup"`. Issue-tab-created Issues simply lack them and still match on subject + location. The Issue row shows extra categories as read-only pills.

**Category learning.** Collection `standupCategoryRules`, one doc per (owner, subject pattern), callables `saveStandupCategoryRules` / `deleteStandupCategoryRule`. A rule stores normalized **subject tokens** (dates, numbers, ticket ids, `RE:`/`FW:`, stop-words removed; light stemming), an optional lead, all selected categories, and seen requester emails — not the email. Matching (client, `standupMatchLearnedRules`) needs ≥2 shared tokens and Dice similarity ≥0.7 (≥0.6 for a known requester); disagreeing near-ties are ambiguous and select nothing; a delimited lead ("Troubleshoot - …") only generalizes after ≥2 different topics with the same categories confirmed it. A learned match beats keyword detection; otherwise the existing keyword rules run unchanged. Learning happens **at Transfer** from the user's final selection, and only when it carries new information (differs from what the app auto-selected, or a learned rule was involved) — so it doesn't bloat. A correction of a learned selection updates that rule in place (`ruleId`), including "no category". Everything stays editable; touching a row's categories hides its "🎓 learned" badge.

**Per-user + persistent.** `firestore.rules`: `standupCategoryRules` readable only where `owner == request.auth.token.email.lower()` (the client queries by the same owner), `write: false`. A collapsed "Learned categories" list in the Pull step shows rules with per-rule Delete.

## Files

`functions/standupTransfer.js` (new), `functions/index.js` (`buildNewIssueDoc` refactor + 4 callables), `firestore.rules`, `public/index.html` (Pull toolbar, learned list), `src/app.js` → `public/app.js` (built).

## Behavior notes / deliberate choices

- An uncategorized entry still transfers with tag `other`, as before.
- Transfer still can't be re-run for a row already sent this session (`transferredToIssueId` stays session-only).
- A Standup update never reopens or changes the status of a Complete Issue.
- Rows restored via Saved → Load have no `conversationId` on the item itself; it's recovered from their saved `conversationMessages`, else matching falls back to subject/ticket.

## Verification

- **Unit (real code extracted from `src/app.js`):** 40 checks — learn/apply the spec's Troubleshoot Gate Reader example, "Access HikCentral" variants, multi-category, override/correction, no-learn cases (unchanged keyword result, empty selection, 1-token subject), the "Troubleshooting Documentation for New Wi-Fi Installation" non-match, lead generalization only after 2 confirmations, ambiguity, and every matcher tier + tie-break.
- **End-to-end, Firebase emulators, real callables + real rules:** 34 checks — create, same-Conversation update (no duplicate, history/title/status kept, notes appended, tags unioned), idempotent re-transfer, different Issue, subject+location match against an Issue-tab Issue, Issue-ID match, same subject/different location stays separate, sequential batch consolidation, lookup preview, view-role denied, rule upsert/correction/weak-rule refusal, per-user isolation, cross-user delete denied, Firestore rules (own read allowed, another user's / unfiltered / any client write denied), and `addIssueItem` regression after the refactor.
- **Browser (emulator, Pull callable stubbed since Graph isn't available locally):** toolbar appears right after Pull; learned badge; existing-Issue badge + category inheritance; correction + manual pick → transfer → 3 new / 2 added to existing; rules persisted, corrected rule applied after reload; learned-list delete; Report Section 2 toolbar shares state; Issue tab shows extra category pills.
- Not verified: a live Microsoft Graph Pull (no Graph in the emulator) — the Pull seeding path was exercised with a stubbed response.

## Deploy

`firebase deploy --only functions,firestore:rules,hosting` (after `npm run build`, already run). Deploy the rules with the functions: without the rule, the client's rules listener is denied (logged only — learning itself still works server-side, but the learned list and Pull-time auto-selection stay empty).
