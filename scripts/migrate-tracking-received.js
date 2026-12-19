// One-time: rewrites trackingItems with status "received" to "delivered" (the
// Received status was retired 2026-10-23). The app already treats legacy
// "received" as Delivered everywhere, so running this is optional cleanup.
//
//   node scripts/migrate-tracking-received.js            # dry run, lists matches
//   node scripts/migrate-tracking-received.js --apply    # writes
//
// Auth: same as scripts/measure-storage.js (GOOGLE_APPLICATION_CREDENTIALS or gcloud ADC).
const path = require("path");
const admin = require(path.join(__dirname, "..", "functions", "node_modules", "firebase-admin"));

admin.initializeApp({ projectId: "keycard-helpdesk" });
const db = admin.firestore();

(async () => {
  const apply = process.argv.includes("--apply");
  const snap = await db.collection("trackingItems").where("status", "==", "received").get();
  console.log(`${snap.size} record(s) with status "received".`);
  snap.docs.forEach((d) => console.log(" ", d.id, d.data().name || ""));
  if (!apply) return console.log("Dry run - pass --apply to write.");
  const batch = db.batch();
  snap.docs.forEach((d) => batch.update(d.ref, { status: "delivered" }));
  await batch.commit();
  console.log("Updated to delivered.");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
