# 2026-09-30 — CW Email Request, Wi-Fi > Troubleshoot: Location above "Wi-Fi Request"

## What changed

Per Huy's written spec, Troubleshoot now shows the same Location feature (current Location, "+ Add location", multiple extra locations) directly above the "Wi-Fi Request" header. Before this, Location existed only inside a Paid Wi-Fi session.

- **No new Location component.** The shared `era_k_locationGroup` is *moved* (not cloned) into a new `#era_w_locationTopSlot` (between Requestor Email and `#era_w_requestHeader`) whenever any session is set to Troubleshoot. Same "one shared node, multiple homes" pattern as `.era-w-locationSlot` (Paid Wi-Fi) and Keycard's `#era_k_locationSlot`. Extra locations (`eraExtraLocationsByMode.wifi`) and the typed value survive switching actions.
- `eraWifiAnyTroubleshoot()` (new) feeds `eraWifiAnyNeedsLocation()`, which already drove group visibility, `Le()`'s `locationRequired`, and the shared top card. `eraWifiLocationTargetSlot()` returns the top slot first when any Troubleshoot session exists (mixed Troubleshoot + Paid keeps one Location, above Wi-Fi Request).
- `eraSyncSharedTopCardVisibility()` now hides `era_sharedTopCard` for all of Wi-Fi (its Location group always lives elsewhere while Wi-Fi is active) — needed because Troubleshoot would otherwise leave an empty card strip; also removes the same strip in the Paid case.
- **Required**: Location is required for Troubleshoot (it shows a `*`), enforced client (`Le()`) and server (`wifiNeedsLocation` in `functions/emailRequest.js`). Without it the subject would start with an empty location.
- Preview/Send/History need no changes: `locationText` + `extraLocationBodyLines` already flow through `buildWifi()` (subject, Location row, plain-text body) and `recordWifiSubmission`/`eraEditWifiHistoryEntry` restore both.

## Verification

- `node --check functions/emailRequest.js`; throwaway Node script against `buildEmailRequest()`: Troubleshoot with empty location → "Enter a location."; with location + one extra → ok, subject `Dallas - WiFi Troubleshoot - Acme`, both locations in HTML and plain bodies.
- Static preview (unauthenticated, sign-in bypassed via console only): Troubleshoot shows Location + "+ Add location" above Wi-Fi Request; two extra rows added; empty Location blocks Preview with "Enter or select a location."; switching to Create → Office → Paid moves Location into the session slot and back to the top slot on returning to Troubleshoot, values intact.
- Not exercised: a live authenticated Preview/Send (needs the deployed function). Deploy `hosting` + `functions` to ship.
