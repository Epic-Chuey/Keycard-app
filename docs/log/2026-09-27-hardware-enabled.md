# 2026-09-27 — Hardware tab enabled (sidebar/nav/Dashboard)

## What changed

Huy pasted a short written spec, "Cubework Email Request > Hardware":

1. Enable Hardware on the left sidebar, no dropdown/submenu — clicking it opens the Hardware content view directly.
2. Clicking the Dashboard's Hardware card opens a popup that uses the existing Hardware submenu buttons (same names/actions), not a new duplicate set.
3. "Match Software Behavior" — same navigation, popup, sizing, styling, and interaction as the Software tab's own enable pass earlier this same day ([2026-09-27-software-enabled.md](2026-09-27-software-enabled.md)).

Followed that earlier pass's pattern exactly rather than re-deriving one:

### Sidebar + nav enable (`public/index.html`)

- Removed `disabled`/`aria-disabled`/`title="Coming soon"` from the sidebar's Hardware `.tab-sub` button and from `era_hw_tabDropdown` (cosmetic only — `#era_tabs` is `display:none` app-wide already, kept only as `eraSwitchToModeTab`'s internal lookup target, same as Software's own dropdown).
- `ERA_NAV_ENABLED_MODES` gained `hardware:1`.

### `printer` was silently never enabled — fixed as part of this pass

Testing this pass's own Printer picks in a live preview surfaced a real, pre-existing bug: `printer` had never been added to `ERA_NAV_ENABLED_MODES`, in any prior pass (not even Software's, since Printer was only ever reachable through the still-disabled Hardware ▾ menu before now). Every one of Hardware's Printer buttons — the "Printer" direct pick, its Cubework/Tenant quick-picks, and now this pass's own content-view/Dashboard-popup buttons — preset Printer's checkboxes via `eraActivateMode("printer",...)` but that call hit the `ERA_NAV_ENABLED_MODES` guard and returned before ever toggling the visible mode. Exact same silent-failure shape as the Laptop/Phone bug Software's own pass caught and fixed. Added `printer:1` alongside `hardware:1`.

### Hardware content view (`public/index.html`, `era_hw_card`/`era_hw_viewGroup`)

New flat, always-visible button list inside a new `era_hw_card` (`data-mode="hardware"`), grouped by category — same "plain sections, no hover-cascade" shape as Software's `era_ap_viewGroup`, and reusing its exact `era-ap-view-*` CSS classes rather than duplicating that stylesheet block for a second mode:

- **AP/Node / Camera / NVR** — the 3 pre-existing placeholder actions each (New/Troubleshoot/Replacement), forwarding (`.click()`) into their matching `era_hw_tabDropdownMenu` `.era-hw-leaf[data-hw-action]` — no field form exists for these yet (pre-existing gap, not something this pass builds).
- **Laptop/Phone** — New Hire (placeholder) + Laptop/Phone (real leaves), forwarding into `.era-hw-leaf`/`.era-hw-realleaf[data-hw-realmode]` the same way.
- **Printer** — a direct "Printer" pick (no preset) plus Cubework (Setup New Printer/Troubleshoot/New-Replace) and Tenant (Troubleshoot) sub-groups, each forwarding into `era_pr_tabDropdown`'s own label or `era_pr_tabDropdownMenu`'s `.era-tab-dropdown-item[data-pr-serves][data-pr-action]`. Printer's Cubework/Tenant split needed its own small sub-heading (new, generic `.era-ap-view-subheading` CSS rule) since "Troubleshoot" is a real action name under both groups and Huy's spec asked to preserve existing button names verbatim rather than inventing "(Cubework)"/"(Tenant)" suffixes.

`eraApplyAccessGating()` gained a matching sync pass for `era_hw_viewGroup`. Unlike Software (one leaf shape, one serves value), Hardware's placeholder categories are gated at the whole-category level (no per-leaf permission), so a small `eraHwLeafVisible()` helper walks a target element's ancestor chain checking for any inline `display:none` rather than reading the leaf's own `style.display` alone — covers the category-level hide, the Laptop/Phone realleaf-level hide, and Printer's per-serves/action hide, all already applied earlier in the same function.

