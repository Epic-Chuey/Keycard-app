# CLAUDE.md

Master index for Claude Code in this repo — read first, then open the `docs/*.md` file for the area you're touching (each is a self-contained deep-dive). This file describes **current behavior only**; history is in [CHAT_LOG.md](CHAT_LOG.md) → `docs/log/*.md`. Keep it short: it is loaded every session.

## What this is

A Firebase-hosted internal dashboard for CubeWork (single tenant, `@cubework.com`). Core: syncs two Outlook mail folders (Helpdesk > Keycard, Priscila > New Hire) into Firestore via a scheduled Cloud Function, displayed as a searchable/filterable ticket dashboard. It also hosts several unrelated "apps" behind one nav switcher. Installable as a PWA (`manifest.json` + `service-worker.js`); live at `keycard-helpdesk.web.app`. One-time account setup (Firebase, Azure AD, secrets) is operator work, not code: [SETUP.md](SETUP.md).

| Tab | Current behavior | Doc |
|---|---|---|
| (main) Tickets | Keycard/New Hire mail-sync dashboard | [mail-sync-and-graph-auth.md](docs/mail-sync-and-graph-auth.md) |
| Project Roadmap | Manually-entered deployment tracker: cost breakdowns, timeline/Gantt view, Excel/PDF/PNG export | [roadmap-feature.md](docs/roadmap-feature.md) |
| Layout (was "Network Map Tool V0.5"; renamed 2026-09-29 — label only, `networkMap` key/paths unchanged) | Sidebar item inside the **Cubework IT** dropdown (moved 2026-10-23; Cubework IT = expand/collapse-only parent holding Layout + Email Request), shown to the owner plus anyone explicitly granted **"Layout"** in Manage Access (a `MANAGEABLE_TABS` entry; opt-in only — never granted by default, by role, or by a `null` tabs list; see `canSeeNetworkMap()`). Client-only floor-plan device-overlay tool (markers, Excel import, topology, map key, PNG/JSON export; layouts in localStorage) plus a collapsible/draggable **Shapes toolbar** of 22 drawing tools (a second object layer sharing the markers' undo/save/export/selection machinery). Lazy-loaded native Shadow DOM component (`public/network-map/network-map-tool.js`) generated from the untouched `Network Map/Network_Map_Tool_v0.5.html`; client-side except the **Location** dropdown (2026-10-21): named layouts kept in the browser or shared online via the `networkMapLocation*` callables | [network-map-tool.md](docs/network-map-tool.md) |
| Manage Access | Role/tab-grant administration | [architecture-core.md](docs/architecture-core.md) |
| Standup | 3-step workflow (Pull+Checklist → Report+Email → Saved) built from Huy's own Sent Items; per-entry AI summaries via Vertex AI exist but are currently unwired. **Transfer to Issue** is live straight from Pull and matches an existing Issue (Conversation ID → Issue ID → source message → exact subject+metadata → ticket) before creating one; categories are **learned per user** from the final selection at transfer (`standupCategoryRules`, conservative token-similarity matching, always overridable) | [standup-tab.md](docs/standup-tab.md) |
| Daily To-Do | Voice-or-typed to-do log via the browser's Web Speech API, rolled into an end-of-day report; reviewed side by side with (not merged into) Standup's checklist | [daily-todo-tab.md](docs/daily-todo-tab.md) |
| Issue | Manually-entered facilities/IT tracker: Cali / Outside Cali regions × Active/Pending/Complete status, a "New" tab for filing (state auto-routes region, file attachments via Firebase Storage), shared Location catalog + tag set, Excel/PDF/PNG export | [issue-tab.md](docs/issue-tab.md) |
| Tracking | Incoming-delivery tracker directly under Issue: ALL + Amazon/LTS/UNIFI/FedEx/UPS/USPS collapsible sections, fuzzy search, 10 per page, select/edit/delete, selected-only styled Excel export. Fields **Received Location** / **For Location** (never plain "Location"). Own `trackingItems` collection; opt-in `tracking` tab grant. Per-row Edit \| Refresh \| Delete: Refresh searches the mailbox for the entry's Name, records status emails into a collapsible newest-first Updates history (deduped), newest new email sets status In Transit / Delivered / Issue, never Complete — Complete is manual (`refreshTrackingItem`, `functions/trackingRefresh.js`). **Attachments** (2026-10-26): files on new and existing records (images/PDF/Word/Excel/CSV, 8 MB, 20 per record) with an animated draggable/resizable pop-out viewer; Storage is callable-only for reads too (`functions/trackingAttachments.js`) | [tracking-tab.md](docs/tracking-tab.md) |
| Keycard Request | Simple save-only request log directly under Tracking (**nav button removed 2026-10-23**; view/collection/grant remain): form (Name, Email, Employee ID, Request Type) + searchable list with Pending/Complete toggle and delete. Own `keycardRequests` collection; opt-in `keycardRequest` tab grant. Sends no email | [keycard-request-tab.md](docs/keycard-request-tab.md) |
| Email Request, Email Request (Attachments) | Legacy tools, force-hidden from the nav (their `MANAGEABLE_TABS` grants/routes still exist underneath but aren't surfaced) — fully superseded by Cubework Email Request | [email-request-tool.md](docs/email-request-tool.md), [email-request-attachments-tab.md](docs/email-request-attachments-tab.md) |
| **Email Request** (was "Cubework Email Request"/"CW Email Request"; renamed 2026-10-23, tab key still `emailRequestAttachmentsEmbed`; sits in the Cubework IT dropdown; UI text says Licensee, not Tenant, while stored keys like `tenantName` are unchanged) | Sole visible email-request entry point. Seven modes — Keycard, Wi-Fi, Employee (New Hire / End Assignment), Printer, Phone, App/Soft/Hardware, Laptop — each with its own field/validation logic. Printer/Phone/Laptop are reached only through Hardware ▾. Every mode goes through a Preview modal before Submit; sends via Microsoft Graph (`submitEmailRequest` Cloud Function) or an "Open in Outlook" deeplink, selected by `ERA_SUBMIT_MODE` in `public/index.html`. Sidebar landing screens (2026-09-29) for Keycard/Wi-Fi/Employee/Software/Hardware; Dashboard card popups. **Current per-flow behavior (Employee entry chooser, Keycard Activate/E-Signature flow, Software/Hardware routing, Dashboard popups) is in [email-request-entry-flows.md](docs/email-request-entry-flows.md)**; per-mode field detail and history are in the embed-tab doc | [email-request-entry-flows.md](docs/email-request-entry-flows.md), [email-request-attachments-embed-tab.md](docs/email-request-attachments-embed-tab.md) |

## Commands

**`public/app.js` is a generated build artifact, not the source (pitfall #11).** Edit `src/app.js` (the real, fully-commented file), then run `npm run build` (esbuild, minify-only: no bundling/import resolution, so the `import ... from "https://www.gstatic.com/..."` lines stay untouched) to regenerate the deployed `public/app.js` before deploying. Everything else has no build step, bundler, linter, or test suite — `public/index.html`, `public/locations.js`, and everything under `functions/` are served/run as-is by Firebase Hosting/Cloud Functions; edit those directly.

One-time (fresh clone, or after pulling a `package.json` change): `npm install` (installs `esbuild`, the only dev dependency).

Deploy from the `keycard-app/` directory (e.g. `cd C:\Users\huyng\OneDrive - CubeWork\Claude\CW_EPIC_SKILLS\keycard-app` — the user-profile segment differs per machine):

```bash
npm run build                               # regenerate public/app.js from src/app.js - always first if src/app.js changed
firebase deploy --only hosting              # public/ changes only (app.js, index.html, css)
firebase deploy --only functions            # functions/ changes only
firebase deploy --only hosting,functions    # both
firebase deploy --only firestore:rules      # firestore.rules changes
firebase deploy --only storage              # storage.rules changes
```

One-time / manual script (run locally, never deployed):

```bash
node get-refresh-token.js   # regenerate MS_REFRESH_TOKEN if Graph sync silently stops (see docs/setup/secrets-deploy-and-install.md)
```

No test runner exists. Before deploying: `node --check <file>` on any edited `src/app.js`/`functions/*.js` (and re-check `public/app.js` after `npm run build`); for anything touching SheetJS export sheets, write a throwaway Node script that builds the worksheet with the real `xlsx` package and round-trips it through `XLSX.writeFile`/`sheet_to_json` before trusting it (see [pitfalls.md](docs/pitfalls.md) — SheetJS's free build has surprising limitations).

## Documentation map

[docs/architecture-core.md](docs/architecture-core.md) and [docs/pitfalls.md](docs/pitfalls.md) are cross-cutting — read them regardless of task (architecture-core = hard invariants: monolith structure, write path, roles, app switching; pitfalls = auth, exports, layout, Outlook deeplinks behaving weirdly). Everything else, read only the relevant row:

| Working on... | Read this first |
|---|---|
| Email OTP sign-in (`requestEmailOtp`/`verifyEmailOtp`, `otpToggleBtn`/`otpPanel` sign-in UI, self-service basic-account creation, 30-day OTP session) | [docs/otp-email-auth.md](docs/otp-email-auth.md) |
| Keycard/New Hire mail sync, `functions/graphAuth.js`, Microsoft Graph calls | [docs/mail-sync-and-graph-auth.md](docs/mail-sync-and-graph-auth.md) |
| `public/email-request.html` (Keycard/Wi-Fi request tool) | [docs/email-request-tool.md](docs/email-request-tool.md) |
| Email Request (Attachments) tab (`emailRequestAttachments` external-iframe tab) | [docs/email-request-attachments-tab.md](docs/email-request-attachments-tab.md) |
| Cubework Email Request entry flows (Employee chooser/New Hire/End Assignment, Keycard flow, Software/Hardware routing, Dashboard popups, `ERA_NAV_ENABLED_MODES`) | [docs/email-request-entry-flows.md](docs/email-request-entry-flows.md) |
| Cubework Email Request tab internals (`emailRequestAttachmentsEmbed`, `#emailRequestAttachmentsEmbedView`). Includes **Software > Laptop > New Install** (reworked form/email: single Location above Request Type, no Serves/Employee ID/Email/Phone/IT Form, numbered Software Request boxes, table email that Send reuses verbatim, no fixed Priscila Cc, full-width Software route) + **Dashboard > Software Submission** (`softwareRequestHistory`, Pending on Preview / Complete on Send) — [log](docs/log/2026-09-29-software-new-install-and-submission.md); and **Dashboard > Hardware Submission** (Printer / Phone / Hardware-route Laptop each get a Save button → Pending, no validation; Preview → Pending, Send → Complete; generic `hardwareRequestHistory` records with Edit (snapshot refill) / Mark / Delete / search) — [log](docs/log/2026-10-02-hardware-submission-dashboard.md) | [docs/email-request-attachments-embed-tab.md](docs/email-request-attachments-embed-tab.md) |
| Hardware ▾ hover-cascading menu (`#era_hw_tabDropdown`) | [docs/hardware-tab-hover-menu.md](docs/hardware-tab-hover-menu.md) |
| Keycard "Activate" step-by-step guide (`eraGuide*`, chooser + highlight/popup overlay with Back/Next, "Step X of 23") | [docs/keycard-activate-guide.md](docs/keycard-activate-guide.md) → [docs/Guide_Activate_2026-08-29.md](docs/Guide_Activate_2026-08-29.md) |
| Keycard "Replacement" guide (same engine; 15 steps, request-level head through Preview and Email review) | [docs/Guide_Replacement_2026-09-05.md](docs/Guide_Replacement_2026-09-05.md) |
| Keycard "Troubleshoot" guide (same engine; 14 steps, no Activate/De-activate hand-off) | [docs/Guide_Troubleshoot_2026-09-05.md](docs/Guide_Troubleshoot_2026-09-05.md) |
| Background Phoenix spawn/birth animation (`#era_phoenix_bg`, 5 randomized birth themes) | [docs/phoenix-birth-themes.md](docs/phoenix-birth-themes.md) |
| Project Roadmap tab (`roadmapItems`, exports, timeline/compare views) | [docs/roadmap-feature.md](docs/roadmap-feature.md) |
| Standup tab (Pull/Report/Saved, `standup*` functions) | [docs/standup-tab.md](docs/standup-tab.md) |
| Daily To-Do tab (Log/Report/Saved, `dailyTodo*` functions) | [docs/daily-todo-tab.md](docs/daily-todo-tab.md) |
| Issue tab (`issueItems`, region/status tabs, `issue*` functions) | [docs/issue-tab.md](docs/issue-tab.md) |
| Tracking tab (`trackingItems`, `tracking*` in `src/app.js`, `functions/tracking.js`, carrier sections/fuzzy search/export) | [docs/tracking-tab.md](docs/tracking-tab.md) |
| Keycard Request tab (`keycardRequests`, `keycardRequest*` in `src/app.js`, `functions/keycardRequests.js`) | [docs/keycard-request-tab.md](docs/keycard-request-tab.md) |
| Layout / Network Map Tool V0.5 (`networkMap` view, `public/network-map/`, Shadow DOM mount, opt-in grant) | [docs/network-map-tool.md](docs/network-map-tool.md) |
| Home Systems (`homeSystems` sidebar dropdown parent under Tracking; child **Joseph Serrato** opens `/joseph-serrato/` in a new tab since 2026-12-14; opt-in grant; page has Video + Invoice sections) | [docs/home-systems-page.md](docs/home-systems-page.md) |
| `public/locations.js`, location auto-detection/grouping | [docs/location-catalog.md](docs/location-catalog.md) |
| Tags on Standup/Daily To-Do/Issue (`STANDUP_TAGS`, shared `sharedTagCatalog`, `addSharedTag`/`deleteSharedTag`) | [docs/tag-feature.md](docs/tag-feature.md) |
| One-time account/infra setup (Firebase, Azure AD, secrets, deploy) | [SETUP.md](SETUP.md) → `docs/setup/*.md` |
| "What changed and why," by date | [CHAT_LOG.md](CHAT_LOG.md) → `docs/log/*.md` |

## Known pitfalls (check first)

Full write-ups in [docs/pitfalls.md](docs/pitfalls.md); this is the index so nothing is missed:

1. Microsoft Graph delegated auth — wrong client type / wrong Graph endpoint shape / folder-path assumptions.
2. SheetJS free build — no cell styles, no charts; only `!cols`/`!rows`/`!merges` structural props survive.
3. Excel sheet names — 31-char cap, forbidden characters, doesn't self-validate.
4. html2canvas Timeline export — captures the live DOM node as-is; pad the output canvas, not the on-screen element.
5. `position: sticky` inside a `position: relative` ancestor — breaks silently; move the sticky element out instead.
6. Email Request draft persistence — lives in `sessionStorage`, survives a hard refresh.
7. `mailto:` bodies are plain text only — no real links/bold in the Outlook draft itself.
8. Outlook Web deeplink `body` param — breaks past ~15-20 tasks' worth of URL length (AADSTS90015).
9. Sticky/fixed inside the Email Request iframe — doesn't work natively; see the doc for the accepted trade-off.
10. `script.google.com` web apps can't be iframed cross-origin (X-Frame-Options) — "refused to connect" in Chrome; use `window.open()`, don't retry the iframe.
11. `public/app.js` is a generated build artifact — edit `src/app.js` and run `npm run build`, or your change is silently overwritten by the next build or never deployed.
12. A class-name/wildcard immediately followed by `/` inside a `<style>` comment in `public/index.html` (e.g. `foo-*/bar`) closes the `/* */` early — everything after becomes raw invalid CSS, with symptoms (layout gaps, elements losing `position:fixed`) that look unrelated.
12b. A plain `<link rel="stylesheet">` to a third-party origin (Google Fonts in `<head>`) is render-blocking — on a slow/filtered connection it stalled first paint (measured 44.86s LCP). Load third-party stylesheets non-blocking (`media="print" onload="this.media='all'"` loadCSS trick).
13. `admin.auth().createCustomToken()` (email OTP sign-in) needs the Cloud Functions runtime service account to hold `roles/iam.serviceAccountTokenCreator` **on itself** — a one-time console grant code can't make; missing it fails with a `PERMISSION_DENIED`/`signBlob` error that looks unrelated to auth.
14. `el.style.display = ""` restores whatever the **stylesheet** says, not "visible" — clearing an inline style on an element a CSS rule hides by default re-hides it. Set both branches explicitly.
15. A Keycard Form attachment exists under **two** filename schemes (`Signed_CardN.pdf` and `Cubework_Keycard_Form_v2.1_<date>.pdf`) written by two unrelated paths that each dedupe only against their own name — filter/count/replace code that knows one pattern silently ships both (how a sent request went out with two Keycard Forms).
16. A `<canvas>` whose pixel buffer is sized off a zero-width box loses what's drawn into it, silently — lazy sizing at first use isn't enough when the use is async (a restored signature's `Image.onload`); it must **retry**. A `ResizeObserver` armed inside a `display:none` subtree does *not* fire when revealed, and `requestAnimationFrame` can be starved in a non-compositing window.
17. Truncating a data URL to a size cap yields a **corrupt** image, not a smaller one — binary payload caps must reject, not `.slice()`, or it surfaces much later as a blank canvas with no error.
18. A `<canvas>` blit passing `canvas.width`/`canvas.height` (device px) through a context already carrying `ctx.scale(dpr, dpr)` draws the image **dpr× too large and clipped** — invisible at `devicePixelRatio` 1; symptom is indistinguishable from pitfall #16.
