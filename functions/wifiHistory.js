// Wi-Fi Submission History (added 2026-09-23, per Huy's request) - a
// persisted record of every Wi-Fi-mode CW Email Request send, so staff can
// track requests the same way Keycard's own Submission history does. See
// functions/keycardHistory.js (same shape/pattern) and
// docs/email-request-attachments-embed-tab.md.
//
// Deliberately simpler than Keycard's: Wi-Fi has no e-signature/photo-ID
// workflow, so there is no multi-step status to roll up - a record is
// "complete" the moment a successful Send records it (recordWifiSubmission,
// functions/index.js), same as Keycard's own "yes" (physical form) path.
// Status only changes after that via the manual Mark Complete/Pending toggle
// (setWifiHistoryStatus) - the "manualOverride" half of Keycard's system,
// without the "yes"/"no"-path or signedCards/photoIds machinery.
//
// One doc per submission at wifiRequestHistory/{requestId}, requestId is
// minted CLIENT-SIDE (public/index.html embed script) the first time a Wi-Fi
// send succeeds. All writes are `.set(..., {merge:true})` from
// functions/index.js's onCall handlers (Admin SDK) - this file only holds
// the pure, dependency-free sanitizers those handlers share.

const WIFI_REQUEST_HISTORY_COLLECTION = "wifiRequestHistory";
const WIFI_REQUEST_ID_RE = /^[A-Za-z0-9_-]{8,64}$/;

function sanitizeWifiEntriesSummary(arr) {
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((e) => e && typeof e === "object")
    .slice(0, 20)
    .map((e) => ({
      action: typeof e.action === "string" ? e.action.trim().slice(0, 40) : "",
      companyName: typeof e.companyName === "string" ? e.companyName.trim().slice(0, 200) : "",
      tenantName: typeof e.tenantName === "string" ? e.tenantName.trim().slice(0, 200) : "",
      unit: typeof e.unit === "string" ? e.unit.trim().slice(0, 40) : "",
      email: typeof e.email === "string" ? e.email.trim().slice(0, 200) : "",
      phone: typeof e.phone === "string" ? e.phone.trim().slice(0, 40) : "",
      notes: typeof e.notes === "string" ? e.notes.trim().slice(0, 2000) : "",
      transferFrom: typeof e.transferFrom === "string" ? e.transferFrom.trim().slice(0, 200) : "",
      transferTo: typeof e.transferTo === "string" ? e.transferTo.trim().slice(0, 200) : "",
      office: e.office === true,
      warehouse: e.warehouse === true,
      freeWifi: e.freeWifi === true,
      paidWifi: e.paidWifi === true,
    }));
}

function sanitizeWifiExtraLocationLines(arr) {
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((s) => typeof s === "string" && s.trim())
    .slice(0, 20)
    .map((s) => s.trim().slice(0, 300));
}

module.exports = {
  WIFI_REQUEST_HISTORY_COLLECTION,
  WIFI_REQUEST_ID_RE,
  sanitizeWifiEntriesSummary,
  sanitizeWifiExtraLocationLines,
};
