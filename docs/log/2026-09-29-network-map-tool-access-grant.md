# 2026-09-29 — "Network Map Tool" access grant in Manage Access

**Ask (Huy, written spec):** add a "Network Map Tool" permission under Access > Accesses, directly under Roadmap, behaving exactly like the existing entries (checkbox, All/None, single/multi/Select-All-users grant and revoke), disabled by default for new and existing users, reusing the existing access-management workflow rather than a second system.

## What changed

- **`MANAGEABLE_TABS`** (both `src/app.js` and `functions/index.js`) gained `networkMap` / "Network Map Tool", right after Roadmap. That alone gives it every existing Manage Access control, because they're all generated from this list: the new-user row's checkbox + All/None, the per-user editor, the bulk Grant to all / Revoke from all rows, the Select All toggle, and server-side `sanitizeTabs` (which also dedupes).
- **Gate:** `canSeeNetworkMap()` went from `isOwner() || isFullAccess()` to `isOwner() || (Array.isArray(currentUserTabs) && currentUserTabs.includes("networkMap"))`. The four existing enforcement points (nav loop, sidebar click, sign-in landing, `mountNetworkMap()` before/after script load) are unchanged and still call it.
- **Never implied:** tabs lists were already explicit arrays for everyone except the owner (2026-09-02 "no automatic access assignment"), so existing users don't pick up the new key. Two leftover "`null` = all tabs" paths were closed for this key only:
  - Client display expansion (`buildAccessTabsSectionsHtml`'s `tabChecked`, `bulkAccessStateFromUser`) now expands `null` to `ACCESS_TABS_IMPLIED_BY_NULL` (every tab except `ACCESS_TABS_NEVER_IMPLIED`). Without this, a stray doc with no `tabs` field would show the box ticked, and the next Apply would save it.
  - `migrateAccessControlPermissions`' legacy tabs backfill now skips `MANAGEABLE_TABS_NEVER_IMPLIED`.
- New-user defaults needed no change: `addAuthorizedUser`'s new-doc default and OTP's `OTP_BASIC_TABS` only add `emailRequestAttachmentsEmbed`.

## Behavior change to note

A `full`-role user used to see Network Map by role alone. Now they need the explicit grant like everyone else (the owner still always sees it). Grant it in Manage Access to anyone who should keep it.

Managing grants is still owner-only (`requireOwner` on `addAuthorizedUser`/`updateAuthorizedUserRole`, and the Access tab is hidden for everyone else). Full-role users can't change access, same as for every other tab.

## Verification

- Emulator (Node driving the real callables as owner / full / view test users): 17/17 checks passed. Covered: existing users not granted; single-user grant and revoke; bulk grant and revoke leaving other tabs untouched; duplicate entries collapsing to one; a non-owner full-role user getting `PERMISSION_DENIED`; a new user with nothing ticked not granted; a new user with the box ticked granted; a legacy doc backfill excluding it.
- Client functions evaluated from `src/app.js` in a sandbox: 12/12 passed. Covered: order Roadmap → Network Map Tool; one entry only; new-user row unchecked with All/None; `null`-tabs user not shown checked; a granted user shown checked; the gate for owner, granted, not granted and `null` tabs.
- The in-app browser pane can't reach the emulator ports (it blocks the page's cross-origin fetches), so the UI click-through was done on the deployed site instead.
