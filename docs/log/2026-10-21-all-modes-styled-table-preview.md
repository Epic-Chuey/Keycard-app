# 2026-10-21 — Every mode's Preview Email now uses the styled table

Follow-up to [Printer's table preview](2026-10-21-printer-location-email-licensee-table-preview.md): Huy liked it and asked for the same look on the other modes. Server-side only (`functions/emailRequest.js`); no form, field or recipient changes.

## Shared look
New helpers beside `cwTrRow()`: `cwTitleRows()` (green title banner + request-type chip + "Submitted <time>"), `cwDataRow()`, `cwStyledBody()` (greeting + whole table from `{title, chip, greeting, sections, footer}`), `cwLocationRows()`. `CW_TD_LABEL` is now green-tinted and `CW_TD_SECTION` a solid green header, so every existing table picks that up too; Wi-Fi's private copies of those constants now alias the shared ones.

## Per mode
- **Newly table-based:** Printer / App / Laptop > Unis (`buildGenericTableHtml()`, one function for the `buildGeneric()` path), Phone (`buildPhoneTableHtml`), Laptop > Cubework (`buildLaptopTableHtml`; App.CW.Com greeting stays blue), App > Hardware Request, Employee End Assignment / mixed (`buildEmployeeTableHtml`), and every Keycard action except pure Troubleshoot (`buildKeycardTableHtml`: Activate, De-activate, Replacement, Transfer, Request Blank Keycard, mixed batches — including the AR/Novie fee note and the Unifi how-to link).
- **Already tables, now restyled + title banner:** Wi-Fi, Keycard > Troubleshoot, Employee > New Hire, Software > New Install.
- `textBody` (mailto:/plain-text fallback) is unchanged everywhere; the only text change is the `Note:` line for Printer New/Replace from the earlier pass. Recipients are unchanged (Jose Ortiz is still Cc'd on App and mixed Employee requests — only Printer dropped him).

## Verified
`node --check`; `buildEmailRequest` run in Node for Keycard (activate / de-activate / transfer with fee + extra keycard / replacement with fee / request card / troubleshoot), Wi-Fi, Phone (two entries), Laptop (new / troubleshoot / App.CW.Com / Unis), App (generic / hardware), Employee (end / mixed / new hire), Printer — all `ok`, one table each, no `undefined`. Keycard, Replacement and Phone renders checked in the browser pane. Not exercised through the live callable/Graph or a signed-in Preview.
