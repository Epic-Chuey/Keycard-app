// Keycard Request tab (2026-10-22): a simple request log, one doc per request at
// keycardRequests/{requestId}. Written only by the addKeycardRequest /
// setKeycardRequestStatus / deleteKeycardRequest callables in functions/index.js
// (Admin SDK) - firestore.rules is `allow write: if false`, same write path as
// trackingItems. This file only holds the pure validation.

const KEYCARD_REQUEST_COLLECTION = "keycardRequests";
const KEYCARD_REQUEST_TYPES = ["new", "replacement", "activate", "deactivate", "troubleshoot"];
const KEYCARD_REQUEST_STATUSES = ["pending", "complete"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const clip = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// Returns the validated writable fields, or throws via `makeError` (the caller
// passes `(msg) => new HttpsError("invalid-argument", msg)` so this module needs
// no firebase-functions import).
function sanitizeKeycardRequestInput(data, makeError) {
  const d = data || {};
  const name = clip(d.name, 120);
  if (!name) throw makeError("Name is required.");
  const email = clip(d.email, 200).toLowerCase();
  if (!email) throw makeError("Email is required.");
  if (!EMAIL_RE.test(email)) throw makeError("Enter a valid email address.");
  const employeeId = clip(d.employeeId, 60);
  if (!employeeId) throw makeError("Employee ID is required.");
  const requestType = typeof d.requestType === "string" ? d.requestType.trim().toLowerCase() : "";
  if (!KEYCARD_REQUEST_TYPES.includes(requestType)) {
    throw makeError("requestType must be one of: " + KEYCARD_REQUEST_TYPES.join(", ") + ".");
  }
  return { name, email, employeeId, requestType, status: "pending" };
}

module.exports = {
  KEYCARD_REQUEST_COLLECTION,
  KEYCARD_REQUEST_TYPES,
  KEYCARD_REQUEST_STATUSES,
  sanitizeKeycardRequestInput,
};
