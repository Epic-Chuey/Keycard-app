// Software Submission History (added 2026-09-29, per Huy's written spec:
// "Dashboard > Software Submission ... using the existing Dashboard
// Submission features/pattern") - same shape as functions/employeeHistory.js/
// functions/wifiHistory.js. See functions/index.js's recordSoftwareSubmission/
// deleteSoftwareHistory/setSoftwareHistoryStatus callables and
// docs/email-request-attachments-embed-tab.md.
//
// One doc per Software > New Install submission at
// softwareRequestHistory/{requestId}; requestId is minted CLIENT-SIDE
// (public/index.html embed script) the first time a New Install is Previewed
// or Sent, so Preview -> Send is one record. Writes are `.set(..., {merge:true})`
// from the callables (Admin SDK) - this file only holds the pure sanitizers.

const SOFTWARE_REQUEST_HISTORY_COLLECTION = "softwareRequestHistory";
const SOFTWARE_REQUEST_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;

const clip = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// Every Software Request the user typed, in form order ("Software Request",
// "Software Request 2", ...). Positions are preserved (blank ones kept as ""
// rather than dropped) so the Dashboard/Edit can number them exactly as the
// form and the sent email did; capped so a hostile client can't bloat a doc.
function sanitizeSoftwareRequests(arr) {
  if (!Array.isArray(arr)) return [];
  return arr
    .slice(0, 50)
    .map((v) => clip(v, 2000));
}

module.exports = {
  SOFTWARE_REQUEST_HISTORY_COLLECTION,
  SOFTWARE_REQUEST_ID_RE,
  sanitizeSoftwareRequests,
  clip,
};
