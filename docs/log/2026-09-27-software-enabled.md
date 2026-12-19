# 2026-09-27 — Software tab enabled (sidebar/nav/Dashboard)

## What changed

Huy pasted a short spec: enable Software in the left sidebar (no dropdown/submenu, clicking it opens the content view directly), and make the Dashboard's Software card open a popup that reuses the existing Software submenu buttons (no duplicate buttons or a new submenu structure).

Checked the code first: Software already had two unrelated, both-hidden pieces of UI —

1. `era_ap_card` — the original standalone "Application/Software" request form (`era_ap_actionGroup`'s New Install/Troubleshoot checkboxes, `era_ap_simpleBody`'s free-text entries, its own "Software Submission" button), permanently `era-field-hidden` since 2026-09-09.
2. The Software ▾ hover-cascade (`era_ap_tabDropdown`/`era_ap_tabDropdownMenu`, inside the now globally `#era_tabs`-hidden top nav) — Cubework → Laptop/Phone → 6 actions each (New Install/Troubleshoot/Remove/Access HikCentral/Access Unifi/Access App.CW.Com), each a real leaf that presets the target tab's fields and calls `eraActivateMode()` into the real Laptop/Phone tabs.

Asked Huy which of these should be "the Software content view" reached from the sidebar — he picked showing the Laptop/Phone action buttons (option 2's buttons, surfaced as a flat always-visible list instead of a hover menu), reused as-is in the Dashboard popup too, rather than reviving the old generic form.

### Sidebar + nav enable (`public/index.html`)

- Removed `disabled`/`aria-disabled`/`title="Coming soon"` from the sidebar's Software `.tab-sub` button and from `era_ap_tabDropdown` (cosmetic only — that whole bar is `display:none` app-wide already, kept only as `eraSwitchToModeTab`'s internal lookup target).
- `ERA_NAV_ENABLED_MODES` gained `app:1`, **and** `laptop:1`/`phone:1` — the latter two were never enabled before (only reachable via the also-still-disabled Hardware ▾ menu), so without them every one of Software's buttons silently preset the target card's fields but never actually switched the visible mode (`eraActivateMode("laptop"/"phone",...)` hit the same guard and returned early). Caught this in the live preview: the Cubework checkbox got set but the page never left the Software view. Hardware and Printer stay disabled — neither gained a route.

### Software content view (`public/index.html`, `era_ap_viewGroup`)

- New flat button list inside `era_ap_card`, grouped "Laptop"/"Phone" headings, 6 buttons each — same labels as the hover-cascade leaves. Each button forwards (`.click()`) to its matching real `era-hw-realleaf[data-ap-device][data-ap-action]` in `era_ap_tabDropdownMenu` instead of reimplementing that leaf's preset+`eraActivateMode` routing.
- `eraApplyAccessGating()` gained a matching sync pass: each `era_ap_viewGroup` button's own visibility mirrors its real leaf's `style.display` (same "read the real element's own decision" convention the Dashboard popups already use), and a Laptop/Phone section hides itself once every button under it is gated off.
- `era_ap_card`'s permanent `era-field-hidden` was removed (now a plain `era-mode-fields` card like every other mode).

### Dashboard Software popup (`public/index.html`, `era_softwareDashPopup`)

- Same pattern as the Employee/Wi-Fi/Keycard Dashboard popups, but its own two-section panel (`era-ap-popup-group`) instead of the shared single-row `.era-emp-dash-popup-actions` — 12 picks with only 6 distinct labels (Laptop and Phone share the same 6 action names) need the device grouping kept visible, or two identical-looking button sets would be unreadable in one flat row.
- Software's Dashboard card gained `data-dash-open="app"`; the existing dispatcher gained an `"app"` case calling `eraOpenSoftwareDashPopup()`.
- Each popup button forwards into `era_ap_viewGroup`'s own matching button (one hop), which forwards again into the real leaf (a second hop) — no new device/action routing logic, just two forwarding layers reusing the one real implementation.

### Fixing the leaks enabling "app" mode exposed

Enabling the mode surfaced two pieces of dead/legacy UI that were previously unreachable and so never visibly broken:

- **The shared request-level Location card.** `eraSyncKLocationGroupVisibility()`/`eraSyncSharedTopCardVisibility()` didn't know about `"app"` mode, so it showed above the Laptop/Phone button list with nothing to do (whichever of Laptop/Phone gets picked already has its own Location field). Added `_==="app"` to both hide conditions, same reasoning as Employee's own entry-chooser hide.
- **`era_ap_submitBtn` ("Software Submission").** The pre-existing `eraWireProgressiveReveal("app")` (2026-09-08, originally scoped to the old `era_ap_actionGroup`/`era_ap_simpleBody` form) listens for any `input`/`change`/`focusin` inside the whole `era_ap_card` section, capture-phase — including a click on a new `era_ap_viewGroup` button — and permanently reveals this button once triggered. Caught in the live preview: clicking "New Install" made "Software Submission" appear at the bottom of the page. Fixed by adding `era-field-hidden` directly onto `era_ap_submitBtn` (its `!important` wins over the progressive-reveal class toggle, same as `era_ap_actionGroup`/`era_ap_simpleBody` already do) rather than touching the dead wiring itself, since that old form has no reachable path regardless.

## Verification

- Live-tested in the browser (`static-preview` in `.claude/launch.json`, `http-server` over `public/`, no emulator backend reachable in the sandbox): sign-in screen bypassed via the console (`#signInScreen`/`#app`/`#emailRequestAttachmentsEmbedView`/`era_ap_card` display toggled directly, no data touched), same convention prior 2026-09-27 log entries used.
- Confirmed: sidebar Software click opens the content view directly (no dropdown), showing only the Laptop/Phone button groups — no stray Location field or Submission button. Clicking a content-view button (Laptop → New Install) switches straight into the real Laptop tab with Cubework checked and Request Type "New Laptop". Clicking the Dashboard's Software card opens the 2-section popup; picking Phone → Access App.CW.Com switches into the real Phone tab with Cubework checked and Action "Access App.CW.Com".
- Regression spot-check: Keycard, Wi-Fi, and Employee all still render their own Requestor/Requester Email screens unchanged after the `eraSyncKLocationGroupVisibility()`/`eraSyncSharedTopCardVisibility()` edits.
- No new console errors beyond the expected `FirebaseError: Missing or insufficient permissions` from the unauthenticated sandbox.
