// Unit tests for the Tracking attachment rules (functions/trackingAttachments.js).
// No framework in this repo - run directly:  node scripts/test-tracking-attachments.js
const assert = require("node:assert/strict");
const m = require("../functions/trackingAttachments");

const fail = (msg) => new Error(msg);
const b64 = (bytes) => Buffer.from(bytes).toString("base64");
const PDF = [0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34];
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
let passed = 0;
const test = (name, fn) => {
  fn();
  passed++;
  console.log("  ok  " + name);
};
const throwsMsg = (fn, re) => assert.throws(fn, (e) => re.test(e.message));

test("accepts each allowed type and returns the canonical content type", () => {
  const r = m.validateTrackingUpload({ fileName: "Label.PDF", base64Data: b64(PDF) }, fail);
  assert.equal(r.contentType, "application/pdf");
  assert.equal(r.name, "Label.PDF");
  assert.equal(m.validateTrackingUpload({ fileName: "a.png", base64Data: b64(PNG) }, fail).contentType, "image/png");
  assert.equal(m.validateTrackingUpload({ fileName: "a.csv", base64Data: b64("a,b\n1,2") }, fail).contentType, "text/csv");
  assert.equal(m.validateTrackingUpload({ fileName: "a.xlsx", base64Data: b64([0x50, 0x4b, 3, 4]) }, fail).ext, "xlsx");
});
test("ignores the client-claimed content type entirely", () => {
  const r = m.validateTrackingUpload({ fileName: "x.pdf", contentType: "text/html", base64Data: b64(PDF) }, fail);
  assert.equal(r.contentType, "application/pdf");
});
test("rejects disallowed extensions", () => {
  for (const n of ["run.exe", "page.html", "a.js", "noext", "x.pdf.exe", "x."]) {
    throwsMsg(() => m.validateTrackingUpload({ fileName: n, base64Data: b64("hello") }, fail), /allowed file type/);
  }
});
test("rejects content that doesn't match its extension", () => {
  throwsMsg(() => m.validateTrackingUpload({ fileName: "fake.pdf", base64Data: b64("MZ\x90\x00 not a pdf") }, fail), /valid \.pdf/);
  throwsMsg(() => m.validateTrackingUpload({ fileName: "fake.png", base64Data: b64(PDF) }, fail), /valid \.png/);
});
test("enforces the 8 MB cap, including exactly-at-the-limit", () => {
  const big = Buffer.alloc(m.MAX_TRACKING_ATTACHMENT_BYTES + 1, 0x41);
  big.set(PDF);
  throwsMsg(() => m.validateTrackingUpload({ fileName: "big.pdf", base64Data: big.toString("base64") }, fail), /too large/);
  const ok = Buffer.alloc(m.MAX_TRACKING_ATTACHMENT_BYTES, 0x41);
  ok.set(PDF);
  assert.equal(m.validateTrackingUpload({ fileName: "ok.pdf", base64Data: ok.toString("base64") }, fail).buffer.length, m.MAX_TRACKING_ATTACHMENT_BYTES);
});
test("rejects missing/empty input", () => {
  throwsMsg(() => m.validateTrackingUpload({}, fail), /fileName/);
  throwsMsg(() => m.validateTrackingUpload({ fileName: "a.pdf" }, fail), /base64Data/);
  throwsMsg(() => m.validateTrackingUpload({ fileName: "a.csv", base64Data: "====" }, fail), /empty/);
});
test("cleans names: separators, control chars, length", () => {
  assert.equal(m.cleanAttachmentName("../../etc/pass\u0000wd.png"), ".._.._etc_passwd.png");
  const long = m.cleanAttachmentName("a".repeat(400) + ".pdf");
  assert.ok(long.length <= 180 && long.endsWith(".pdf"));
});
test("storage path is scoped to the record and filesystem-safe", () => {
  const p = m.trackingAttachmentPath("abc123", "my label (1).pdf", 1700000000000);
  assert.equal(p, "trackingAttachments/abc123/1700000000000-my_label__1_.pdf");
  assert.ok(m.pathBelongsToItem(p, "abc123"));
  assert.ok(!m.pathBelongsToItem(p, "abc12"));
  assert.ok(!m.pathBelongsToItem(p, "other"));
  assert.ok(!m.pathBelongsToItem("trackingAttachments/abc123/../other/x.pdf", "abc123"));
  assert.ok(!m.pathBelongsToItem("issueAttachments/abc123/x.pdf", "abc123"));
  assert.ok(!m.pathBelongsToItem(undefined, "abc123"));
  assert.ok(!m.pathBelongsToItem("trackingAttachments//x.pdf", ""));
});
test("attachmentsOf tolerates missing and malformed data (records created before this feature)", () => {
  assert.deepEqual(m.attachmentsOf({}), []);
  assert.deepEqual(m.attachmentsOf(undefined), []);
  assert.deepEqual(m.attachmentsOf({ attachments: "nope" }), []);
  assert.deepEqual(m.attachmentsOf({ attachments: [null, { path: 1 }, { path: "p", name: "n" }] }), [{ path: "p", name: "n" }]);
});
test("rename keeps the original extension", () => {
  assert.equal(m.renamedAttachmentName("Invoice", "scan.pdf"), "Invoice.pdf");
  assert.equal(m.renamedAttachmentName("Invoice.pdf", "scan.pdf"), "Invoice.pdf");
  assert.equal(m.renamedAttachmentName("Invoice.png", "scan.pdf"), "Invoice.png.pdf");
  assert.equal(m.renamedAttachmentName("   ", "scan.pdf"), "");
});

console.log(`\n${passed} tests passed.`);
