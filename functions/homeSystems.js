// Home Systems purchase list (2026-12-08): the equipment list for the home cameras / data /
// surround-sound job, with a Pending -> Purchased click and Tracking-style fields (carrier,
// Tracking #s, order #, status, date, attachments, email Refresh). One doc per item at
// homeSystemsItems/{id}; files in Storage under homeSystemsAttachments/{itemId}/.
//
// Everything goes through the callables below (Admin SDK). firestore.rules and storage.rules give
// clients no direct access. Gate = same as Layout: the owner, or an EXPLICIT "homeSystems" entry in
// the user's tabs list (a null/unrestricted list does not count), plus a minimum role per call:
// "view" to read, "edit" to change anything. No prices are stored here - the public/private
// price lists live only in "Joseph Serrato/build_page.js".
//
// homeSystemsOpen (bottom of register) is the ONE no-sign-in entry point, used by the standalone page /joseph-serrato/.
//
// Registered from functions/index.js: require("./homeSystems")({...}).

const { validateTrackingUpload, attachmentsOf, renamedAttachmentName } = require("./trackingAttachments");
const { buildSearchTerms, searchTrackingMessages, candidatesFromMessages, commitTrackingRefresh } = require("./trackingRefresh");

const COLLECTION = "homeSystemsItems";
const ATTACHMENT_PREFIX = "homeSystemsAttachments";
const MAX_ATTACHMENTS = 20;
const COMPANIES = ["", "amazon", "lts", "unifi", "fedex", "ups", "usps", "other"];
// pending -> purchased is the one-click step; the rest mirror the Tracking tab (Refresh sets in_transit /
// delivered / issue from emails, "complete" is manual only).
const STATUSES = ["pending", "purchased", "in_transit", "delivered", "issue", "complete"];
const DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const MAX_NUMBERS = 20;
const MAX_ITEMS = 300;

const clip = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// Starting list (no prices). Ids are fixed so seeding is idempotent.
const SEED = [
  ["Cameras and recording", "Lorex 4K 8-channel NVR kit with 6 bullet cameras", 1, "B&H lists N84382-8CA6 (2TB HDD, PoE). Verify model, stock and price on lorex.com before ordering; several Lorex kits are discontinued.", "https://www.bhphotovideo.com/c/product/1687644-REG/lorex_n84382_8ca6_8_channel_4k_uhd.html"],
  ["Cameras and recording", "Weatherproof junction boxes and camera mounts", 6, "One per camera, sealed cable entry."],
  ["Cameras and recording", "UPS, 1000 VA", 1, "Powers NVR, switch and receiver rack gear through a short outage."],
  ["Cameras and recording", "Wall-mount 6U network cabinet with 12-port patch panel", 1, "At the server position on the garage wall."],
  ["Cameras and recording", "Gigabit switch, 8 port", 1, "Desk and TV data drops, plus uplink to the home router."],
  ["Cable and hardware", "Cat6 ethernet cable, 1000 ft spool (Uvital)", 1, "Customer-chosen spool. Confirm solid copper and jacket rating (camera runs leave the building: outdoor or direct-burial, or conduit).", "https://www.amazon.com/dp/B0HFRR6S5G"],
  ["Cable and hardware", "Keystone jacks and wall plates", 2, "TV and desk data drops."],
  ["Cable and hardware", "Speaker wire 16/2 CL3 in-wall, 500 ft spool", 1, "Runs up to 50 ft."],
  ["Cable and hardware", "Speaker wire 14/2 CL3 in-wall, 500 ft spool", 1, "Runs over 50 ft."],
  ["Cable and hardware", "Subwoofer cable, shielded RCA, 25 ft", 1, "Receiver to the living-room sub position."],
  ["Cable and hardware", "Low-voltage brackets, wall plates, staples, conduit stubs", 1, "Allowance."],
  ["Surround sound", "AV receiver, 9.2 channel, Dolby Atmos capable", 1, "Denon AVR-X3800H class. Drives the 5.1 living room, spare channels for 7.1."],
  ["Surround sound", "Multi-zone amplifier, 4 stereo zones (8 channels)", 1, "Master bedroom, kitchen, hallway + guest bath, garage. Russound or Sonos Amp class."],
  ["Surround sound", "In-ceiling speaker, 8 inch 2-way", 5, "Living room, 5 positions (5.1)."],
  ["Surround sound", "In-ceiling speaker, 6.5 inch 2-way", 6, "Master bedroom 2, kitchen 2, hallway 1, guest bath 1."],
  ["Surround sound", "In-ceiling speaker, 6.5 inch, moisture resistant", 2, "Garage, 2 positions."],
  ["Surround sound", "Powered subwoofer, 10 inch", 1, "Living room; position set once the TV wall is confirmed."],
  ["Optional", "In-wall rated optical HDMI, length to confirm", 1, "Needed if the receiver stays in the garage and a TV is on the other side of the house."],
  ["Optional", "7.1 upgrade: 2 rear-surround in-ceiling speakers", 2, "Plus 2 more runs of 16/2 wire from the server."],
].map(([section, name, qty, note, link], i) => ({ id: "seed" + String(i + 1).padStart(2, "0"), order: i + 1, section, name, qty, note: note || "", link: link || "" }));

