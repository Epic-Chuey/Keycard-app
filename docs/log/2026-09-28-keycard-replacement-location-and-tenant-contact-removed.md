# CW Email Request, Keycard > Replacement: New Location/Tenant Email/Tenant Phone removed, shared Location moved inline

**2026-09-28, per Huy's written spec.**

Four changes to the Replacement form, all scoped to Replacement only —
every other Keycard action (Activate, De-activate, Troubleshoot, Transfer,
Request Blank Keycard) is untouched:

1. **"New Location" removed outright.** Replacement's own separate
   relocation field (`.era-k-replacementLocation` / `replLocation`) — the
   place a card might be moving to — is gone: markup, client-side
   collection/restore/history, the guide step that targeted it, and the
   server-side "New Location(s):" line in the Preview/sent email body
   (`functions/emailRequest.js`'s `v()`).
2. **"Location" (the shared `era_location` field every other Keycard action
   already uses) moves to sit between "Card N" and "Access System"** on the
   Replacement form, instead of only ever showing in the top Deal &
   Licensee card above Card 1. Implementation mirrors Wi-Fi's own
   "one shared field, several possible slots" pattern
   (`eraWifiLocationTargetSlot()`): a new `eraKeycardReplLocationTargetSlot()`
   picks the first Replacement entry's own `.era-k-repl-locationSlot` (inside
   `.era-k-replacement-row`, where "New Location" used to sit), and
   `eraKeycardOnlyReplacementNeedsLocation()` gates it — the shared node
   only moves inline when *every* keycard entry needing Location is a
   Replacement entry. A request mixing Replacement with De-activate/
   Troubleshoot/Request Blank Keycard keeps the original top-card placement
   for those actions' sake (there's only one shared Location field for the
   whole request, so a mixed batch can't show it in two places). The top
   Deal & Licensee card's own visibility toggle picked up the same
   condition so it hides itself whenever Replacement is the only reason it
   would otherwise show. No change to the field's required-ness
   (`eraKeycardSharedLocationNeeded()`, used by the actual Preview/Submit
   gate, is untouched) or to the printed "Location(s):" line in the sent
   email (already sourced from this same field, unaffected by where it
   visually sits).
3. **"Tenant Email" and "Tenant Phone" removed outright**
   (`.era-k-repl-email` / `.era-k-repl-phone`, both already optional).
   Removed from markup, collection/restore/history, the shared email/phone
   "recently used" suggestion tables (Replacement's phone field was the
   *only* entry in `ERA_PHONE_FIELDS`, now empty), the Keycard Form modal's
   per-card builder, and the server-side email body (its "Email:"/"Phone:"
   lines under Replacement's Company/Tenant block).
4. **Preserved:** Card Serves, Access System, Company Name, Tenant Name,
   Old→New Keycard pairs, Free/Fee, "+ Add Another Keycard Replacement",
   Preview/Send, saved submission data (old Firestore records with real
   `replLocation`/`replEmail`/`replPhone` values still display fine in the
   Submission history search/summary — those fallbacks were left in place;
   only the fields feeding *new* submissions were removed).

The step-by-step guide (`docs/Guide_Replacement_2026-09-05.md`) lost its old
Step 4 ("New Location") and had its Tenant Information step trimmed to
Company/Tenant Name only — every subsequent step renumbers down by one
(was 16 steps, now 15); see that doc's own "2026-09-28" section for the
full before/after.

Not click-tested live (no local-auth path in this repo, per
[pitfalls](../pitfalls.md)) — `node --check` was run against the extracted
embed script, the guide script, and `functions/emailRequest.js`.