No new field form was built for AP/Node/Camera/NVR/New Hire — picking one of those still just records `window.eraLastHardwareSelection`, same as before this pass (the button forwards to the exact same placeholder leaf, unchanged).

### Dashboard Hardware popup (`public/index.html`, `era_hardwareDashPopup`)

Same `era-ap-popup-group` panel Software's popup defined, reused (own ID-scoped CSS override only) rather than duplicated — 5 category groups instead of Software's 2 device groups, plus Printer's own Cubework/Tenant sub-split, so it's a noticeably taller popup: made scrollable (`max-height:82vh; overflow-y:auto`, scoped to `#era_hardwareDashPopup .era-emp-dash-popup`) rather than letting it overflow a short window.

Hardware's Dashboard card gained `data-dash-open="hardware"`; the existing dispatcher gained a `"hardware"` case calling `eraOpenHardwareDashPopup()`. Every popup button forwards into `era_hw_viewGroup`'s own matching button (one hop), which forwards again into the real leaf (a second hop) — same two-hop forwarding chain as Software, generalized into one small `forward()` helper since Hardware's popup has four different button "shapes" (plain action / realmode / printer-direct / printer serves+action) instead of Software's one.

### No leak-fixing needed this pass

Checked for the two leak classes Software's own pass had to fix:

- **Shared Location card** — `eraIsHardwareFamilyMode()` already included `_==="hardware"` before this pass (added back in the original 2026-09-02 Hardware-menu work), so the card was already correctly hidden for this mode. Nothing to change.
- **Stray legacy submit button** — `era_hw_card` is brand new; there's no old form living inside it and no `eraWireProgressiveReveal("hardware")` call anywhere (that function is only ever wired for `["app"]`), so there was nothing for a click inside the new button list to leak open.

## Verification

- `node --check` on the "CW Email Request embed logic" script block extracted from `public/index.html` (same method the Hardware-menu doc's own prior pass used) — passes.
- Live-tested in the browser (`static-preview` in `.claude/launch.json`, `http-server` over `public/`, no emulator backend reachable in the sandbox): sign-in screen bypassed via the console (`#signInScreen`/`#app`/`#emailRequestAttachmentsEmbedView` display toggled directly, no data touched), same convention prior 2026-09-27 log entries used.
- Confirmed: sidebar Hardware click opens the content view directly (no dropdown) with all 17 buttons rendered across 5 category sections.
- Confirmed each button shape forwards correctly: an AP/Node placeholder pick records `eraLastHardwareSelection` without changing the visible mode; Laptop/Phone realmode picks switch into the real Laptop/Phone cards; Printer's Cubework/Tenant picks preset the right checkboxes (`era_pr_cubework`/`era_pr_troubleshoot`/`era_pr_tenant`) **and** switch into the real Printer card (only true after the `ERA_NAV_ENABLED_MODES` fix above — confirmed broken beforehand, then confirmed fixed).
- Confirmed the Dashboard's Hardware card opens the popup, and a popup pick (Phone realmode, and separately a Printer/Tenant/Troubleshoot pick) closes the popup and forwards all the way through to the real tab, matching the content-view-only path.
- Confirmed access gating end-to-end with mocked `window.eraHasBranch`/`window.eraHasLeaf` (granted only `HARDWARE.CAMERA` and `HARDWARE.LAPTOP_PHONE.LAPTOP`): AP/Node and NVR buttons/sections hidden, Camera visible, New Hire visible (whole-category grant, no per-leaf filtering — matches the pre-existing dropdown's own documented behavior), Laptop visible, **Phone hidden despite its category being granted** (per-leaf `LAPTOP_PHONE.PHONE` denial correctly layered under the category-level allow), Printer button/section hidden (category not granted).
- No new console errors beyond the expected `FirebaseError: Missing or insufficient permissions` from the unauthenticated sandbox.
