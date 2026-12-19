// Tracking tab (added 2026-10-03, per Huy's written spec: "Add a Tracking
// button directly under Issue ... manage and track incoming deliveries").
// One doc per delivery at trackingItems/{itemId}. Written only by the
// addTrackingItem/updateTrackingItem/deleteTrackingItem callables in
// functions/index.js (Admin SDK) - firestore.rules is `allow write: if false`,
// same write path as issueItems. This file only holds the pure validation so
// add and update can't drift apart.
//
// Field names are deliberately the spec's own: receivedLocation (the physical
// CubeWork site the package actually arrived at) and forLocation (the CubeWork
// site it is intended for). There is no generic `location` field on purpose.

const TRACKING_COLLECTION = "trackingItems";
const TRACKING_COMPANIES = ["amazon", "lts", "unifi", "fedex", "ups", "usps"];
// Refresh sets in_transit / delivered / issue from emails; "complete" is only ever
// set by a person. "received" was removed 2026-10-23 (redundant with delivered);
// legacy docs/clients that still send it are normalized to "delivered".
const TRACKING_STATUSES = ["pending", "in_transit", "delivered", "issue", "complete"];
// "YYYY-MM-DDTHH:mm" - what an <input type="datetime-local"> produces. Stored
// as that wall-clock string (no timezone) because it records when a person at
// a site handled the package, not an instant to be converted between zones.
const TRACKING_DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

const TRACKING_MAX_NUMBERS = 20;

const clip = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// Returns the validated writable fields, or throws via the `fail` callback
// (the caller passes `(msg) => new HttpsError("invalid-argument", msg)` so
// this module needs no firebase-functions import).
function sanitizeTrackingInput(data, makeError) {
  const d = data || {};
  const company = typeof d.company === "string" ? d.company.trim().toLowerCase() : "";
  if (!TRACKING_COMPANIES.includes(company)) {
    throw makeError("company must be one of: " + TRACKING_COMPANIES.join(", ") + ".");
  }
  // Multiple Tracking # per record (2026-10-21): `trackingNumbers` is the list;
  // a legacy single `trackingNumber` string is still accepted. The first entry
  // is also stored as `trackingNumber` so older docs/readers keep working.
  const rawNumbers = Array.isArray(d.trackingNumbers) ? d.trackingNumbers : [d.trackingNumber];
  const trackingNumbers = [];
  for (const n of rawNumbers) {
    const v = clip(n, 120);
    if (v && !trackingNumbers.includes(v)) trackingNumbers.push(v);
  }
  if (!trackingNumbers.length) throw makeError("Tracking # is required.");
  if (trackingNumbers.length > TRACKING_MAX_NUMBERS) {
    throw makeError("A record can have at most " + TRACKING_MAX_NUMBERS + " Tracking # entries.");
  }
  const trackingNumber = trackingNumbers[0];
  const name = clip(d.name, 120);
  if (!name) throw makeError("Name is required.");
  let status = typeof d.status === "string" ? d.status.trim() : "";
  if (status === "received") status = "delivered";
  if (!TRACKING_STATUSES.includes(status)) {
    throw makeError("status must be one of: " + TRACKING_STATUSES.join(", ") + ".");
  }
  const dateTime = typeof d.dateTime === "string" && TRACKING_DATETIME_RE.test(d.dateTime.trim()) ? d.dateTime.trim() : null;
  return {
    company,
    trackingNumber,
    trackingNumbers,
    name,
    receivedLocation: clip(d.receivedLocation, 200) || null,
    forLocation: clip(d.forLocation, 200) || null,
    status,
    dateTime,
  };
}

module.exports = {
  TRACKING_COLLECTION,
  TRACKING_COMPANIES,
  TRACKING_STATUSES,
  sanitizeTrackingInput,
};