// ---- Pure validation (unit-testable; no firebase imports) ----------------------------------
function cleanLink(v) {
  const s = clip(v, 400);
  return /^https:\/\/[^\s]+$/i.test(s) ? s : "";
}

// Fields of the Edit form (everything a person types about a purchase). `makeError(msg)` builds the thrown error.
function sanitizeTrackingFields(data, makeError) {
  const d = data || {};
  const company = typeof d.company === "string" ? d.company.trim().toLowerCase() : "";
  if (!COMPANIES.includes(company)) throw makeError("company must be one of: " + COMPANIES.filter(Boolean).join(", ") + ".");
  const raw = Array.isArray(d.trackingNumbers) ? d.trackingNumbers : [];
  const trackingNumbers = [];
  for (const n of raw) {
    const v = clip(n, 120);
    if (v && !trackingNumbers.includes(v)) trackingNumbers.push(v);
  }
  if (trackingNumbers.length > MAX_NUMBERS) throw makeError("An item can have at most " + MAX_NUMBERS + " Tracking # entries.");
  const status = typeof d.status === "string" ? d.status.trim() : "";
  if (!STATUSES.includes(status)) throw makeError("status must be one of: " + STATUSES.join(", ") + ".");
  const dateTime = typeof d.dateTime === "string" && DATETIME_RE.test(d.dateTime.trim()) ? d.dateTime.trim() : null;
  return {
    company,
    trackingNumbers,
    trackingNumber: trackingNumbers[0] || null,
    orderNumber: clip(d.orderNumber, 80) || null,
    status,
    dateTime,
    notes: clip(d.notes, 400) || null,
  };
}

// A new item typed in by a person.
function sanitizeNewItem(data, makeError) {
  const d = data || {};
  const name = clip(d.name, 120);
  if (!name) throw makeError("Name is required.");
  const qty = Math.round(Number(d.qty));
  if (!Number.isFinite(qty) || qty < 1 || qty > 999) throw makeError("Quantity must be a whole number from 1 to 999.");
  return { name, section: clip(d.section, 60) || "Other", qty, note: clip(d.note, 400), link: cleanLink(d.link) };
}

const attachmentPath = (itemId, name, now = Date.now()) => `${ATTACHMENT_PREFIX}/${itemId}/${now}-${String(name).replace(/[^a-zA-Z0-9._-]/g, "_")}`;
const pathBelongsToItem = (path, itemId) => typeof path === "string" && typeof itemId === "string" && !!itemId && path.startsWith(`${ATTACHMENT_PREFIX}/${itemId}/`) && !path.includes("..");

// What the client receives for one doc (timestamps as millis; attachments only well-formed entries).
function publicItem(id, x) {
  const ms = (v) => (v && typeof v.toMillis === "function" ? v.toMillis() : null);
  return {
    id,
    order: typeof x.order === "number" ? x.order : 9999,
    section: x.section || "Other",
    name: x.name || "",
    qty: x.qty || 1,
    note: x.note || "",
    link: x.link || "",
    status: STATUSES.includes(x.status) ? x.status : "pending",
    company: x.company || "",
    trackingNumbers: Array.isArray(x.trackingNumbers) ? x.trackingNumbers : x.trackingNumber ? [x.trackingNumber] : [],
    orderNumber: x.orderNumber || "",
    dateTime: x.dateTime || "",
    notes: x.notes || "",
    purchasedAt: ms(x.purchasedAt),
    purchasedBy: x.purchasedBy || null,
    updatedAt: ms(x.updatedAt),
    updatedBy: x.updatedBy || null,
    updates: Array.isArray(x.updates) ? x.updates : [],
    attachments: attachmentsOf(x),
    lastRefreshedAt: ms(x.lastRefreshedAt),
  };
}

