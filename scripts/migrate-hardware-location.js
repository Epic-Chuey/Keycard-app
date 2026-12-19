// One-time: rewrites hardwareRequestHistory.locationText on Phone/Laptop records
// to the first entry's own Location (2026-10-23). Those two modes hide the shared
// Location field, so records saved before the fix hold a blank/stale value there.
// Entry rows (and the Edit snapshot) are untouched. Printer records are skipped.
//
//   node scripts/migrate-hardware-location.js            # dry run, lists changes
//   node scripts/migrate-hardware-location.js --apply    # writes
//
// Auth: same as scripts/measure-storage.js (GOOGLE_APPLICATION_CREDENTIALS or gcloud ADC).
const path = require("path");
const admin = require(path.join(__dirname, "..", "functions", "node_modules", "firebase-admin"));

admin.initializeApp({ projectId: "keycard-helpdesk" });
const db = admin.firestore();

const firstEntryLocation = (data) => {
  for (const en of Array.isArray(data.entries) ? data.entries : []) {
    const row = (en.rows || []).find((r) => r.label === "Location");
    if (row && String(row.value || "").trim()) return String(row.value).trim();
  }
  return "";
};

(async () => {
  const apply = process.argv.includes("--apply");
  const snap = await db.collection("hardwareRequestHistory").where("mode", "in", ["phone", "laptop"]).get();
  const changes = [];
  snap.docs.forEach((d) => {
    const data = d.data(), want = firstEntryLocation(data), have = String(data.locationText || "");
    if (want && want !== have) changes.push({ ref: d.ref, id: d.id, mode: data.mode, have, want });
  });
  console.log(`${snap.size} Phone/Laptop record(s); ${changes.length} to update.`);
  changes.forEach((c) => console.log(` ${c.id} [${c.mode}] "${c.have}" -> "${c.want}"`));
  if (!apply) return console.log("Dry run - pass --apply to write.");
  for (let i = 0; i < changes.length; i += 400) {
    const batch = db.batch();
    changes.slice(i, i + 400).forEach((c) => batch.update(c.ref, { locationText: c.want }));
    await batch.commit();
  }
  console.log("Updated.");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
