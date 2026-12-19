# 2026-09-29 — Software landing/selection screen

## What changed

Huy asked for the Software sidebar entry to open a polished, centered selection screen instead of the cramped chip list from the 2026-09-27 pass ([software-enabled](2026-09-27-software-enabled.md)). Presentation only — no routing, form, or gating logic touched.

`public/index.html`:

- `era_ap_viewGroup` gained a header (`.era-ap-landing-head`: "Software" title + "Select a software request type to continue.").
- New CSS block ("Software landing screen") restyles the existing Laptop/Phone sections: a centered column (max 860px, vertically centered via `min-height`), centered section headings, and a 3-column grid of large cards (76px tall, 14px radius, `--surface`/`--border`) with a green-border + `--green-50` + lift hover, a pressed state, and a `:focus-visible` ring. Grid collapses to 2 columns ≤720px and 1 column ≤440px.
- `#era_ap_card`'s own white bubble/border is made transparent so the screen doesn't read as an empty form container.
- Every rule is scoped by `#era_ap_viewGroup`/`#era_ap_card`: Hardware's `era_hw_viewGroup` shares the generic `.era-ap-view-*` classes and keeps its compact look.

Buttons keep their `data-ap-view-device`/`data-ap-view-action` attributes, so the forwarding into the real Laptop/Phone leaves, `eraApplyAccessGating()` visibility sync, and the Dashboard Software popup are unchanged. Return path: clicking Software in the sidebar again (existing pattern) — no new back button.

## Verification

Static preview (`static-preview`, sign-in bypassed via console): screen renders centered with title, subtitle, and Laptop/Phone card grids in the CubeWork theme. `public/app.js` untouched, no build needed.
