# 2026-10-22 — Layout: Shapes 1 / Shapes 2 tabs

**Ask (Huy):** rename the existing outline Shapes toolbar to "Shapes 1" and add a second tab, "Shapes 2", with solid shapes.

**Change** (only `public/network-map/network-map-tool.js`): the toolbar header title now reads "Shapes 1"/"Shapes 2" (the active tab) and a two-button tab row sits above the tool grid. Shapes 1 is unchanged. Shapes 2 (`#stGrid2`) lists the 20 closed-shape tools (Line, Curve and Insert Text omitted - nothing to fill). Drawing from it sets `solid:true` and `fill = stroke =` the Fill colour (`shapeToolSolid`, set in `setShapeTool(key, solid)`; read in `makeShape` and `finishPolygon`). Editing a selected solid shape: changing Fill recolours fill + outline together, Line changes only the outline, unticking Fill is ignored. Active tab persists in `netmap_shape_toolbar` (`tab`).

**Verified** in a harness page: tab switch, 23/20 tool counts, solid hexagon drawn (fill = stroke = #4fd1c5) next to a Shapes 1 outline hexagon. Deployed 2026-10-22 (`firebase deploy --only hosting`); PNG export of solid shapes not clicked (uses the same `s.fill` path as filled Shapes 1 shapes).
