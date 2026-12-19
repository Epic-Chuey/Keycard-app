// Tracking tab attachments (2026-10-26). Pure validation/path helpers for the
// add/replace/rename/remove/get callables in functions/index.js, kept apart
// (like ./tracking.js) so the rules can be unit-tested without Firebase:
//   node scripts/test-tracking-attachments.js
//
// Files live in Cloud Storage at trackingAttachments/{itemId}/{timestamp}-{safeName}
// and their metadata in trackingItems/{itemId}.attachments (array). Same
// callable-only write path as issueAttachments, with one deliberate
// difference: storage.rules gives clients NO direct read either - a download
// goes through getTrackingAttachmentData, which re-checks the "tracking" tab
// grant (Storage rules can't see Firestore's accessControl docs).
//
// File rules deliberately mirror the Issue tab's upload field
// (accept="image/*,.pdf,.xls,.xlsx,.csv,.doc,.docx", 8 MB per file); the
// client enforces the same list so the file picker, the pre-upload message and
// this server check can't drift.

const TRACKING_ATTACHMENT_PREFIX = "trackingAttachments";
const MAX_TRACKING_ATTACHMENT_BYTES = 8 * 1024 * 1024;
const MAX_TRACKING_ATTACHMENTS = 20;
const MAX_TRACKING_ATTACHMENT_NAME = 180;

// Canonical content type per allowed extension. The stored/served type comes
// from this table, never from the client-supplied one, so a file can't be
// saved as text/html and later rendered as a page.
const TRACKING_ATTACHMENT_TYPES = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  gif: "image/gif",
  webp: "image/webp",
  bmp: "image/bmp",
  avif: "image/avif",
  heic: "image/heic",
  heif: "image/heif",
  svg: "image/svg+xml",
  pdf: "application/pdf",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  csv: "text/csv",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

// Leading bytes for the formats with a fixed signature - an executable renamed
// to .png (or any mismatch) is rejected rather than stored.
const SIGNATURES = {
  pdf: [[0x25, 0x50, 0x44, 0x46]],
  png: [[0x89, 0x50, 0x4e, 0x47]],
  jpg: [[0xff, 0xd8, 0xff]],
  jpeg: [[0xff, 0xd8, 0xff]],
  gif: [[0x47, 0x49, 0x46, 0x38]],
  xlsx: [[0x50, 0x4b]],
  docx: [[0x50, 0x4b]],
};

function attachmentExt(fileName) {
  const m = /\.([A-Za-z0-9]{1,8})$/.exec(String(fileName || "").trim());
  return m ? m[1].toLowerCase() : "";
}

// Display name: no path separators or control characters, bounded length.
function cleanAttachmentName(fileName) {
  const base = String(fileName || "")
    .replace(/[\\/]+/g, "_")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim();
  if (base.length <= MAX_TRACKING_ATTACHMENT_NAME) return base;
  const ext = attachmentExt(base);
  const keep = MAX_TRACKING_ATTACHMENT_NAME - (ext ? ext.length + 1 : 0);
  return base.slice(0, keep).trimEnd() + (ext ? "." + ext : "");
}

function storageSafeName(name) {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_");
}

function trackingAttachmentPath(itemId, name, now = Date.now()) {
  return `${TRACKING_ATTACHMENT_PREFIX}/${itemId}/${now}-${storageSafeName(name)}`;
}

function pathBelongsToItem(path, itemId) {
  return typeof path === "string" && typeof itemId === "string" && !!itemId && path.startsWith(`${TRACKING_ATTACHMENT_PREFIX}/${itemId}/`) && !path.includes("..");
}

// Validates one upload and returns { name, ext, contentType, buffer }.
// `makeError(message)` builds the thrown error (an HttpsError in production).
function validateTrackingUpload(data, makeError) {
  const d = data || {};
  const name = cleanAttachmentName(d.fileName);
  if (!name) throw makeError("fileName is required.");
  if (typeof d.base64Data !== "string" || !d.base64Data) throw makeError("base64Data is required.");
  const ext = attachmentExt(name);
  const contentType = TRACKING_ATTACHMENT_TYPES[ext];
  if (!contentType) {
    throw makeError(`"${name}" isn't an allowed file type. Allowed: images, PDF, Word (.doc/.docx), Excel (.xls/.xlsx) and CSV.`);
  }
  // Reject on the encoded length first so an oversized payload is never decoded.
  if (Math.floor((d.base64Data.length * 3) / 4) > MAX_TRACKING_ATTACHMENT_BYTES + 3) {
    throw makeError(`"${name}" is too large (max 8 MB).`);
  }
  const buffer = Buffer.from(d.base64Data, "base64");
  if (!buffer.length) throw makeError(`"${name}" is empty.`);
  if (buffer.length > MAX_TRACKING_ATTACHMENT_BYTES) throw makeError(`"${name}" is too large (max 8 MB).`);
  const sigs = SIGNATURES[ext];
  if (sigs && !sigs.some((sig) => sig.every((b, i) => buffer[i] === b))) {
    throw makeError(`"${name}" doesn't look like a valid .${ext} file.`);
  }
  return { name, ext, contentType, buffer };
}

// Only well-formed entries are ever returned to/stored from the record, so a
// hand-edited doc can't break a reader.
function attachmentsOf(docData) {
  const list = Array.isArray(docData?.attachments) ? docData.attachments : [];
  return list.filter((a) => a && typeof a.path === "string" && typeof a.name === "string");
}

// Renaming keeps the stored extension (the content type follows it).
function renamedAttachmentName(newName, currentName) {
  const name = cleanAttachmentName(newName);
  if (!name) return "";
  const ext = attachmentExt(currentName);
  return ext && attachmentExt(name) !== ext ? `${name}.${ext}` : name;
}

module.exports = {
  TRACKING_ATTACHMENT_PREFIX,
  MAX_TRACKING_ATTACHMENT_BYTES,
  MAX_TRACKING_ATTACHMENTS,
  TRACKING_ATTACHMENT_TYPES,
  attachmentExt,
  cleanAttachmentName,
  trackingAttachmentPath,
  pathBelongsToItem,
  validateTrackingUpload,
  attachmentsOf,
  renamedAttachmentName,
};
