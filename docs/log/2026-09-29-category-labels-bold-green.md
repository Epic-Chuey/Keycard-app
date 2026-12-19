# 2026-09-29 — Category labels bold + green

Per Huy's spec: Keycard, Wi-Fi, Employee, Software, Hardware shown as content/category names are bold and use the theme's existing `--green` (no new color).

## Where it applies (`public/index.html`)

- Dashboard card titles (`<h3 class="era-cat-label">`; the `h3:hover` variant is covered too, since older rules reset/recolored it on hover).
- Dashboard popup titles — only the name is wrapped (`<h3><span class="era-cat-label">Keycard</span> Request</h3>`), "Request" stays as-is.
- Landing-screen titles (`.era-ap-landing-title`: `color: var(--green)`, already weight 800).

One shared rule: `.era-cat-label { color: var(--green); font-weight: 700 }`, scoped under `#emailRequestAttachmentsEmbedView`.

## Not changed

Sidebar navigation items (navigation controls, not content labels), the "X Submission" history headings/buttons, and all layout/spacing/behavior.

## Verification

Preview: computed color `rgb(56,212,48)` (= `--green` `#38d430`), weight 700/800 on all 5 Dashboard titles, 5 popup names, and the Keycard/Software landing titles.
