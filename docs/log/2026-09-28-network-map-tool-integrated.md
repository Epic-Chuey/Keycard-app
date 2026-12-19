# 2026-09-28 — Network Map Tool V0.5 integrated

## What changed

Huy pasted a spec to integrate `Network Map/Network_Map_Tool_v0.5.html` as a top-level, Admin/Full-Admin-only sidebar item under Roadmap, natively (not an iframe/new window), original file kept.

- **Nav:** new `#networkMapTabBtn` after Roadmap (not inside Cubework Email Request's sub-nav); long label wraps via the existing `.tab-label{white-space:normal}`, verified unclipped.
- **Permissions:** "Admin and Full Admin" mapped to the only two things the role system has: the owner account and the `full` role → `canSeeNetworkMap()` = `isOwner() || isFullAccess()`. Not added to `MANAGEABLE_TABS` (no per-user grant; `canSeeTab()` bypassed for it), so no existing feature's permissions changed. Enforced in nav visibility, click handler, sign-in landing fallback, and again inside `mountNetworkMap()` before/after the script loads.
- **Integration:** Shadow DOM component (`public/network-map/network-map-tool.js`, lazy-loaded) rather than an iframe or a wholesale CSS/JS rewrite — the source has host-colliding ids (`#app`, `#themeToggleBtn`), classes (`.panel`, `.row`, `.icon`, `.label`, `.chip`, …), bare `button`/`select`/`input` CSS, `html[data-theme]`, and document-level key handlers. Script kept near-verbatim behind a `document` shim; documented deviations (theme → `:host`, key handler gated on visibility, print via hidden iframe, lazy SheetJS/pdf.js via the app's loaders — `window.ensureXLSX` newly bridged).
- **Deploy:** `firebase.json` gets `no-cache` for `/network-map/**`. No new Firebase project/site.

Full mechanics: [network-map-tool.md](../network-map-tool.md).

## Verified

Static preview, view driven through the same mount path `app.js` uses (Firebase sign-in wasn't workable in the Browser pane — see below): background load, marker placement, detail edit, Ctrl+Z, theme toggle isolated from `<html data-theme>`, Save → localStorage, Excel import (lazy SheetJS + column mapping), tooltip, JSON + PNG export, modal over the sidebar, keyboard shortcuts inert while hidden, no page-level horizontal overflow at 800px; signed-out visitors get a hidden nav item/view and the script is never requested.

**Not verified end-to-end:** the real sign-in → role → click path (the Browser pane blocked its calls to the emulators' Functions/Auth ports, so the `preview.full`/`preview.view` seed accounts couldn't sign in) and Print's dialog. The gating logic was verified by code review only — worth one click-through after deploy as a Full-access account and a View/Edit account.