// ---- Shared layout (2026-12-14) ---------------------------------------------------------------
// The standalone page's Layout editor (public/joseph-serrato/layout-editor.js) saves its working layout here so everyone who
// opens the page sees it. One doc, homeSystemsLayout/current = { layout, version, updatedAt, updatedBy }; layout null means
// "the original plan". Each save also writes homeSystemsLayoutHistory/{version} (last LAYOUT_KEEP kept) so a bad edit can be
// recovered by hand. Saves carry the version they were based on; a stale save is answered with { conflict: true, ... } instead
// of overwriting. sanitizeLayout MUST stay in step with clean() in "Joseph Serrato/layout-editor.js" (same ranges and caps).
const LAYOUT_COLLECTION = "homeSystemsLayout";
const LAYOUT_HISTORY = "homeSystemsLayoutHistory";
const LAYOUT_KEEP = 50;
const LAYOUT_W = 1320;
const LAYOUT_H = 1120;
const LAYOUT_LEN_MIN = 30;
const LAYOUT_LEN_MAX = 570;
const lnum = (v, lo, hi, d) => { const n = typeof v === "number" ? v : parseFloat(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
const lstr = (v, d) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 60) : d);
function sanitizeLayout(raw) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.cams) || !Array.isArray(raw.spks) || !Array.isArray(raw.data)) return null;
  const sv = raw.server && typeof raw.server === "object" ? raw.server : {};
  const out = { v: 1, server: { x: lnum(sv.x, 0, LAYOUT_W, LAYOUT_W / 2), y: lnum(sv.y, 0, LAYOUT_H, LAYOUT_H / 2), s: lnum(sv.s, 0.6, 2.2, 1) }, cams: [], spks: [], data: [], fans: [], lights: [], aps: [], subs: [] };
  const xy = (c) => ({ x: lnum(c.x, 0, LAYOUT_W, LAYOUT_W / 2), y: lnum(c.y, 0, LAYOUT_H, LAYOUT_H / 2) });
  raw.cams.slice(0, 40).forEach((c) => {
    if (!c || typeof c !== "object") return;
    const p = xy(c);
    out.cams.push({ name: lstr(c.name, "Camera"), x: p.x, y: p.y, dir: ((lnum(c.dir, -3600, 3600, 0) % 360) + 360) % 360, fov: lnum(c.fov, 10, 180, 76), len: lnum(c.len, LAYOUT_LEN_MIN, LAYOUT_LEN_MAX, 120), ext: c.ext !== false, s: lnum(c.s, 0.6, 2.2, 1) });
  });
  raw.spks.slice(0, 60).forEach((c) => {
    if (!c || typeof c !== "object") return;
    const p = xy(c);
    out.spks.push({ name: lstr(c.name, "Speaker"), zone: lstr(c.zone, "Other"), za: !!c.za, x: p.x, y: p.y, s: lnum(c.s, 0.6, 2.2, 1) });
  });
  raw.data.slice(0, 40).forEach((c) => {
    if (!c || typeof c !== "object") return;
    const p = xy(c);
    out.data.push({ name: lstr(c.name, "Data drop"), x: p.x, y: p.y, s: lnum(c.s, 0.6, 2.2, 1) });
  });
  // ceiling fans and lights (2026-12-15): optional, so layouts saved before they existed still validate
  (Array.isArray(raw.fans) ? raw.fans : []).slice(0, 40).forEach((c) => {
    if (!c || typeof c !== "object") return;
    const p = xy(c);
    out.fans.push({ name: lstr(c.name, "Ceiling fan"), zone: lstr(c.zone, "Other"), za: !!c.za, x: p.x, y: p.y, s: lnum(c.s, 0.6, 2.2, 1) });
  });
  (Array.isArray(raw.lights) ? raw.lights : []).slice(0, 80).forEach((c) => {
    if (!c || typeof c !== "object") return;
    const p = xy(c);
    out.lights.push({ name: lstr(c.name, "Light"), zone: lstr(c.zone, "Other"), za: !!c.za, x: p.x, y: p.y, s: lnum(c.s, 0.6, 2.2, 1) });
  });
  // access points / mesh nodes (PoE Cat6 home runs, counted in the cable total)
  (Array.isArray(raw.aps) ? raw.aps : []).slice(0, 40).forEach((c) => {
    if (!c || typeof c !== "object") return;
    const p = xy(c);
    out.aps.push({ name: lstr(c.name, "AP / node"), zone: lstr(c.zone, "Other"), za: !!c.za, x: p.x, y: p.y, s: lnum(c.s, 0.6, 2.2, 1) });
  });
  // subwoofers (shielded RCA home runs; cap 10)
  (Array.isArray(raw.subs) ? raw.subs : []).slice(0, 10).forEach((c) => {
    if (!c || typeof c !== "object") return;
    const p = xy(c);
    out.subs.push({ name: lstr(c.name, "Subwoofer"), zone: lstr(c.zone, "Other"), za: !!c.za, x: p.x, y: p.y, s: lnum(c.s, 0.6, 2.2, 1) });
  });
  return out;
}

