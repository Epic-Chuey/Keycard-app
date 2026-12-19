// Integration test for the Tracking attachment callables against the LOCAL
// Firebase emulators (never production: it sets the emulator hosts itself and
// signs unsigned emulator-only tokens). Start the emulators first:
//
//   firebase emulators:start --only firestore,auth,functions,storage
//   node scripts/test-tracking-attachments-emulator.js
//
// Covers access control (owner / edit+grant / view+grant / no grant / signed
// out), upload validation, replace / rename / remove / get, the 20-file cap,
// cross-record path rejection, and Storage cleanup when a record is deleted.
// It creates and deletes its own records and test accessControl docs only.
process.env.FIRESTORE_EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8080";
const assert = require("node:assert/strict");
const admin = require("firebase-admin");

const PROJECT = "keycard-helpdesk";
const BUCKET = `${PROJECT}.firebasestorage.app`;
const FN = (name) => `http://127.0.0.1:5001/${PROJECT}/us-central1/${name}`;
admin.initializeApp({ projectId: PROJECT });
const db = admin.firestore();

const OWNER = "huy.nguyen@cubework.com";
const USERS = {
  editor: { email: "tt.editor@cubework.com", role: "edit", tabs: ["tracking"] },
  viewer: { email: "tt.viewer@cubework.com", role: "view", tabs: ["tracking"] },
  nogrant: { email: "tt.nogrant@cubework.com", role: "edit", tabs: ["issue"] },
};

// The Auth emulator and the Functions emulator accept unsigned ID tokens.
const b64u = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
function tokenFor(email) {
  const now = Math.floor(Date.now() / 1000);
  return `${b64u({ alg: "none", typ: "JWT" })}.${b64u({
    iss: `https://securetoken.google.com/${PROJECT}`, aud: PROJECT, auth_time: now, iat: now, exp: now + 3600,
    sub: email, user_id: email, email, email_verified: true, firebase: { identities: {}, sign_in_provider: "custom" },
  })}.`;
}
async function call(name, data, email) {
  const res = await fetch(FN(name), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(email ? { Authorization: `Bearer ${tokenFor(email)}` } : {}) },
    body: JSON.stringify({ data }),
  });
  const body = await res.json();
  return body.error ? { error: body.error.status, message: body.error.message } : body.result;
}
async function storageNames(itemId) {
  const res = await fetch(`http://127.0.0.1:9199/v0/b/${BUCKET}/o?prefix=trackingAttachments/${itemId}/`, { headers: { Authorization: "Bearer owner" } });
  return ((await res.json()).items || []).map((i) => i.name);
}

const PDF = Buffer.from("%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF");
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32)]);
const up = (itemId, fileName, buf, extra = {}) => ({ itemId, fileName, contentType: "x/y", base64Data: buf.toString("base64"), ...extra });

let passed = 0;
async function test(name, fn) {
  await fn();
  passed++;
  console.log("  ok  " + name);
}

