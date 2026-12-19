# Network Map Tool V0.5

> Part of the [documentation map](../CLAUDE.md#documentation-map). Read [architecture-core.md](architecture-core.md) and [pitfalls.md](pitfalls.md) first.

A top-level sidebar item ("Network Map Tool V0.5", directly under Roadmap, 🌐) hosting a device-overlay drawing tool: upload a floor plan (PNG/JPG/SVG/PDF), place device markers (Camera / Access Point / IDF Cage / Access Panel / custom types), import Excel/CSV device data, draw switch topology, build a map key, export PNG/JPEG/JSON. It is **client-side** apart from the optional online **Locations** store (see below; no other Firestore/callable use). Layouts persist in the browser (`localStorage` key `netmap_layout_v4`, theme in `netmap_theme`) or as exported JSON.

## Files

| File | Role |
|---|---|
| `Network Map/Network_Map_Tool_v0.5.html` | The original standalone tool. **Kept untouched** as the reference/source. |
| `public/network-map/network-map-tool.js` | Deployed component, generated from the original (see below). Classic script, exposes `window.NetworkMapTool.mount(container) -> { onShow(), onHide() }`. |
| `public/index.html` | `#networkMapTabBtn` (sidebar button, `display:none` until sign-in resolves) and `#networkMapView > #networkMapMount` (empty mount point). |
| `src/app.js` | `NETWORK_MAP_APP_KEY`, `canSeeNetworkMap()`, `mountNetworkMap()`, plus the special-casing listed under Access below. |
| `firebase.json` | `/network-map/**` served `Cache-Control: no-cache` (same as `app.js`/`index.html`). |

`Network Map/network_map_layout_8119_Exchange_Office.json` is a sample exported layout, not loaded by anything.

## Access

**Per-user grant, opt-in only (2026-09-29; was owner + `full` role before).** "Network Map Tool" is a regular `MANAGEABLE_TABS` entry (key `networkMap`, listed directly under Roadmap in Manage Access, client and `functions/index.js` copies) — same checkbox, All/None buttons, new-user row, per-user editor and bulk Grant/Revoke as every other tab. `canSeeNetworkMap()` = `isOwner() || (Array.isArray(currentUserTabs) && currentUserTabs.includes("networkMap"))` — stricter than `canSeeTab()`: a `null` ("unrestricted") tabs list does **not** imply it, and role alone (even `full`) no longer grants it. It's never granted implicitly: new users start unchecked (the `addAuthorizedUser` new-doc default and OTP's `OTP_BASIC_TABS` only add `emailRequestAttachmentsEmbed`); the Manage Access null-tabs display expansion skips it (`ACCESS_TABS_NEVER_IMPLIED` in `src/app.js`); and `migrateAccessControlPermissions`' legacy tabs backfill leaves it out (`MANAGEABLE_TABS_NEVER_IMPLIED` in `functions/index.js`). Enforced at four points in `src/app.js`:

1. Sign-in nav loop: button hidden unless `canSeeNetworkMap()`.
2. Sidebar click handler: returns early if not permitted.
3. Sign-in landing logic: a stale `currentApp === networkMap` from a previous session falls back to Roadmap/first visible tab.
4. `mountNetworkMap()` re-checks (before *and* after the script loads) — the tool's script and markup are **never requested** for anyone else.

The tool has no backend data, so there is nothing for Firestore rules/callables to protect; the client gate governs UI + script loading only. The script file itself is a public static asset on Hosting (like every other file under `public/`) — anyone who guesses the URL can download the code, but it contains no data and is inert without the mount.

## How it is integrated (native, Shadow DOM — not an iframe)

