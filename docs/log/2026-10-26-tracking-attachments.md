# 2026-10-26 — Tracking: attachments + pop-out viewer

Per Huy's written spec: attachments on new and existing Tracking records (upload, view, replace/rename, remove), shown in a draggable/resizable animated pop-out with image/PDF preview and a download fallback.

- Inspected first: Issue/Roadmap/Standup already store files via callable + Admin SDK (`issueAttachments/`, `getRoadmapAttachmentData`); Tracking had none. Reused `readFileAsBase64`, the 8 MB / file-type list from Issue, `requireTrackingAccess`, the live `trackingItems` listener and the per-record status line from Refresh.
- Decision: Storage rules give clients no direct read of `trackingAttachments/` (rules can't check the `tracking` grant) — downloads go through `getTrackingAttachmentData`. A deliberate difference from `issueAttachments/`.
- New `functions/trackingAttachments.js` (validation) + 4 callables in `functions/index.js`; `deleteTrackingItem` now removes the files; `storage.rules` block; client/CSS/markup in `src/app.js` (rebuilt `public/app.js`) and `public/index.html`. No data migration (missing `attachments` reads as empty).
- Verified against the emulators (see the doc's Tests bullet). Real Storage/IAM can only be verified deployed.

Full mechanics: [docs/tracking-tab.md](../tracking-tab.md#attachments-2026-10-26).
