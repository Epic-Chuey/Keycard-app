# 2026-09-29 — Landing screens extended to Keycard, Wi-Fi, Employee, Hardware

Follow-up to [software-landing-screen](2026-09-29-software-landing-screen.md): Huy liked it and asked for the same treatment on the other four sidebar entries.

## What changed

- **Hardware** — `era_hw_viewGroup` already was a content view like Software's; it just gained the shared `.era-landing-view` class + a "Hardware / Select a hardware request type to continue." header. The Software CSS was generalized from `#era_ap_viewGroup` to `.era-landing-view` (flex-wrap + centered cards with `--era-cols`, default 3, so a short last row stays centered; 2 cols ≤720px, 1 col ≤440px). Plain `hardware` mode also hides the shared Location/Requester card now (`eraSyncSharedTopCardVisibility()`), which was leaking an empty 38px box above the screen — same fix `app` got on 2026-09-27.
- **Keycard / Wi-Fi / Employee** — these have real forms, so their landings are separate screens (`#era_landing_keycard|wifi|employee`, `.era-landing-screen`) shown in front of the form only when the **sidebar** entry is clicked: `src/app.js` now calls `window.eraGoToMode(mode, true)`; `eraGoToMode` runs the normal mode switch, then `eraShowLanding(mode)` sets `.era-landing-active` + `data-landing` on the embed root. CSS (`!important`) hides every `.era-mode-fields` card, `#era_sharedTopCard`, `#era_k_servesCard` and `#era_submitBtn` while a landing is up and shows just that screen. `eraActivateMode()` clears the flag on any real mode switch.
- Cards: Keycard — Activate / De-Activate / Replacement / Troubleshoot / Transfer / Request Blank Keycard (3 cols); Wi-Fi — Create Wi-Fi / Troubleshoot / De-Activate / Transfer (2 cols); Employee — New Hire / End Assignment (2 cols). Each card `.click()`s the matching button in that mode's existing Dashboard popup (`data-keycard-popup-choice` / `data-wifi-popup-choice` / `data-emp-popup-choice`), so mode switch + preset logic is reused, not copied. Keycard cards are hidden per `eraCanDoKeycardActionCompat()` (same gating as Card N's Action select).
- Dashboard cards/popups, history restore/Edit (`eraGoToMode(mode)` without the flag) still go straight to the form.

## Behavior notes

- Employee's inline entry chooser (Requestor Email → New Hire/End Assignment checkboxes) is no longer reachable from the sidebar (the landing replaces it); it is left in place, unreachable, like other superseded UI.
- Re-clicking a sidebar entry mid-workflow shows the landing again (no data cleared); picking a Keycard/Wi-Fi action then targets the first entry still unset, else adds a new one — the Dashboard popup's existing behavior.
- Keycard after picking shows the Requester Email first (progressive disclosure), with the action already preset on Card 1.

## Verification

Static preview, sign-in bypassed: each of the five `eraGoToMode(x,true)` shows only its landing / content view; picking Keycard→Activate presets `activate`, Wi-Fi→Create activates the Create button, Employee→New Hire opens `era_emp_card` with the landing cleared; re-clicking Employee returns to the landing. `src/app.js` rebuilt (`npm run build`), both files `node --check` clean.
