// Layout tab "Locations" (2026-10-21): named, shared layouts stored online.
//
// Each location is one layout (floor-plan background + markers + shapes + rules,
// i.e. the tool's own JSON). Because the background image can be many MB, the
// layout JSON lives in Cloud Storage (`networkMapLocations/<id>.json`) and only a
// small index doc lives in Firestore (`networkMapLocations/<id>`: name, size,
// who/when). Clients never touch either directly (rules are write:false/read:false
// for clients) - everything goes through these callables, which require the
// "networkMap" tab grant (owner, or an explicit entry in the user's tabs list;
// a null/unrestricted list does NOT count, same rule as canSeeNetworkMap()).
//
// Registered from functions/index.js: require("./networkMapLocations")({...}).

const COLLECTION = "networkMapLocations";
const MAX_LAYOUT_BYTES = 24 * 1024 * 1024; // callable request cap is 32 MiB; JSON text is sent as a string
const NAME_MAX = 80;

function cleanName(v) {
  return typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, NAME_MAX) : "";
}

module.exports = function registerNetworkMapLocations({ onCall, HttpsError, db, bucket, FieldValue, requireRole, getAccessInfo, ownerEmail }) {
  async function requireLayoutAccess(t, role) {
    await requireRole(t, role);
    const email = String(t.auth.token.email || "").toLowerCase();
    if (email === String(ownerEmail || "").toLowerCase()) return;
    const info = await getAccessInfo(email);
    if (!(Array.isArray(info.tabs) && info.tabs.includes("networkMap"))) {
      throw new HttpsError("permission-denied", "You don't have access to Layout.");
    }
  }
  const idOf = (t) => {
    const id = typeof t.data?.id === "string" ? t.data.id.trim() : "";
    if (!/^[A-Za-z0-9]{10,40}$/.test(id)) throw new HttpsError("invalid-argument", "A valid location id is required.");
    return id;
  };
  const millis = (v) => (v && typeof v.toMillis === "function" ? v.toMillis() : null);
  const filePath = (id) => `${COLLECTION}/${id}.json`;

  return {
    networkMapLocationsList: onCall({ timeoutSeconds: 30 }, async (t) => {
      await requireLayoutAccess(t, "view");
      const snap = await db.collection(COLLECTION).get();
      const locations = snap.docs
        .map((d) => {
          const x = d.data();
          return { id: d.id, name: x.name || "(unnamed)", bytes: x.bytes || 0, updatedAt: millis(x.updatedAt), updatedBy: x.updatedBy || null };
        })
        .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
      return { locations };
    }),

    networkMapLocationGet: onCall({ timeoutSeconds: 60, memory: "512MiB" }, async (t) => {
      await requireLayoutAccess(t, "view");
      const id = idOf(t);
      const ref = db.collection(COLLECTION).doc(id);
      const doc = await ref.get();
      if (!doc.exists) throw new HttpsError("not-found", "That location no longer exists.");
      const [buf] = await bucket.file(filePath(id)).download();
      const x = doc.data();
      return { id, name: x.name, layoutJson: buf.toString("utf8"), updatedAt: millis(x.updatedAt), updatedBy: x.updatedBy || null };
    }),

    // Create (no id) or overwrite (id). `name` is required on create; on overwrite
    // it is optional (omitted = keep the current name).
    networkMapLocationSave: onCall({ timeoutSeconds: 120, memory: "512MiB" }, async (t) => {
      await requireLayoutAccess(t, "edit");
      const layoutJson = t.data?.layoutJson;
      if (typeof layoutJson !== "string" || !layoutJson) throw new HttpsError("invalid-argument", "layoutJson (string) is required.");
      const bytes = Buffer.byteLength(layoutJson, "utf8");
      if (bytes > MAX_LAYOUT_BYTES) throw new HttpsError("invalid-argument", "This layout is too large to store online (max 24 MB). Try a smaller background image.");
      let parsed;
      try { parsed = JSON.parse(layoutJson); } catch (e) { throw new HttpsError("invalid-argument", "layoutJson is not valid JSON."); }
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new HttpsError("invalid-argument", "layoutJson is not a layout object.");
      const email = t.auth.token.email;
      const name = cleanName(t.data?.name);
      let ref;
      let created = false;
      if (t.data?.id) {
        ref = db.collection(COLLECTION).doc(idOf(t));
        if (!(await ref.get()).exists) throw new HttpsError("not-found", "That location no longer exists. Use Save as to create it again.");
      } else {
        if (!name) throw new HttpsError("invalid-argument", "A location name is required.");
        ref = db.collection(COLLECTION).doc();
        created = true;
      }
      await bucket.file(filePath(ref.id)).save(Buffer.from(layoutJson, "utf8"), { contentType: "application/json", resumable: false });
      const fields = { bytes, updatedAt: FieldValue.serverTimestamp(), updatedBy: email };
      if (name) fields.name = name;
      if (created) { fields.createdAt = FieldValue.serverTimestamp(); fields.createdBy = email; }
      await ref.set(fields, { merge: true });
      return { ok: true, id: ref.id, name: name || (await ref.get()).data().name };
    }),

    networkMapLocationRename: onCall({ timeoutSeconds: 30 }, async (t) => {
      await requireLayoutAccess(t, "edit");
      const id = idOf(t);
      const name = cleanName(t.data?.name);
      if (!name) throw new HttpsError("invalid-argument", "A location name is required.");
      const ref = db.collection(COLLECTION).doc(id);
      if (!(await ref.get()).exists) throw new HttpsError("not-found", "That location no longer exists.");
      await ref.set({ name, updatedAt: FieldValue.serverTimestamp(), updatedBy: t.auth.token.email }, { merge: true });
      return { ok: true, name };
    }),

    networkMapLocationDelete: onCall({ timeoutSeconds: 30 }, async (t) => {
      await requireLayoutAccess(t, "edit");
      const id = idOf(t);
      await db.collection(COLLECTION).doc(id).delete();
      await bucket.file(filePath(id)).delete().catch(() => {});
      return { ok: true };
    }),
  };
};
