# 2026-10-21 — Hardware > Printer: Location in Serves, Requester Email, Licensee, table Preview

Per Huy's written spec for Cubework Email Request > Hardware > Printer (screenshot of the plain New/Replace preview).

## Form (`public/index.html`, printer card)

- **Requester Email** (`era_pr_yourEmail`) now sits above Serves — same shape as Phone's `era_ph_yourEmail`: read by `Y()` while mode is `printer`, registered under the shared `requesterEmail` suggestion key, cleared by the post-send reset, restored by Dashboard > Hardware Submission > Edit. Not required (Hardware has every Submit gate off).
- **Location**: the shared `era_k_locationGroup` (Location + "+ Add location") is *moved*, not cloned, into `#era_pr_locationSlot` inside Serves, above the Cubework/Licensee ticks — same slot technique as Wi-Fi/Replacement/End Assignment (`eraSyncKLocationPlacement()`). `eraSyncKLocationGroupVisibility()` no longer hides it for `printer` (Phone/Laptop/Hardware still hide it) and `eraSyncSharedTopCardVisibility()` now hides the emptied shared card for `printer`. Its `*` is cosmetic, as everywhere in Hardware.
- **Tenant → Licensee** in every visible Printer label (checkbox, Hardware ▾ group label, Dashboard popup/landing headings, attachment hint, entry "Licensee Name", Hardware Submission row label and Serves detail). Ids and `data-pr-serves="Tenant"` / `f.tenant` / `era_pr_tenant` keys are unchanged.
- The "Describe the issue" textarea shown for New/Replace is the descriptive Note box; its placeholder now reads "Note or description" there, and the Hardware Submission row is labeled Note.
- Edit snapshot (`eraHwControls`) skips `era_pr_yourEmail` and anything inside `#era_k_locationGroup`: both are restored explicitly, and skipping them keeps pre-existing saved Printer records aligned.

## Preview / sent email (`functions/emailRequest.js`)

- `CC_EMAILS_PRINTER` = Huy only (no default Jose Ortiz); requester + each entry's manager email are still appended. Shared `CC_EMAILS_GENERAL` is untouched (Keycard/App/mixed Employee).
- New `buildPrinterTableHtml()`: bold-red greeting, then a `cwTr*`-style table with a green "Printer Request" title banner, request-type chip + submitted timestamp, green label cells, a "Request" section (Serves, Request, Location(s) — extras in red —, **Issue / Note**) and a "Printer Details" / "Printer N of M" section per entry. Combo-dependent labels follow the form (Laptop SBN# / Printer IP for Cubework Setup, Licensee Name for Licensee). Only Printer uses it; App and Unis-Laptop keep the plain body. The plain-text body now carries `Note:` for New/Replace.

## Verified

`node --check` on `functions/emailRequest.js`; `buildEmailRequest` run in Node for New/Replace (Cc has no Jose, Note present), Setup New Printer with two entries + an extra location, and Licensee Troubleshoot; the table HTML rendered in the browser pane. Form logic checked in `static-preview` (location group lands in `era_pr_locationSlot`, shared card hidden, New/Replace placeholder). Not exercised against the real callable/Graph or a signed-in session.
