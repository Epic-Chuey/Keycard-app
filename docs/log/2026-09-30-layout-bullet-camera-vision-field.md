# Layout: Bullet camera Vision Field (2026-09-30)

A translucent triangle now extends from every **Bullet** camera marker's lens. Edited only `public/network-map/network-map-tool.js` (no Firestore/rules/functions; hosting deploy only).

- **Which markers**: `isBulletCamera(m, t)` — same precedence as `getMarkerIcon()`: a matching icon variant counts only if its icon is the built-in Bullet pictogram (`BULLET_ICON_SRC`); else no custom type icon and `t.icon === 'camera'`. Dome/Turret/180°/360°/other types get none.
- **Geometry**: tip at the glyph's front edge (`0.25 × iconPx` right of the marker centre — glyph faces +x at rotation 0), 75 long × 50 wide at the far end (initially 150 × 100, halved the same day at the user's request; angle unchanged) (half-angle atan(50/150) ≈ 18.43°, 36.87° total) at the default 36 px icon (`VISION_REF_SIZE`); everything scales by `iconPx / 36`, so the wheel-resize, per-marker size and global "Icon (px)" all resize it.
- **Look**: marker's interior/type colour, fill 20%, stroke 50%, drawn under the icon.
- **Attachment**: never stored. It is a child `<svg class="vision-field">` of the `.marker` element built in `renderMarkers()` from the marker's own rotation/size, `pointer-events:none` — so it can't be selected/dragged separately, doesn't block clicks on objects beneath, and can't misalign. PNG/JPEG export and Print draw the same polygon (`visionFieldPoints()`) in `renderMapToCanvas()` under the circle. Hidden layers/group-filtered markers hide it too.
- Verified in a throwaway harness: points/size/rotation at 0°/45°/90°/200° and 72 px, plus an exported PNG matching the on-screen render.