// ---- Shared estimate: Invoice + Schedule (2026-12-14) ---------------------------------------------------------------------
// The standalone page's Invoice and Schedule sections (public/joseph-serrato/invoice-editor.js) are editable and saved here so
// everyone sees the same figures. One doc, homeSystemsEstimate/current = { estimate, version, updatedAt, updatedBy }; estimate
// null means "the original workbook / schedule". Same versioning, conflict and history rules as the shared layout above
// (history in homeSystemsEstimateHistory, last ESTIMATE_KEEP kept). Open-link only, reached through homeSystemsOpen.
// sanitizeEstimate MUST stay in step with clean() in "Joseph Serrato/invoice-editor.js" (same caps and ranges).
//   estimate = { v: 1, materials: [{ n, q, p: [low, mid, high], b }], labor: [{ n, h: [low, mid, high], d }],
//                rate: [low, mid, high], schedule: [{ id, n, days, d }] }
const ESTIMATE_COLLECTION = "homeSystemsEstimate";
const ESTIMATE_HISTORY = "homeSystemsEstimateHistory";
const ESTIMATE_KEEP = 50;
const BUYER_COLLECTION = "homeSystemsBuyers";
const BUYERS = ["huy", "customer"];
const BUYER_KEY_RE = /^[bo]\d{1,3}$/;
const enumr = (v, lo, hi, d, dp) => { const n = typeof v === "number" ? v : parseFloat(v); if (!Number.isFinite(n)) return d; const f = Math.pow(10, dp); return Math.round(Math.min(hi, Math.max(lo, n)) * f) / f; };
const etext = (v, max, d) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : d);
const etriple = (v, lo, hi, dp) => { const a = Array.isArray(v) ? v : []; return [0, 1, 2].map((i) => enumr(a[i], lo, hi, 0, dp)); };
function sanitizeEstimate(raw) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.materials) || !Array.isArray(raw.labor) || !Array.isArray(raw.schedule)) return null;
  const out = { v: 1, materials: [], labor: [], rate: etriple(raw.rate, 0, 1000, 2), schedule: [] };
  raw.materials.slice(0, 80).forEach((m) => {
    if (!m || typeof m !== "object") return;
    out.materials.push({ n: etext(m.n, 120, "Item"), q: enumr(m.q, 0, 1000, 1, 2), p: etriple(m.p, 0, 1000000, 2), b: etext(m.b, 240, "") });
  });
  raw.labor.slice(0, 30).forEach((m) => {
    if (!m || typeof m !== "object") return;
    out.labor.push({ n: etext(m.n, 80, "Phase"), h: etriple(m.h, 0, 2000, 1), d: etext(m.d, 240, "") });
  });
  const seen = new Set();
  raw.schedule.slice(0, 40).forEach((m) => {
    if (!m || typeof m !== "object") return;
    let id = Math.round(enumr(m.id, 1, 9999, 0, 0));
    if (!id || seen.has(id)) { id = 1; while (seen.has(id)) id++; }
    seen.add(id);
    out.schedule.push({ id, n: etext(m.n, 80, "Phase"), days: enumr(m.days, 0, 365, 1, 1), d: etext(m.d, 300, "") });
  });
  return out;
}

