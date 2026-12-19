# 2026-10-22 — Layout: "Camera Plan" theme

**Ask (Huy):** make the Layout tab look like `Network Map/Meet Savani Layout.html` (the CAMERA·PLAN tool): its colours, buttons and fonts. Chosen: add it as a **third theme** (Dark and Light stay), chrome and panels only (no header bar).

**Change** (only `public/network-map/network-map-tool.js`): the theme button now cycles dark → light → **camera** (label "CAM"), stored in `netmap_theme` as before (unknown values fall back to dark). One commented CSS block at the end of `NMT_CSS`, all scoped to `:host([data-theme="camera"])`, so Dark/Light are untouched (verified: same radius/font/background as before):
- Palette from the Savani file: bg `#07090a`, panels `#0c1012`/`#11171a`, lines `#1c2429`/`#2a363d`, text `#d4dcd6`/`#8a978f`/`#5a6661`, accent `#8aff5a`, danger `#ff4d6a`.
- Font: JetBrains Mono. A Shadow DOM can't register `@font-face`, so `ensureCameraFont()` appends one non-blocking Google Fonts `<link>` (`id="nmt-jbmono-font"`) to the host page's `<head>`, only when Camera is applied.
- Buttons: square, 10px uppercase letter-spaced; active/Shapes tab = solid green with glow and dark text; Export = solid green; destructive buttons (inline `#e5484d` border) turn red on hover. Native file inputs get a matching `::file-selector-button`.
- Headings: 10px/.22em muted with a rule between sections; fields square with green focus border; canvas = faint 24px green grid instead of the checkerboard; Shapes toolbar, modals, Location menu, tooltip square; selected-marker highlight turns green.
- The top bar's spacing/letter-spacing is tightened in Camera so it still fits a ~680px canvas.
- Not themed on purpose: marker, shape and status colours, marker labels, exports.

**Verified** in a harness page at 1300px: three-way cycle, persisted value, JetBrains Mono applied, Camera screenshots (panels, Shapes 2 toolbar, marker selected, Status colors modal). Light/Dark checked by computed style, not by eye. Not checked at narrow canvas widths below the 900px shell minimum.
