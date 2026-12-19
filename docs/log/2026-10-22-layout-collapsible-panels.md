# 2026-10-22 — Layout: collapsible left and right panels

**Ask (Huy):** let the left panel and the right panel on the Layout page collapse and expand.

**Change** (only `public/network-map/network-map-tool.js`): each side panel now starts with a small header (left: "Tools" + ◀, right: ▶ + "Properties"). The toggle folds the panel to a 30px rail that keeps just the toggle and a vertical title; everything else in the panel is hidden by CSS (`#app.left-collapsed` / `.right-collapsed` switch the grid columns; content is hidden with `:not(.panel-head)`, so no wrapper markup was added). Panels collapse independently; the grid animates (`#app.anim`, added on the first toggle so a restored collapsed state doesn't animate on load).

- **No jump:** collapsing/expanding the left panel moves the canvas's left edge, so `setPanel()` shifts `panX` by the 250px difference; the floor plan stays where it was on screen. The right panel needs no compensation. **Fit** still re-centres on demand; nothing refits automatically.
- **State:** `panelState` in `sessionStorage` key `netmap_panels` (per browser session, same as the Shapes toolbar).
- **Selecting a marker** while the right panel is collapsed expands it (`renderDetail()`, only when the selection actually changes, so a re-render of the same selection won't re-open a panel the user just closed).
- The Shapes toolbar is untouched; `placeToolbar()` re-clamps it after each toggle and on `transitionend`.

**Verified** in a harness page: grid 280/300 ↔ 30px for each panel and both together, toggle arrows flip, state restored after reload, plan stayed at the same screen position across left collapse/expand with a real background loaded, selecting a placed marker opened a collapsed right panel, and re-rendering with the panel closed left it closed. Not checked in light theme or on the live site beyond the deploy.
