# Employee entry chooser: persistent checkbox pair + Location removed from entry page (2026-09-27)

Follow-up to the same day's earlier [entry-chooser pass](2026-09-27-employee-entry-chooser.md), per Huy's written spec ("Cubework Email Request > Side Navigation > Employee — Update the Employee side-navigation workflow").

## What changed

1. **Location removed from the entry-chooser screen.** The shared
   request-level Location card was already hidden once New Hire was picked
   (2026-09-26), but the entry-chooser screen itself (Employee active, no
   subview picked yet) still showed it above Requestor Email. Per spec item
   2 ("Remove Location... Requestor Email should be the first required
   field/content shown on the Employee page"), `eraEmpNhHidesSharedLocation()`
   now also returns `true` when `eraEmpSubview` is falsy, not just
   `"newHire"`. End Assignment is unaffected — picking it still shows
   Location exactly as it always has (preserving existing functionality per
   spec item 6).

2. **The two entry-chooser options are checkboxes, not buttons that hide.**
   `#era_emp_entryChooser` now holds `#era_emp_entryChoice_newHire`/
   `#era_emp_entryChoice_endAssignment`, same "ticking one force-unchecks
   the other" convention as `era_lt_serves_cubework`/`era_lt_serves_unis`.
   Per spec section 5, they stay visible/checked after a pick — checking one
   calls the existing `window.eraSetEmployeeSubview()`; the user can switch
   straight from New Hire to End Assignment (or back) without returning to
   the sidebar, and Requestor Email is preserved throughout since neither
   workflow's own fields are torn down, only hidden/shown. Unchecking the
   active box while the other is also unchecked clears back to neither
   selected (both wraps hidden, chooser alone).

3. **Location visibility now re-syncs on every Employee refresh, not just on
   mode switch.** `eraSyncKLocationGroupVisibility()`/
   `eraSyncSharedTopCardVisibility()` used to only run once when a mode is
   first activated (`eraActivateMode()`) or on every Wi-Fi refresh. Since
   switching subviews via the new checkbox pair no longer goes through a
   fresh mode switch, Location's hidden/shown state would otherwise never
   update after the page first loads into Employee mode — confirmed by
   testing (End Assignment picked from the chooser kept Location hidden
   from the prior New Hire pick). Both syncs are now also called from inside
   `eraEmpRefreshFlow()`.

## A real bug found and fixed along the way

Syncing the checkboxes' `checked` state from `eraEmpSubview` inside the
general `eraEmpRefreshFlow()` (called on every `input`/`change` while
Employee is active) seemed reasonable, but `eraEmpRefreshFlow()` *also* runs
on the checkboxes' own native `input` event (via the existing delegated
`c.addEventListener("input", ...)`), which fires **before** `change`. At that
point `eraEmpSubview` hasn't been updated yet (that only happens in the
checkbox's own `change` handler), so the premature `input`-time refresh reset
`checked` back to `false` before `change` ever ran — meaning a real user click
silently failed to select either option. Fixed by moving the checkbox sync
out of `eraEmpRefreshFlow()` into `eraEmpApplySubviewVisibility()` instead,
which only ever runs after `eraEmpSubview` has actually been updated (from
the checkbox's own `change` handler, the Dashboard popup, or history Edit).

## Files touched

- `public/index.html`:
  - `#era_emp_entryChooser` markup: two checkboxes instead of two buttons.
  - `eraEmpNhHidesSharedLocation()`: also hides Location when no subview is
    picked yet, not just `"newHire"`.
  - `eraEmpRefreshFlow()`: chooser visibility no longer hides on a subview
    pick; added `eraSyncKLocationGroupVisibility()`/
    `eraSyncSharedTopCardVisibility()` calls; removed the (buggy) checkbox
    checked-sync.
  - `eraEmpApplySubviewVisibility()`: added the checkbox checked-sync here
    instead.
  - Click wiring: mutually-exclusive `change` listeners on the two
    checkboxes, replacing the old buttons' `click` listeners.
  - Sidebar button comment and the "Employee subview fallback" removal
    comment updated for wording accuracy (checkboxes, not buttons).

## Verified

`node --check` on the extracted script block. Live in a static preview
(`http-server public`, no Firebase emulator needed — this is pure
client-side DOM/JS, no Firestore/Auth/Functions calls involved). Sign-in
screen and `#app` were bypassed via direct `style.display` overrides so the
embed's real markup/logic could be exercised directly (same environment
limitation as the earlier pass's own verification note):

- Entering Employee mode with no email: chooser hidden, Location hidden,
  nothing above Requestor Email.
- Typing a valid email: chooser reveals, both boxes unchecked, Location
  still hidden.
- Real `.click()` on New Hire: checkbox checks, wrap shows, Location stays
  hidden, chooser stays visible (End Assignment box unchecked, still
  clickable).
- Real `.click()` on End Assignment (while New Hire still showing): New
  Hire unchecks/hides, End Assignment checks/shows, **Location reappears**.
- Real `.click()` back on New Hire: switches back correctly, Requestor
  Email value preserved throughout every switch.
- Typed session data (Employee Name) inside End Assignment survives a
  simulated sidebar re-click reset (`eraSetEmployeeSubview(null)`, which
  clears the selection/hides both wraps but not the data) and reappears
  when End Assignment is re-picked.
- Unchecking the active checkbox (both now unchecked) hides both wraps and
  Location again, chooser stays visible.

No new console errors versus the pre-existing (environment-only) Firestore
connectivity ones.
