# 2026-10-01 — Employee > New Hire: table email body + Send confirmation

Per Huy's written spec.

- **Email body** (`buildEmployeeNewHire`, `functions/emailRequest.js`): bold-red `Please Setup The Following New Hire.` greeting (same `color:#dc2626;font-weight:700` span Software > New Install uses) followed by the existing label/value `<table>` built with the shared `cwTrRow()`/`CW_TBL_STYLE` helpers (no new table system). Same rows/order as before (Agency Name still conditional); values go through `esc()`. `textBody` mirrors the same rows for the mailto:/plain-text fallback. Subject, recipients, signature, validation untouched.
- **Preview == sent email**: Preview and Send both call this builder; Send additionally uses the Preview's edited innerHTML when the user hand-edited it (existing `htmlBodyOverride` behavior, unchanged).
- **Send confirmation** (`public/index.html`, `era_previewSendBtn` handler): New Hire (`_==="employee"&&eraEmpSubview==="newHire"`) now goes through the existing `eraConfirmHardwareSend()` Yes/No overlay ("Are you sure you want to send this email?") that Wi-Fi/hardware/Keycard > Troubleshoot already use. No → `proceed()` never runs, Preview modal stays open, nothing is cleared. Yes → existing `ae()` + `pt()` send path, once (Preview modal closes and `era_submitBtn` is disabled while sending).
