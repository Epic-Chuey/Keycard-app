# 2026-10-03 — Tracking tab

Per Huy's written spec: new **Tracking** sidebar item directly under Issue — incoming-delivery tracker for Amazon, LTS, UNIFI, FedEx, UPS, USPS.

- ALL + six collapsible carrier sections, each with its own as-you-type fuzzy search, 10-records-per-page pagination, shared cross-section checkbox selection, inline Edit/Save/Cancel, confirmed Delete, and an Export that writes only the selected rows to a styled `.xlsx` (ExcelJS, lazy-loaded).
- Fields use the exact labels **Received Location** / **For Location** (never "Location"); status Pending / In Transit / Delivered / Received / Issue; optional Date / Time.
- New collection `trackingItems` (rules: read needs the `tracking` tab grant, writes callable-only); callables `addTrackingItem` / `updateTrackingItem` / `deleteTrackingItem` with shared validation in `functions/tracking.js`.
- `"tracking"` added to `MANAGEABLE_TABS` (client + server) as an **opt-in** grant (never implied by a null tabs list). Existing users don't see it until the owner ticks "Tracking" in Manage Access; the owner always does.
- Nothing in Issue, Dashboard, Email Request or existing permissions was changed.

Full mechanics: [docs/tracking-tab.md](../tracking-tab.md).