async function main() {
  for (const u of Object.values(USERS)) await db.collection("accessControl").doc(u.email).set({ role: u.role, tabs: u.tabs, eraPermissions: [], addedBy: "tracking-attachment-test" });
  const ref = await db.collection("trackingItems").add({ company: "ups", trackingNumbers: ["TEST1"], trackingNumber: "TEST1", name: "attachment test", status: "pending" });
  const other = await db.collection("trackingItems").add({ company: "ups", trackingNumbers: ["TEST2"], trackingNumber: "TEST2", name: "other record", status: "pending" });
  const id = ref.id;
  try {
    let first;
    await test("signed-out caller is rejected", async () => {
      assert.equal((await call("addTrackingAttachment", up(id, "a.pdf", PDF))).error, "UNAUTHENTICATED");
    });
    await test("edit role without the tracking grant is denied (add and get)", async () => {
      assert.equal((await call("addTrackingAttachment", up(id, "a.pdf", PDF), USERS.nogrant.email)).error, "PERMISSION_DENIED");
      assert.equal((await call("getTrackingAttachmentData", { itemId: id, path: "trackingAttachments/" + id + "/x.pdf" }, USERS.nogrant.email)).error, "PERMISSION_DENIED");
    });
    await test("view role cannot add / rename / remove", async () => {
      assert.equal((await call("addTrackingAttachment", up(id, "a.pdf", PDF), USERS.viewer.email)).error, "PERMISSION_DENIED");
      assert.equal((await call("renameTrackingAttachment", { itemId: id, path: "trackingAttachments/" + id + "/x", name: "n" }, USERS.viewer.email)).error, "PERMISSION_DENIED");
      assert.equal((await call("removeTrackingAttachment", { itemId: id, path: "trackingAttachments/" + id + "/x" }, USERS.viewer.email)).error, "PERMISSION_DENIED");
    });
    await test("editor with the grant can add; metadata is stored on the record", async () => {
      const r = await call("addTrackingAttachment", up(id, "Shipping Label.PDF", PDF), USERS.editor.email);
      assert.equal(r.ok, true);
      first = r.attachment;
      assert.equal(first.contentType, "application/pdf"); // canonical, not the client's "x/y"
      assert.equal(first.name, "Shipping Label.PDF");
      assert.equal(first.uploadedBy, USERS.editor.email);
      assert.ok(first.path.startsWith(`trackingAttachments/${id}/`));
      assert.equal((await ref.get()).data().attachments.length, 1);
      assert.deepEqual(await storageNames(id), [first.path]);
    });
    await test("view role with the grant can read the file bytes back", async () => {
      const r = await call("getTrackingAttachmentData", { itemId: id, path: first.path }, USERS.viewer.email);
      assert.equal(Buffer.from(r.base64Data, "base64").equals(PDF), true);
      assert.equal(r.contentType, "application/pdf");
    });
    await test("rejects bad type, mismatched content, oversize and empty uploads", async () => {
      assert.match((await call("addTrackingAttachment", up(id, "run.exe", Buffer.from("MZ")), USERS.editor.email)).message, /allowed file type/);
      assert.match((await call("addTrackingAttachment", up(id, "fake.png", PDF), USERS.editor.email)).message, /valid \.png/);
      assert.match((await call("addTrackingAttachment", up(id, "big.pdf", Buffer.concat([PDF, Buffer.alloc(8 * 1024 * 1024)])), USERS.editor.email)).message, /too large/);
      assert.match((await call("addTrackingAttachment", { itemId: id, fileName: "e.csv", base64Data: "" }, USERS.editor.email)).message, /base64Data/);
      assert.equal((await ref.get()).data().attachments.length, 1); // nothing leaked in
      assert.equal((await storageNames(id)).length, 1);
    });
    await test("a missing record is rejected and leaves no file behind", async () => {
      const r = await call("addTrackingAttachment", up("does-not-exist", "a.pdf", PDF), USERS.editor.email);
      assert.equal(r.error, "NOT_FOUND");
      assert.deepEqual(await storageNames("does-not-exist"), []);
    });
    await test("paths from another record are rejected", async () => {
      const r = await call("getTrackingAttachmentData", { itemId: other.id, path: first.path }, USERS.editor.email);
      assert.equal(r.error, "INVALID_ARGUMENT");
      assert.equal((await call("removeTrackingAttachment", { itemId: other.id, path: first.path }, USERS.editor.email)).error, "INVALID_ARGUMENT");
      assert.equal((await call("getTrackingAttachmentData", { itemId: id, path: `trackingAttachments/${id}/../${other.id}/x.pdf` }, USERS.editor.email)).error, "INVALID_ARGUMENT");
    });
    await test("a path inside the record's folder but not listed on it is not readable", async () => {
      assert.equal((await call("getTrackingAttachmentData", { itemId: id, path: `trackingAttachments/${id}/ghost.pdf` }, USERS.editor.email)).error, "NOT_FOUND");
    });
    await test("rename keeps the extension and the stored file", async () => {
      const r = await call("renameTrackingAttachment", { itemId: id, path: first.path, name: "Invoice" }, USERS.editor.email);
      assert.equal(r.name, "Invoice.pdf");
      assert.equal((await ref.get()).data().attachments[0].name, "Invoice.pdf");
      assert.equal((await ref.get()).data().attachments[0].path, first.path);
    });
    await test("replace swaps the entry in place and deletes the old file", async () => {
      const r = await call("addTrackingAttachment", up(id, "photo.png", PNG, { replacePath: first.path }), USERS.editor.email);
      const list = (await ref.get()).data().attachments;
      assert.equal(list.length, 1);
      assert.equal(list[0].path, r.attachment.path);
      assert.equal(list[0].contentType, "image/png");
      assert.deepEqual(await storageNames(id), [r.attachment.path]);
      first = r.attachment;
    });
    await test("replacing an attachment that no longer exists fails and cleans up", async () => {
      const r = await call("addTrackingAttachment", up(id, "x.png", PNG, { replacePath: `trackingAttachments/${id}/gone.pdf` }), USERS.editor.email);
      assert.equal(r.error, "NOT_FOUND");
      assert.equal((await storageNames(id)).length, 1);
      assert.equal((await ref.get()).data().attachments.length, 1);
    });
    await test("enforces the 20-attachment cap without orphaning the 21st file", async () => {
      for (let i = 0; i < 19; i++) assert.equal((await call("addTrackingAttachment", up(id, `f${i}.pdf`, PDF), USERS.editor.email)).ok, true);
      assert.equal((await ref.get()).data().attachments.length, 20);
      const r = await call("addTrackingAttachment", up(id, "one-too-many.pdf", PDF), USERS.editor.email);
      assert.equal(r.error, "FAILED_PRECONDITION");
      assert.equal((await storageNames(id)).length, 20);
    });
    await test("simultaneous uploads all land (transactional append)", async () => {
      const r2 = await db.collection("trackingItems").add({ company: "ups", trackingNumbers: ["T3"], trackingNumber: "T3", name: "race", status: "pending" });
      const results = await Promise.all([1, 2, 3, 4, 5].map((n) => call("addTrackingAttachment", up(r2.id, `race${n}.pdf`, PDF), USERS.editor.email)));
      assert.ok(results.every((r) => r.ok), JSON.stringify(results));
      assert.equal((await r2.get()).data().attachments.length, 5);
      await call("deleteTrackingItem", { itemId: r2.id }, USERS.editor.email);
    });
    await test("an edit to the record's fields does not touch its attachments", async () => {
      const before = (await ref.get()).data().attachments;
      const r = await call("updateTrackingItem", { itemId: id, company: "ups", trackingNumbers: ["TEST1"], name: "renamed record", status: "delivered" }, USERS.editor.email);
      assert.equal(r.ok, true);
      assert.deepEqual((await ref.get()).data().attachments, before);
    });
    await test("remove drops the entry and deletes the file", async () => {
      const list = (await ref.get()).data().attachments;
      const victim = list[list.length - 1];
      assert.equal((await call("removeTrackingAttachment", { itemId: id, path: victim.path }, USERS.editor.email)).ok, true);
      assert.equal((await ref.get()).data().attachments.length, 19);
      assert.ok(!(await storageNames(id)).includes(victim.path));
    });
    await test("deleting the record deletes all its attachment files", async () => {
      assert.ok((await storageNames(id)).length > 0);
      assert.equal((await call("deleteTrackingItem", { itemId: id }, USERS.editor.email)).ok, true);
      assert.deepEqual(await storageNames(id), []);
    });
    await test("owner (unrestricted) can use the callables without an accessControl doc", async () => {
      const r = await call("addTrackingAttachment", up(other.id, "owner.pdf", PDF), OWNER);
      assert.equal(r.ok, true);
    });
  } finally {
    await call("deleteTrackingItem", { itemId: other.id }, OWNER).catch(() => {});
    await ref.delete().catch(() => {});
    for (const u of Object.values(USERS)) await db.collection("accessControl").doc(u.email).delete().catch(() => {});
  }
  console.log(`\n${passed} integration tests passed.`);
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error("\nFAILED:", err.message || err);
    process.exit(1);
  },
);