The tool assumes it owns the whole page (`body`/`button`/`*` CSS, `:root` variables, global ids like `#app`, `#tooltip`, `#themeToggleBtn` — `#app` and `#themeToggleBtn` collide with the host's own ids — `html[data-theme]`, document-level key handlers). Rather than rewriting hundreds of selectors, `mount()` attaches an open **shadow root** to a `div.nmt-host` inside `#networkMapMount` and renders the tool's CSS + markup there:

- CSS and ids are fully isolated both ways (host tag rules like `button`/`select`/`input` can't leak in; the tool's can't leak out).
- The original script is embedded near-verbatim inside `init(root, hostEl, shell)`, which **shadows `document` with a thin shim** (`getElementById`/`querySelectorAll` route into the shadow root; `body` → the shell element; `documentElement` → the host element; `activeElement` → the shadow-aware one). This keeps the diff against the source tiny and makes a future v0.6 re-import mechanical.
- Explicit deviations from the source (all commented in the file header): `:root` / `html[data-theme="light"]` → `:host` / `:host([data-theme="light"])` (the tool's own dark/light toggle works, and no longer writes `data-theme` onto `<html>`, which the host uses for its three themes); the `@media print` swap-the-page approach is replaced by `printImageInFrame()` (hidden same-page iframe — the original would print the sidebar and other views too); `pdfjsLib`/`XLSX` come from the app's lazy loaders (`window.ensurePdfJs`, and `window.ensureXLSX`, bridged in `src/app.js` for this); the document-level `keydown` handler returns early unless `isViewVisible()` (otherwise Delete/Backspace/Ctrl+C/V/Z/X would hijack the whole app while another tab is showing) and checks `root.activeElement` (a plain `document.activeElement` would report the shadow host, defeating its own "ignore typing in inputs" guard); a `resize` while hidden (0×0 canvas) sets `needsRefit`, applied in `onShow()`.
- Sizing: `.nmt-shell` is `max(560px, 100dvh - 40px)` tall with `min-width: 900px`; `#networkMapView` is `overflow-x: auto`, so a narrow window scrolls the *tool* horizontally instead of the page (verified: no page-level overflow at 800px). The 3-column grid uses `minmax(0,1fr)` for the canvas.
- State (markers, background, rules, undo stack) lives for the page session: switching to another tab hides the view (`updateAppChrome`) without unmounting, so coming back restores it. A page reload starts empty unless the user hits **Save/Load** (browser localStorage) or **Save as / Load as** (JSON file).

## Save as / Load as (2026-10-10)

The Layout panel has two pairs of buttons: **Save / Load** (browser `localStorage`, unchanged) and **Save as / Load as** (a layout `.json` file the user picks). Save as / Load as replace the old *Export JSON / Import JSON* buttons (same element ids `exportJsonBtn` / `importJsonBtn` / `importJsonFile`, same JSON format, so older exported files still load). Where the browser has the File System Access API (Chrome/Edge) they open the native Save/Open dialogs (`showSaveFilePicker` / `showOpenFilePicker`; cancelling is silent); elsewhere they fall back to an `<a download>` to `network_map_layout.json` and the hidden file input. `layoutFromText()` rejects non-JSON files and JSON that has no `markers`/`shapes`/`bgDataUrl` before `applyLayout()` touches any state. Dialogs need a user gesture, so they only work from the button clicks.

## Remove device type (2026-10-10)

Each row under **Place object** has a **×** button after the icon picker that removes that device type (built-in or custom) via `removeDeviceType()`. After a confirm it also deletes the type's placed markers, its status-colour and icon rules, its label-field list and layer toggle, and clears it as the active placing tool; the dropdowns/lists re-render. It is one `pushHistory()` step, so Undo restores the type and its markers/rules. A deliberate divergence from the v0.5 source (which can only add types).

## Shape fill is opaque (2026-10-21)

`SHAPE_FILL_OPACITY` (shape/text-box fills, on screen and in PNG/JPEG/Print export) went from 0.35 to 1, so the chosen Fill colour shows exactly (red was rendering as pink over the white floor plan). Existing saved layouts re-render with solid fills; untick **Fill** on a shape to see the plan through it.

## Select all button (2026-10-21)

**Select all** (`#selectAllBtn`, top bar right after **Fit**) selects every marker that is currently drawn: its device-type layer is ticked under Layers *and* it passes the Group filter (the same test `renderMarkers()` uses). Unticked layers are skipped, so with all layers on it selects everything. Shapes have no layer and are left out (any shape selection is cleared). The selection is the normal multi-select, so the bulk panel, drag-together, Delete and Ctrl+C/X/V work on it.

## Locations dropdown (2026-10-21)

A **Location** dropdown + **Location ▾** menu sit in the canvas top bar just before **Icon variants…**. Each entry is a full saved layout (background, markers, shapes, rules); picking one loads it (confirming first if the on-screen layout has unsaved changes — dirty = current layout JSON differs from the JSON at last save/load). The menu has **Rename…**, **Add location…** (blank layout, name + store), **Remove location**, **Save** (overwrite the selected one), **Save as…** (name + store; an existing same-name entry in that store is overwritten after a confirm), and **Store online / in this browser instead** (moves the selected location; the on-screen layout is what gets stored, the target is written before the source is removed). Online entries show a ☁ prefix. The older panel buttons (Save/Load = single browser slot, Save as/Load as = `.json` file) are unchanged. New / Load / Load as unlink the current location (`applyLayout()` calls `unlinkLocation()`), so a later Save can't overwrite it with an unrelated layout.

- **Names come from the location catalog:** the Save as / Add / Rename modal's name box is a type-ahead picker over `window.CUBEWORK_LOCATIONS` (`public/locations.js`, the same list Email Request / Roadmap / Standup use — see [location-catalog.md](location-catalog.md)). A typed name must match a catalog label (case/spacing-insensitive, saved with the catalog's exact spelling) or the action is refused with a "pick from the list" alert. Rename now uses this same modal (no store options) instead of a free-text `prompt()`. If the catalog isn't loaded the box accepts free text. Only the built-in `locations.js` list is used — locations added at runtime through Standup's `standupLocationCatalog` aren't included. Existing entries with non-catalog names keep working; they just can't be re-saved under a free-text name.
- **Camera Layout / AP/Node Layout (currently hidden):** the `#layoutKindSel` dropdown is hidden by one `display:none` in its CSS rule (the layer toggles under Layers already cover showing/hiding device types); the machinery below is intact and locations still save in the two-layout format, with everything on the Camera Layout. Remove that `display:none` to bring it back. Every location holds two layouts, switched with the `#layoutKindSel` dropdown next to the Location dropdown (`showKind()`). One is live on screen (`activeKind`), the other is stashed as JSON text in `slots`; each has its own background, markers, shapes and rules. A location is stored as `{"__nmLocationV":2,"layouts":{"camera":{…}|null,"apnode":{…}|null}}` (`locationJson()` / `parseLocationText()`); **Save / Save as / Add / Store-move write both**, and the server (`networkMapLocationSave`) is unchanged — it stores any JSON object. A location saved before this change (one bare layout) opens as its Camera Layout with an empty AP/Node Layout. Switching views clears undo history; Export/Print/PNG and the panel's Save/Load/Save as/Load as act on the **visible** view only; **New** and **Remove** blank both. Unsaved changes in either view count as dirty.
- **Local store:** `localStorage` — index `netmap_locs_v1` (`{list:[{id,name}]}`) plus one `netmap_loc_<id>` key per layout. Subject to the browser's ~5 MB cap (a big PDF background may not fit; the error suggests storing online).
- **Online store (shared with everyone who has the Layout grant):** `functions/networkMapLocations.js`, registered at the end of `functions/index.js` — callables `networkMapLocationsList` / `Get` / `Save` / `Rename` / `Delete`. Index doc in Firestore `networkMapLocations/{id}` (name, bytes, createdBy/updatedBy/updatedAt); the layout JSON (max 24 MB) in Cloud Storage `networkMapLocations/<id>.json`. Clients have no direct access (Firestore rule `read, write: if false`; Storage rules default-deny). Callables require role `view` (list/get) or `edit` (writes) **and** the `networkMap` grant (owner, or an explicit entry in `tabs`; a null list does not count). Last write wins — no conflict detection if two people edit one location.
- **Wiring:** `src/app.js` `networkMapOnlineServices()` wraps the callables and is passed as the 2nd argument of `NetworkMapTool.mount(container, services)`; with no `services` the tool hides the online option (local only).
- **Deploy:** `npm run build`, then `firebase deploy --only hosting,functions,firestore:rules`.

## New layout button (2026-10-21)

The Layout panel's first row is now **New | Save | Load**. **New** (`#newLayoutBtn`) confirms, then resets to a blank first-load state: background image, markers, shapes, imported Excel data/mapping panel, device types (back to the four built-ins via `DEFAULT_STATE_JSON`, captured right after the state block), label/status/icon rules, custom fields, map key, topology, sizes, groups, active tool, view pan/zoom, and the undo/redo history (so New itself is **not** undoable — hence the confirm). It reuses `applyLayout()` with a blank layout object, then clears what `applyLayout` doesn't touch (background, `dataById`, file inputs). Saved copies (localStorage / `.json` files) are untouched. Previously, choosing a new background file kept all old markers/labels, because the background upload only replaces the image.

## Edit placed marker ID / type (2026-10-21)

Clicking a placed marker (any built-in or custom device type) opens the detail panel, where **Type** (dropdown of all device types) and **ID** (text input) are now editable alongside Name/MAC/IP/etc. (they were read-only text). An ID change is rejected (alert + revert) if empty or already used by another marker; otherwise it is one `pushHistory()` step that also re-keys the marker's `topologyBends` entries (`"id1|id2"`) and its selection. `dataById` (imported Excel rows) is left keyed by the old ID, so a renamed marker keeps its current values and isn't re-overwritten by that import. Another deliberate divergence from the v0.5 source.

## Shape tools bar (2026-09-29)

A collapsible, draggable **Shapes** toolbar (`#shapeToolbar`) floats over the workspace with 22 drawing tools (Line, Curve, Oval, Rectangular, Polygon, Triangle, Right Triangle, Diamond, Pentagon, Hexagon, Right/Left/Up/Down Arrow, 4/5/6-Point Star, Callout, Heart, Lightning, Salute, Hand Finger Heart). Every shape rotates a smooth 360° (knob, Rotate box, ±15° buttons). A 23rd tool, Insert Text, adds in-place-edited, wrapping text boxes (a `kind:"text"` shape with the same select/move/resize/rotate/undo/save/export handling). Shapes are a second object layer (`shapes` array, rendered in `#shapeSvg` between the topology lines and the markers) that reuses the markers' undo snapshots, Save/Load + JSON (`shapes` key), PNG/JPEG export/Print (`Path2D` from the same path strings), selection, move, Delete and Ctrl+C/X/V. Toolbar position + collapsed state live in `sessionStorage` (`netmap_shape_toolbar`). **Two tabs (2026-10-22): "Shapes 1"** = the original outline toolbar (all 23 tools, optional fill) and **"Shapes 2"** = the same closed shapes drawn **solid** (20 tools: no Line/Curve/Insert Text); the header title shows the active tab, which is remembered in the same `sessionStorage` entry. A Shapes 2 shape is a normal shape with `solid:true`, `fill` = `stroke` = the toolbar Fill colour (always filled; recolour via Fill, Line adds a different outline), so save/load/export/undo need no special handling. Full write-up: [log/2026-09-29-layout-shape-tools-bar.md](log/2026-09-29-layout-shape-tools-bar.md). Tabs: [log/2026-10-22-layout-shapes-1-and-2-tabs.md](log/2026-10-22-layout-shapes-1-and-2-tabs.md). This is a deliberate divergence from the v0.5 source (whose only object type is the device marker) — a future re-import must carry the shape layer over.

## Collapsible side panels (2026-10-22)

The left ("Tools") and right ("Properties") panels each have a ◀/▶ toggle in a header strip that folds the panel to a 30px rail (vertical title + toggle; content hidden by CSS on `#app.left-collapsed` / `.right-collapsed`). Independent of each other; state in `sessionStorage` `netmap_panels` (`panelState`, `setPanel()`, `applyPanels()`). Collapsing/expanding the left panel shifts `panX` by 250px so the plan doesn't move on screen (right needs none); **Fit** is never triggered automatically. Selecting a marker (a changed selection in `renderDetail()`) re-opens a collapsed right panel. Write-up: [log/2026-10-22-layout-collapsible-panels.md](log/2026-10-22-layout-collapsible-panels.md).

## Camera Plan theme (2026-10-22)

The theme button (`#themeToggleBtn`) cycles **dark → light → camera**. "Camera" restyles the chrome and panels after `Network Map/Meet Savani Layout.html` (near-black + neon green `#8aff5a`, JetBrains Mono, square uppercase letter-spaced buttons, glowing solid-green active state, green grid canvas). All its CSS is one block at the end of `NMT_CSS`, scoped to `:host([data-theme="camera"])`; map content colours and exports are not themed. The font can't be registered from inside the Shadow DOM, so `ensureCameraFont()` adds one non-blocking Google Fonts link to the host `<head>` the first time Camera is applied. Write-up: [log/2026-10-22-layout-camera-plan-theme.md](log/2026-10-22-layout-camera-plan-theme.md).

## Bullet camera Vision Field (2026-09-30)

Markers whose resolved icon is the built-in **Bullet** camera pictogram (`isBulletCamera()`) draw a translucent triangle from the lens: 75 px long × 50 px wide at the far end (36.87°; halved from 150 × 100 the same day) at the default 36 px icon, scaled by `iconPx / 36`, fill 20% / stroke 50% in the marker's interior colour. It is derived on every render from the marker's own x/y/rotation/size (a `pointer-events:none` child SVG in `renderMarkers()`, the same polygon in `renderMapToCanvas()` for export/Print) — never stored, never separately selectable. Another deliberate divergence from the v0.5 source. Write-up: [log/2026-09-30-layout-bullet-camera-vision-field.md](log/2026-09-30-layout-bullet-camera-vision-field.md).

## Regenerating from a newer source

There is no build step for this file; it was produced once by a throwaway script (string-anchored replacements with uniqueness assertions, so a source change that moves an anchor fails loudly) and is now maintained by hand. To bring in a new version: diff the new source against `Network Map/Network_Map_Tool_v0.5.html`, port the changes into `public/network-map/network-map-tool.js`'s embedded script (inside `init`), then keep the deviations above.

## Gotchas

- `position: fixed` modal backdrops/tooltip inside the shadow root are relative to the viewport only while no ancestor has `transform`/`filter`/`contain` — none of `main`/`#networkMapView` do today; don't add one.
- The tool's `alert()`/`prompt()` dialogs (marker ID entry, "Set group", etc.) are the original's, unchanged.
- Print goes through a hidden iframe; browsers may show their print dialog for the map image only. Not exercised in automated testing (the dialog blocks the pane) — click Print once after deploying.
