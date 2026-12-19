# Employee sidebar: Requestor Email entry chooser (2026-09-27)

Per Huy's written spec ("Cubework Email Request > Side Navigation > Employee —
Update the Employee side-navigation workflow").

## What changed

Clicking Employee in the side navigation no longer jumps straight into the New
Hire wizard. It now opens an entry screen inside the Employee card:

1. Only the shared **Requestor Email** field shows at first.
2. Once that email passes the existing `eraEmpRequesterReady()` check, two
   buttons appear — **New Hire** and **End Assignment**.
3. Picking either calls `window.eraSetEmployeeSubview()` (unchanged — the same
   function the Dashboard popup and Employee Submission history's Edit action
   already used) to reveal that subview's own wrap and hide the chooser.

Both workflows are otherwise untouched: same fields, restrictions, checkboxes,
Save/Preview/Pending behavior, and Preview/Submit pipeline as before. The
Requestor Email typed into the entry screen carries straight into whichever
workflow is picked "for free" — New Hire and End Assignment already read the
same one `#era_emp_requesterEmail` element (they always shared it; only the
in-card session action-pick differed pre-2026-09-26), so no copy/hand-off step
was needed.

The sidebar's Employee button (`data-emp-subview=""` now, was `="newHire"`)
resets `eraEmpSubview` to `null` on **every** click, including a re-click while
already mid-workflow — landing back on the entry chooser each time, per spec
("When the user clicks Employee in the side navigation... do not immediately
open New Hire or End Assignment"). No field values are cleared by this reset;
only which wrap is visible changes.

The Dashboard's Employee card popup (New Hire / End Assignment) is unaffected
— it still sets a subview directly and skips the chooser, same as before.

## Why the old "open Dashboard popup as a fallback" code was removed

`eraActivateMode()` used to auto-open the Dashboard's floating popup whenever
Employee mode activated with no subview picked yet — a safety net for "some
unanticipated path," since every real caller at the time (sidebar, Dashboard,
history Edit) already set a subview before switching mode. Now that the
sidebar deliberately leaves the subview unset on every click, that fallback
would have popped the floating modal on top of the new inline chooser on every
single sidebar visit. Removed; the inline chooser is the single answer for
"Employee mode, no subview chosen yet" going forward, for every entry path.

## Files touched

- `public/index.html`:
  - Sidebar button: `data-emp-subview="newHire"` → `data-emp-subview=""`
    (present-but-empty marker), comment updated.
  - New `#era_emp_entryChooser` markup (New Hire / End Assignment buttons)
    inside `#era_emp_card`, between the shared Requestor Email field and the
    New Hire/End Assignment wraps.
  - `eraEmpRefreshFlow()` — added the chooser's visibility toggle (hidden
    until Requestor Email is ready, or once a subview is picked).
  - New click wiring for `#era_emp_entryChooser [data-emp-entry-choice]`,
    same one-listener-per-button idiom as the Dashboard popups.
  - Removed the `eraActivateMode()` fallback that auto-opened
    `eraOpenEmpDashPopup()` for "Employee mode, no subview yet" (see above).
- `src/app.js` — sidebar click handler now checks
  `btn.hasAttribute("data-emp-subview")` (not truthiness) and calls
  `eraSetEmployeeSubview(empSubview || null)`, so an empty attribute still
  resets the subview instead of being skipped. Rebuilt into `public/app.js`
  via `npm run build`.

## Verified

`node --check` on both edited JS files, then `npm run build`. Live in the
Firebase emulator preview (`firebase emulators:start`, hosting on :5000):
sign-in itself couldn't complete in this sandboxed preview (the browser pane
only tunnels the hosting port, so calls to the Auth/Functions/Firestore
emulator ports fail with `net::ERR_FAILED` — an environment limitation, not
an app bug), but `#era_emp_card`, `#era_emp_entryChooser`, and
`window.eraGoToMode`/`window.eraSetEmployeeSubview` are all present in the DOM
before sign-in, so the actual logic was exercised directly:
- `eraGoToMode("employee")` with no subview → chooser hidden, email empty.
- Typing/dispatching a valid email → chooser reveals (both buttons present).
- Clicking New Hire → chooser hides, New Hire wrap shows, End Assignment wrap
  stays hidden, email value carried over unchanged.
- Simulating the sidebar's new reset (`eraSetEmployeeSubview(null)` then
  `eraGoToMode("employee")` again) → chooser reappears, New Hire wrap hides,
  email value still preserved.
- Clicking End Assignment from the chooser → symmetric result (End Assignment
  wrap shows, New Hire wrap hidden, email carried over).
No new console errors versus the pre-existing (environment-only) Firestore
connectivity ones.