function register({ onCall, HttpsError, db, bucket, FieldValue, requireRole, getAccessInfo, ownerEmail, getGraphClient, mailboxUser }) {
  const fail = (m) => new HttpsError("invalid-argument", m);
  // Open-link calls (t.open, built only by homeSystemsOpen below) skip the sign-in check on purpose: the owner chose a
  // fully open standalone page (2026-12-09). Everything else still needs the owner / explicit Home Systems grant.
  async function requireAccess(t, role) {
    if (t.open) return;
    await requireRole(t, role);
    const email = String(t.auth.token.email || "").toLowerCase();
    if (email === String(ownerEmail || "").toLowerCase()) return;
    const info = await getAccessInfo(email);
    if (!(Array.isArray(info.tabs) && info.tabs.includes("homeSystems"))) throw new HttpsError("permission-denied", "You don't have access to Home Systems.");
  }
  const idOf = (t) => {
    const id = typeof t.data?.itemId === "string" ? t.data.itemId.trim() : "";
    if (!id || id.includes("/")) throw new HttpsError("invalid-argument", "itemId (string) is required.");
    return id;
  };
  const refOf = (id) => db.collection(COLLECTION).doc(id);
  const mustExist = async (id) => {
    const snap = await refOf(id).get();
    if (!snap.exists) throw new HttpsError("not-found", "That item no longer exists.");
    return snap;
  };
  async function mutateAttachments(id, fn) {
    const ref = refOf(id);
    return db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (!snap.exists) throw new HttpsError("not-found", "That item no longer exists.");
      const result = fn(attachmentsOf(snap.data()));
      tx.update(ref, { attachments: result.next });
      return result;
    });
  }
  const pathArg = (path, id) => {
    if (!pathBelongsToItem(path, id)) throw new HttpsError("invalid-argument", "path does not belong to this item.");
    return path;
  };

  const handlers = {};
  const def = (name, opts, fn) => { handlers[name] = fn; return onCall(opts, fn); };
  const exported = {
    // Lists every item (seeding the starting list the first time). Re-called after each change.
    homeSystemsList: def("homeSystemsList", { timeoutSeconds: 30 }, async (t) => {
      await requireAccess(t, "view");
      let snap = await db.collection(COLLECTION).get();
      if (snap.empty) {
        const batch = db.batch();
        SEED.forEach((s) => batch.set(refOf(s.id), { order: s.order, section: s.section, name: s.name, qty: s.qty, note: s.note, link: s.link, status: "pending", createdAt: FieldValue.serverTimestamp(), createdBy: "seed" }, { merge: true }));
        await batch.commit();
        snap = await db.collection(COLLECTION).get();
      }
      const items = snap.docs.map((d) => publicItem(d.id, d.data())).sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
      return { items };
    }),

    // The one-click step: Pending -> Purchased (or any status via the dropdown/undo).
    homeSystemsSetStatus: def("homeSystemsSetStatus", { timeoutSeconds: 30 }, async (t) => {
      await requireAccess(t, "edit");
      const id = idOf(t);
      const status = typeof t.data?.status === "string" ? t.data.status.trim() : "";
      if (!STATUSES.includes(status)) throw fail("status must be one of: " + STATUSES.join(", ") + ".");
      const snap = await mustExist(id);
      const patch = { status, updatedAt: FieldValue.serverTimestamp(), updatedBy: t.auth.token.email };
      if (status === "purchased" && snap.data().status !== "purchased") {
        patch.purchasedAt = FieldValue.serverTimestamp();
        patch.purchasedBy = t.auth.token.email;
      }
      await refOf(id).set(patch, { merge: true });
      return { ok: true };
    }),

    // Edit form (carrier, Tracking #s, order #, status, date, notes). Never touches updates/attachments.
    homeSystemsUpdateItem: def("homeSystemsUpdateItem", { timeoutSeconds: 30 }, async (t) => {
      await requireAccess(t, "edit");
      const id = idOf(t);
      const f = sanitizeTrackingFields(t.data, fail);
      const snap = await mustExist(id);
      const patch = { ...f, updatedAt: FieldValue.serverTimestamp(), updatedBy: t.auth.token.email };
      if (f.status === "purchased" && snap.data().status !== "purchased") {
        patch.purchasedAt = FieldValue.serverTimestamp();
        patch.purchasedBy = t.auth.token.email;
      }
      await refOf(id).set(patch, { merge: true });
      return { ok: true };
    }),

    homeSystemsAddItem: def("homeSystemsAddItem", { timeoutSeconds: 30 }, async (t) => {
      await requireAccess(t, "edit");
      const f = sanitizeNewItem(t.data, fail);
      const all = await db.collection(COLLECTION).get();
      if (all.size >= MAX_ITEMS) throw new HttpsError("failed-precondition", `The list can have at most ${MAX_ITEMS} items.`);
      const order = all.docs.reduce((m, d) => Math.max(m, typeof d.data().order === "number" ? d.data().order : 0), 0) + 1;
      const ref = await db.collection(COLLECTION).add({ ...f, order, status: "pending", createdAt: FieldValue.serverTimestamp(), createdBy: t.auth.token.email });
      return { ok: true, id: ref.id };
    }),

    homeSystemsDeleteItem: def("homeSystemsDeleteItem", { timeoutSeconds: 30 }, async (t) => {
      await requireAccess(t, "edit");
      const id = idOf(t);
      await refOf(id).delete();
      await bucket.deleteFiles({ prefix: `${ATTACHMENT_PREFIX}/${id}/` }).catch((e) => console.error("homeSystemsDeleteItem: could not remove attachments:", e.message));
      return { ok: true };
    }),

    homeSystemsAddAttachment: def("homeSystemsAddAttachment", { timeoutSeconds: 60, memory: "512MiB" }, async (t) => {
      await requireAccess(t, "edit");
      const id = idOf(t);
      const up = validateTrackingUpload(t.data, fail);
      await mustExist(id);
      const path = attachmentPath(id, up.name);
      await bucket.file(path).save(up.buffer, { contentType: up.contentType, metadata: { cacheControl: "private, max-age=0" } });
      const entry = { path, name: up.name, contentType: up.contentType, size: up.buffer.length, uploadedAt: new Date().toISOString(), uploadedBy: t.auth.token.email };
      try {
        await mutateAttachments(id, (list) => {
          if (list.length >= MAX_ATTACHMENTS) throw new HttpsError("failed-precondition", `An item can have at most ${MAX_ATTACHMENTS} attachments.`);
          return { next: [...list, entry] };
        });
      } catch (e) {
        await bucket.file(path).delete().catch(() => {}); // metadata never landed: don't leave the file behind
        throw e;
      }
      return { ok: true, attachment: entry };
    }),

    homeSystemsRenameAttachment: def("homeSystemsRenameAttachment", { timeoutSeconds: 30 }, async (t) => {
      await requireAccess(t, "edit");
      const id = idOf(t);
      const path = pathArg(t.data?.path, id);
      let name = "";
      await mutateAttachments(id, (list) => {
        const at = list.findIndex((a) => a.path === path);
        if (at < 0) throw new HttpsError("not-found", "That attachment no longer exists.");
        name = renamedAttachmentName(t.data?.name, list[at].name);
        if (!name) throw fail("A file name is required.");
        const next = list.slice();
        next[at] = { ...list[at], name };
        return { next };
      });
      return { ok: true, name };
    }),

    homeSystemsRemoveAttachment: def("homeSystemsRemoveAttachment", { timeoutSeconds: 30 }, async (t) => {
      await requireAccess(t, "edit");
      const id = idOf(t);
      const path = pathArg(t.data?.path, id);
      await mutateAttachments(id, (list) => ({ next: list.filter((a) => a.path !== path) }));
      await bucket.file(path).delete().catch(() => {});
      return { ok: true };
    }),

    homeSystemsGetAttachmentData: def("homeSystemsGetAttachmentData", { timeoutSeconds: 60, memory: "512MiB" }, async (t) => {
      await requireAccess(t, "view");
      const id = idOf(t);
      const path = pathArg(t.data?.path, id);
      const snap = await mustExist(id);
      const att = attachmentsOf(snap.data()).find((a) => a.path === path);
      if (!att) throw new HttpsError("not-found", "That attachment no longer exists.");
      try {
        const [buf] = await bucket.file(path).download();
        return { base64Data: buf.toString("base64"), contentType: att.contentType || "application/octet-stream", name: att.name };
      } catch (e) {
        console.error(`homeSystemsGetAttachmentData: could not read ${path}:`, e.message);
        throw new HttpsError("not-found", "Could not read that attachment.");
      }
    }),

    // Same mailbox search + status rule as the Tracking tab's Refresh (functions/trackingRefresh.js). Searches by
    // the item's Order # and Tracking #s, not its generic name, so an item needs at least one of those first.
    homeSystemsRefresh: def("homeSystemsRefresh", { timeoutSeconds: 120 }, async (t) => {
      await requireAccess(t, "edit");
      const id = idOf(t);
      const snap = await mustExist(id);
      const d = snap.data();
      const terms = buildSearchTerms({ name: d.orderNumber || "", trackingNumbers: Array.isArray(d.trackingNumbers) ? d.trackingNumbers : [] });
      if (!terms.length) throw new HttpsError("failed-precondition", "Add an Order # or Tracking # to this item so its emails can be found.");
      let messages;
      try {
        messages = await searchTrackingMessages(await getGraphClient(), terms);
      } catch (e) {
        console.error("homeSystemsRefresh: mail search failed:", e);
        throw new HttpsError("unavailable", "Unable to refresh tracking information. Please try again.");
      }
      const candidates = candidatesFromMessages(messages, terms, mailboxUser);
      return await commitTrackingRefresh(db, refOf(id), candidates, t.auth.token.email, FieldValue, (m) => new HttpsError("not-found", m));
    }),
  };

  // Shared layout actions: open-link only (no signed-in callable is exported for them), reached through homeSystemsOpen.
  const layoutRef = () => db.collection(LAYOUT_COLLECTION).doc("current");
  const layoutHistRef = (version) => db.collection(LAYOUT_HISTORY).doc(String(version).padStart(6, "0"));
  handlers.layoutGet = async () => {
    const snap = await layoutRef().get();
    if (!snap.exists) return { version: 0, layout: null, updatedAt: 0 };
    const x = snap.data();
    return { version: Number.isInteger(x.version) ? x.version : 0, layout: x.layout || null, updatedAt: x.updatedAt && x.updatedAt.toMillis ? x.updatedAt.toMillis() : 0 };
  };
  // { layout: object | null (null = back to the original plan), baseVersion: int, force?: true }
  handlers.layoutSave = async (t) => {
    const baseVersion = Number.isInteger(t.data?.baseVersion) ? t.data.baseVersion : -1;
    if (baseVersion < 0) throw fail("baseVersion (integer) is required.");
    const force = t.data?.force === true;
    let layout = null;
    if (t.data?.layout !== null && t.data?.layout !== undefined) {
      layout = sanitizeLayout(t.data.layout);
      if (!layout) throw fail("That is not a valid layout.");
    }
    return db.runTransaction(async (tx) => {
      const snap = await tx.get(layoutRef());
      const cur = snap.exists ? snap.data() : {};
      const curVersion = Number.isInteger(cur.version) ? cur.version : 0;
      if (!force && baseVersion !== curVersion) return { conflict: true, version: curVersion, layout: cur.layout || null };
      const version = curVersion + 1;
      tx.set(layoutRef(), { layout, version, updatedAt: FieldValue.serverTimestamp(), updatedBy: "open link" });
      tx.set(layoutHistRef(version), { layout, version, savedAt: FieldValue.serverTimestamp() });
      if (version > LAYOUT_KEEP) tx.delete(layoutHistRef(version - LAYOUT_KEEP));
      return { ok: true, version };
    });
  };

  // Shared estimate (Invoice + Schedule): same shape as the layout actions above.
  const estimateRef = () => db.collection(ESTIMATE_COLLECTION).doc("current");
  const estimateHistRef = (version) => db.collection(ESTIMATE_HISTORY).doc(String(version).padStart(6, "0"));
  handlers.estimateGet = async () => {
    const snap = await estimateRef().get();
    if (!snap.exists) return { version: 0, estimate: null, updatedAt: 0 };
    const x = snap.data();
    return { version: Number.isInteger(x.version) ? x.version : 0, estimate: x.estimate || null, updatedAt: x.updatedAt && x.updatedAt.toMillis ? x.updatedAt.toMillis() : 0 };
  };
  // { estimate: object | null (null = back to the original), baseVersion: int, force?: true }
  handlers.estimateSave = async (t) => {
    const baseVersion = Number.isInteger(t.data?.baseVersion) ? t.data.baseVersion : -1;
    if (baseVersion < 0) throw fail("baseVersion (integer) is required.");
    const force = t.data?.force === true;
    let estimate = null;
    if (t.data?.estimate !== null && t.data?.estimate !== undefined) {
      estimate = sanitizeEstimate(t.data.estimate);
      if (!estimate) throw fail("That is not a valid estimate.");
    }
    return db.runTransaction(async (tx) => {
      const snap = await tx.get(estimateRef());
      const cur = snap.exists ? snap.data() : {};
      const curVersion = Number.isInteger(cur.version) ? cur.version : 0;
      if (!force && baseVersion !== curVersion) return { conflict: true, version: curVersion, estimate: cur.estimate || null };
      const version = curVersion + 1;
      tx.set(estimateRef(), { estimate, version, updatedAt: FieldValue.serverTimestamp(), updatedBy: "open link" });
      tx.set(estimateHistRef(version), { estimate, version, savedAt: FieldValue.serverTimestamp() });
      if (version > ESTIMATE_KEEP) tx.delete(estimateHistRef(version - ESTIMATE_KEEP));
      return { ok: true, version };
    });
  };

  // Who buys each equipment row (Equipment table on /joseph-serrato/): one doc, homeSystemsBuyers/current = { map: { <rowKey>: "huy" | "customer" } }.
  // Last write wins per row (no versioning): each tick only touches its own row. rowKey = "b<n>" (main list) or "o<n>" (optional list).
  const buyerRef = () => db.collection(BUYER_COLLECTION).doc("current");
  handlers.buyerGet = async () => {
    const snap = await buyerRef().get();
    const m = snap.exists && snap.data().map && typeof snap.data().map === "object" ? snap.data().map : {};
    const map = {};
    Object.keys(m).forEach((k) => { if (BUYER_KEY_RE.test(k) && BUYERS.includes(m[k])) map[k] = m[k]; });
    return { map };
  };
  // { key: "b3", who: "huy" | "customer" | "" (clear) }
  handlers.buyerSet = async (t) => {
    const key = typeof t.data?.key === "string" ? t.data.key : "";
    const who = typeof t.data?.who === "string" ? t.data.who : "";
    if (!BUYER_KEY_RE.test(key)) throw fail("Unknown row.");
    if (who !== "" && !BUYERS.includes(who)) throw fail("Unknown buyer.");
    await buyerRef().set({ map: { [key]: who === "" ? FieldValue.delete() : who }, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    return { ok: true };
  };

  // One public callable (no sign-in) that runs the same handlers as above for the standalone page. Email Refresh is NOT
  // offered here (it would search the company mailbox for anyone). The actor recorded in the history is "open link".
  const OPEN_ACTIONS = ["layoutGet", "layoutSave", "estimateGet", "estimateSave", "buyerGet", "buyerSet", "homeSystemsList","homeSystemsSetStatus", "homeSystemsUpdateItem", "homeSystemsAddItem", "homeSystemsDeleteItem", "homeSystemsAddAttachment", "homeSystemsRenameAttachment", "homeSystemsRemoveAttachment", "homeSystemsGetAttachmentData"];
  exported.homeSystemsOpen = onCall({ timeoutSeconds: 60, memory: "512MiB" }, async (t) => {
    const action = typeof t.data?.action === "string" ? t.data.action : "";
    if (!OPEN_ACTIONS.includes(action)) throw new HttpsError("invalid-argument", "Unknown action.");
    const payload = t.data.payload && typeof t.data.payload === "object" ? t.data.payload : {};
    return handlers[action]({ data: payload, auth: { token: { email: "open link" } }, open: true });
  });
  return exported;
}

module.exports = register;
module.exports.COMPANIES = COMPANIES;
module.exports.STATUSES = STATUSES;
module.exports.SEED = SEED;
module.exports.sanitizeTrackingFields = sanitizeTrackingFields;
module.exports.sanitizeNewItem = sanitizeNewItem;
module.exports.pathBelongsToItem = pathBelongsToItem;
module.exports.attachmentPath = attachmentPath;
module.exports.publicItem = publicItem;
module.exports.sanitizeLayout = sanitizeLayout;
module.exports.sanitizeEstimate = sanitizeEstimate;
