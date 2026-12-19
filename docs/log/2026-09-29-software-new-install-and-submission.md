# 2026-09-29 — Software > New Install rework + Dashboard > Software Submission

Per Huy's written spec (two pasted sections). Software > Laptop > New Install (and only that combination) got a reworked form/email, and every New Install now lands in a new Dashboard > Software Submission section.

## How it's scoped

The Laptop card (`era_lt_card`, `data-mode="laptop"`) is shared by Hardware > Laptop and Software > Laptop. `eraIsSwInstall()` = mode is `laptop` **and** the route was Software (`eraLtLastRouteWasSoftware`, already tracked for the submit label) **and** `era_lt_requestType === "create"`. `eraSwInstallRefresh()` (called from `eraUpdateLtSubmitLabel()`, i.e. on every mode switch into Laptop and every Request Type change) flips the UI. Hardware > Laptop, Software Troubleshoot/Remove/Access\* and Phone are untouched (verified live).

## Form (`public/index.html`)

- **Serves** label + checkboxes hidden (`era_lt_servesLabel`/`era_lt_servesChecks`); Cubework is force-ticked so `fields.serves` is still `"Cubework"`.
- **Request Type** option `create` reads **New Install** on the Software route (stays "New Laptop" on Hardware).
- **Location** is a single request-level input (`era_lt_sw_location`) *above* Request Type (`era_lt_sw_locationWrap`); keeps the `era-lt-location` class so catalog suggestions work. The per-entry block (`era_lt_entries` + its add button) is hidden.
- New `era_lt_sw_wrap`: Job Title (existing `Ge` list + **Network IT**, **Network Installer** — `Ge` itself untouched so Hardware's list doesn't change), Employee Name, Report to Manager (email), then numbered **Software Request** textareas (`era_lt_sw_requests`). **+Add Another Software Request** appends *Software Request 2, 3, …*; every box after the first has a Remove button and labels renumber. Placeholder: "Type the software you want to install to your laptop."
- **Removed** for New Install: Employee ID / Email / Phone, and the IT Form attachment section + reminder (`era_lt_attachSection`/`era_lt_attachReminder` hidden; `ut()`/`pt()` send `attachments: []` for it; server's IT-Form-required check is skipped when `fields.softwareInstall`).
- Submit button reads **Preview**. Preview no longer adds `priscila.herrera@cubework.com` (`eraNormalizeLaptopPreviewRecipients()` now only adds/keeps her for the *Hardware* New Laptop; the server never had her in `CC_EMAILS_LAPTOP`).
- **Width:** `eraActivateMode()` toggles `.era-sw-route` on the embed root when the active nav tab is the Software dropdown; CSS drops the 820px `.era-mode-fields` cap and the Preview modal panel's 640px cap (`#era_previewPanel`, `!important` because the cap was inline) for that route only. Hardware keeps both caps.
- `Se()`'s `laptop` case returns `eraReadSwInstallFields()` for New Install: the usual laptop shape plus `softwareInstall: true`, `softwareRequests: [...]` (form order, blanks kept) and a single `entries[0]` (location/jobTitle/employeeName/managerEmail).

## Email (`functions/emailRequest.js`)

`buildLaptopCubework()` calls new `buildSoftwareInstallBodies()` when `fields.softwareInstall`: `Hello Team,` → bold-red **Please set up Laptop:** → a label/value `<table>` (same `cwTrRow`/`CW_TBL_STYLE` helpers Wi-Fi uses, minus its 640px `max-width`) with Serves, Request Type (New Install), Location, Job Title, Employee Name, Report to Manager, then *Software Request*, *Software Request 2*, … (numbered by form position, blank ones skipped). Subject's action label reads "New Install". `textBody` mirrors the rows for the mailto fallback. Recipients unchanged (Huy + requester + manager).

**Send = Preview:** the Send handler now always passes the Preview modal's HTML as `htmlBodyOverride` for New Install (other modes only do so after a hand edit), so the sent email is the previewed table verbatim. Send still goes through the existing Yes/No confirmation (hardware-family path).

## Dashboard > Software Submission

Same pattern as Employee/Wi-Fi Submission, own collection so nothing else's data is touched:

- `functions/softwareHistory.js` (sanitizers), `recordSoftwareSubmission` / `deleteSoftwareHistory` / `setSoftwareHistoryStatus` callables in `functions/index.js`, `softwareRequestHistory` read rule in `firestore.rules` (same tab/owner rule as Employee), `subscribeToSoftwareHistory()` + `window.getSoftwareHistoryCache` in `src/app.js` (rebuilt into `public/app.js`).
- One flat doc per submission: `locationText`, `requesterEmail`, `jobTitle`, `employeeName`, `managerEmail`, `softwareRequests[]` (all of them, positions preserved), `requestType`, `status`/`sent`/`manualOverride`, `createdBy`/`createdAt`/`completedAt`.
- **Status:** Preview records **Pending** (`sent:false`); Send records **Complete** and resets the client requestId. One requestId per submission (`eraGetOrCreateSwRequestId()`), so Preview → Send is one record; re-Previewing a Complete record doesn't downgrade it. Mark Complete/Pending toggles (`manualOverride`), same as Employee.
- UI (`era_sw_historyCard`, `eraRenderSoftwareHistory()`): All/Pending/Complete tabs with counts, search (location/employee/job title/manager/software), top-5 cap, 3s refresh, Edit / Mark / Delete. The **Software Requests** column lists every request together ("Software Request: …", "Software Request 3: …"). Edit re-enters the Software > Laptop > New Install route, refills every field and rebuilds one Software Request box per saved value, pointing the requestId at the record.

## Verified

Server builder round-tripped with a fake payload (table, numbering, blank skip, escaping, no Priscila; Hardware New Laptop output unchanged). Live in `static-preview` with the sign-in bypass: form layout/labels/hidden fields, Add/Remove numbering, Preview payload (`softwareRequests`, `entries[0]`, `attachments: []`), Preview modal full-width, Send → Yes/No → `htmlBodyOverride` = previewed HTML, Pending-on-Preview/Complete-on-Send record calls, Hardware Laptop and Software Troubleshoot unchanged, Dashboard card rendering (counts, numbered requests, HTML-escaped), Edit refill. No emulator/backend, so the callables and the Firestore rule weren't exercised end-to-end.
