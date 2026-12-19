# Employee sidebar: dropdown menu removed (2026-09-27)

Per Huy's request ("Cubework Email Request > Employee > Side Navigation: 1. Hide the drop down menu").

## What changed

The sidebar's Employee row (added 2026-09-26 as part of the New Hire/End Assignment
split) was a disclosure parent — clicking it toggled a caret and expanded/collapsed
two children, New Hire and End Assignment. That parent + children submenu is gone.
Employee is now a flat `.tab-sub` button, the same shape as Dashboard/Keycard/Wi-Fi
— clicking it opens the New Hire wizard directly (`data-emp-subview="newHire"`),
matching how Keycard's own dropdown was removed on 2026-09-22 in favor of opening
its form directly.

End Assignment is no longer reachable from the sidebar. It's still reachable from
the Dashboard's Employee card popup (2-button popup: New Hire / End Assignment),
which is untouched by this change.

## Files touched

- `public/index.html` — sidebar markup: `#appSwitcherEmpGroup`/`#appSwitcherEmpParent`/
  `#appSwitcherEmpChildren` replaced with a single flat button carrying
  `data-era-mode="employee" data-emp-subview="newHire"`. Removed the now-dead
  `.tab-sub-parent`/`.tab-sub-children`/`.tab-sub-caret` CSS. `eraActivateMode()`'s
  sidebar-highlight-sync selector dropped its `:not(.tab-sub-child)` exclusion
  (no longer any element carries that class). `eraEmpApplySubviewVisibility()`
  dropped the block that expanded `#appSwitcherEmpChildren`/highlighted whichever
  child matched the active subview (those elements no longer exist).
- `src/app.js` — removed the `#appSwitcherEmpParent` disclosure-toggle handler
  from the `appSwitcherEl` click listener (rebuilt into `public/app.js` via
  `npm run build`).

## Verified

Loaded the static preview (`http-server public`), forced `#app` visible past the
sign-in gate (dev-only DOM override, not a real auth bypass) to screenshot the
sidebar: Employee renders as a plain row, no caret, same look as Keycard/Wi-Fi,
with no leftover dropdown children.
