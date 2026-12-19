// Tracking "Refresh" (2026-10-07, per Huy's written spec): look for email
// updates about one trackingItems record in the shared delegated mailbox, and
// turn each genuinely new one into a history entry on that record.
//
// This file is the pure part (no firebase imports) so it can be unit-tested
// with a fake Graph client: building the search terms from the record's NAME /
// Tracking #, verifying a hit really mentions the order, classifying the email
// into a delivery status, and merging new entries into the stored history
// without duplicates. The callable (`refreshTrackingItem`, functions/index.js)
// owns auth, the real Graph client and the Firestore transaction.
//
// History lives on the record itself as `updates: [{ id, at, status, note,
// subject, from, webLink, ... }]` (newest first) - not a subcollection - so the
// existing always-live trackingItems listener and read rule cover it with no
// new collection, rule or listener.

const crypto = require("crypto");

const TRACKING_UPDATE_STATUSES = [
  "confirmed",
  "processing",
  "shipped",
  "in_transit",
  "out_for_delivery",
  "delivered",
  "delivery_attempted",
  "delayed",
  "lost",
  "returned",
  "cancelled",
  "exception",
];
const TRACKING_UPDATES_MAX = 200;
const NOTE_MAX = 300;
const SEARCH_TOP = 50;
const MAX_SEARCH_TERMS = 8; // NAME identifiers + every Tracking # on the record

// ---- Search terms -----------------------------------------------------------
const alnum = (s) => String(s == null ? "" : s).toLowerCase().replace(/[^a-z0-9]/g, "");

// Identifier-looking tokens in the NAME: at least one digit, 5+ chars once
// punctuation is dropped ("Order Number #US6343515" -> "US6343515",
// "112-1234567-1234567" stays hyphenated for the search but compares as digits).
function identifiersFromName(name) {
  const out = [];
  const re = /[A-Za-z0-9][A-Za-z0-9-]{3,}[A-Za-z0-9]/g;
  let m;
  while ((m = re.exec(String(name || "")))) {
    const tok = m[0];
    if (/\d/.test(tok) && alnum(tok).length >= 5) out.push(tok);
  }
  return out;
}

// Returns [{ search, match, kind }]. `search` is the quoted phrase sent to Graph;
// `match` is the normalized form a candidate message must contain to count.
// NAME is the primary reference (spec); the record's Tracking # is a second,
// very specific identifier. A NAME with no identifier-like token falls back to
// the whole NAME as a phrase so a plain-text name still searches.
function buildSearchTerms(item) {
  const terms = [];
  const seen = new Set();
  const add = (search, kind, match) => {
    const clean = String(search).replace(/["\\]/g, " ").replace(/\s+/g, " ").trim();
    const key = match || clean.toLowerCase();
    if (!clean || !key || seen.has(key)) return;
    seen.add(key);
    terms.push({ search: clean, match: key, kind });
  };
  identifiersFromName(item && item.name).forEach((t) => add(t, "id", alnum(t)));
  const nums = Array.isArray(item && item.trackingNumbers) && item.trackingNumbers.length ? item.trackingNumbers : [item && item.trackingNumber];
  nums.forEach((n) => {
    const tn = String(n || "").trim();
    if (alnum(tn).length >= 6) add(tn, "id", alnum(tn));
  });
  if (!terms.length) {
    const nm = String((item && item.name) || "").replace(/^\s*(?:order(?:\s+number)?|tracking(?:\s+number)?)\s*[#:]*\s*/i, "").trim();
    if (nm.length >= 6) add(nm, "phrase", nm.toLowerCase());
  }
  return terms.slice(0, MAX_SEARCH_TERMS);
}

// ---- Text helpers -----------------------------------------------------------
function htmlToText(html) {
  return String(html || "")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|tr|li|h\d)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/[ \t\r\f\v]+/g, " ")
    .replace(/\s*\n\s*/g, "\n")
    .trim();
}

function messageText(msg) {
  const b = msg && msg.body;
  if (!b || !b.content) return String((msg && msg.bodyPreview) || "");
  return b.contentType === "text" ? String(b.content) : htmlToText(b.content);
}

// Does the message actually mention the identifier? ($search is fuzzy/stemmed;
// this keeps "avoid unrelated emails" honest.) Compared punctuation-free.
function mentionsTerm(msg, text, term) {
  const hay = (String(msg.subject || "") + " " + text);
  return term.kind === "phrase" ? hay.toLowerCase().includes(term.match) : alnum(hay).includes(term.match);
}

// ---- Classification ---------------------------------------------------------
// Future / negated mentions ("will be delivered", "once it ships", "not yet
// delivered") must not read as the event itself, so they are blanked first.
const NEGATED = /\b(?:will be|will get|to be|once|when|until|if|should be|expected to be|scheduled to be|going to be|not yet|not|hasn'?t been|has not been|haven'?t been|have not been|can'?t be|cannot be|isn'?t|never)\s+(?:[\w']+\s+){0,2}?(?:delivered|shipped|dispatched|returned|cancell?ed|delayed)\b/gi;

// Ordered most-meaningful first: the first status whose pattern hits wins.
const STATUS_RULES = [
  ["cancelled", /\b(?:(?:has been|was|is|been|order|shipment|delivery)\s+cancell?ed|order cancell?ation|cancell?ation confirmation)\b/i],
  ["returned", /\b(?:returned to sender|return to sender|(?:has been|was|is being|been)\s+returned|return(?:ed)? shipment)\b/i],
  ["lost", /\b(?:lost in transit|(?:package|shipment|parcel)\s+(?:is |was |has been )?lost|lost (?:package|shipment|parcel)|unable to locate (?:your )?(?:package|shipment))\b/i],
  ["delivery_attempted", /\b(?:delivery attempt(?:ed)?|attempted (?:to deliver|delivery)|unable to deliver|(?:could not|couldn'?t) (?:be )?deliver|missed delivery|(?:no one|nobody) (?:was )?(?:available|home)|we missed you|delivery (?:was )?unsuccessful|undeliverable)\b/i],
  ["exception", /\b(?:delivery exception|shipment exception|exception|held at (?:customs|facility)|customs (?:delay|hold)|address (?:issue|problem)|damaged|(?:package|shipment) (?:is )?on hold)\b/i],
  ["delayed", /\b(?:delay(?:ed)?|running late|late delivery|arriving later|new delivery date|(?:delivery|arrival) (?:date )?(?:has )?(?:changed|been updated|rescheduled)|rescheduled)\b/i],
  ["delivered", /\b(?:delivered|delivery complete|signed for by|left (?:at|with) (?:the )?(?:front|back|side|mail|reception|receptionist|neighbor|individual))\b/i],
  ["out_for_delivery", /\b(?:out for delivery|scheduled for delivery today|arriving today|delivery today|on (?:the|its|our) way to you today)\b/i],
  ["in_transit", /\b(?:in transit|on (?:the|its) way|departed|arrived at|picked up|in the (?:mail|network)|(?:at|in) (?:a |the )?(?:local )?(?:facility|hub))\b/i],
  ["shipped", /\b(?:has shipped|have shipped|shipped|dispatched|label created|shipping confirmation|shipment confirmation|shipment notification)\b/i],
  ["processing", /\b(?:order (?:is )?(?:being )?processing|processing (?:your )?order|being processed|is being prepared|preparing (?:your )?(?:order|shipment)|ready to ship|back-?ordered?|awaiting (?:shipment|fulfillment))\b/i],
  ["confirmed", /\b(?:order (?:confirmation|confirmed|received|placed|has been placed)|thank(?:s| you) for (?:your )?order|we(?:'ve| have) received your order|ordered:)/i],
];

function matchStatus(s) {
  const text = String(s || "").replace(NEGATED, " ");
  for (const [status, re] of STATUS_RULES) if (re.test(text)) return status;
  return null;
}

// Subject first (a carrier's subject line is the strongest signal), then the
// lead of the body. Returns a status key or null (an unrelated mention).
function classifyMessage(subject, text) {
  return matchStatus(subject) || matchStatus(String(text || "").slice(0, 700));
}

// ---- Updates ----------------------------------------------------------------
const normSubject = (s) => String(s || "").toLowerCase().replace(/^\s*(?:(?:re|fw|fwd)\s*:\s*)+/i, "").replace(/[^a-z0-9]+/g, " ").trim();
const sha = (s) => crypto.createHash("sha1").update(String(s)).digest("hex").slice(0, 20);

function entryDedupeKeys(e) {
  const keys = [];
  if (e.id) keys.push("id:" + e.id);
  keys.push("content:" + [e.status, normSubject(e.subject), String(e.at || "").slice(0, 10)].join("|"));
  return keys;
}

function buildNote(msg, text) {
  const subject = String(msg.subject || "").replace(/\s+/g, " ").trim();
  const preview = String(msg.bodyPreview || text || "").replace(/\s+/g, " ").trim();
  const note = preview && !subject.toLowerCase().includes(preview.slice(0, 40).toLowerCase()) ? `${subject} — ${preview}` : subject || preview;
  return note.length > NOTE_MAX ? note.slice(0, NOTE_MAX - 1).trimEnd() + "…" : note;
}

// One Graph message -> one history entry (or null if it is not a status update).
function messageToUpdate(msg, text, status) {
  const from = msg.from && msg.from.emailAddress;
  return {
    id: sha(msg.internetMessageId || msg.id),
    at: new Date(Date.parse(msg.receivedDateTime) || 0).toISOString(),
    status,
    note: buildNote(msg, text),
    subject: String(msg.subject || "").slice(0, 200),
    from: String((from && (from.name || from.address)) || "").slice(0, 120),
    webLink: typeof msg.webLink === "string" ? msg.webLink.slice(0, 1000) : null,
    source: "email",
  };
}

// Newest first; ties broken by id so the order is stable.
const byNewest = (a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : a.id < b.id ? 1 : -1);

// Pure merge: `existing` history + `candidates` -> { updates, added }.
// A candidate is dropped when its email id OR its (status, subject, day) is
// already recorded - and also when it duplicates another candidate in the same
// batch - so repeated Refresh clicks never repeat an entry.
function mergeUpdates(existing, candidates) {
  const have = new Set();
  (existing || []).forEach((e) => entryDedupeKeys(e).forEach((k) => have.add(k)));
  const added = [];
  for (const c of candidates) {
    const keys = entryDedupeKeys(c);
    if (keys.some((k) => have.has(k))) continue;
    keys.forEach((k) => have.add(k));
    added.push(c);
  }
  const updates = [...added, ...(existing || [])].sort(byNewest).slice(0, TRACKING_UPDATES_MAX);
  return { updates, added: added.sort(byNewest) };
}

// Turn raw Graph messages into candidate entries for one record.
function candidatesFromMessages(messages, terms, mailboxUser) {
  const me = String(mailboxUser || "").toLowerCase();
  const out = [];
  const seen = new Set();
  for (const msg of messages) {
    if (!msg || seen.has(msg.id)) continue;
    seen.add(msg.id);
    if (msg.isDraft) continue;
    const sender = String((msg.from && msg.from.emailAddress && msg.from.emailAddress.address) || "").toLowerCase();
    if (me && sender === me) continue; // the mailbox owner's own mail is a question/forward, not a carrier update
    const text = messageText(msg);
    if (!terms.some((t) => mentionsTerm(msg, text, t))) continue;
    const status = classifyMessage(msg.subject, text);
    if (!status) continue;
    out.push(messageToUpdate(msg, text, status));
  }
  return out;
}

const SELECT = "id,internetMessageId,subject,from,receivedDateTime,bodyPreview,body,webLink,isDraft";

// Read-only Graph search, one query per term, deduped by message id.
async function searchTrackingMessages(client, terms) {
  const byId = new Map();
  for (const t of terms) {
    const page = await client.api("/me/messages").header("ConsistencyLevel", "eventual").search(`"${t.search}"`).select(SELECT).top(SEARCH_TOP).get();
    for (const m of (page && page.value) || []) if (m && m.id && !byId.has(m.id)) byId.set(m.id, m);
  }
  return [...byId.values()];
}

// What the callable does after the search, as one pure step so it is testable:
// merge, and decide the record's new status. Only a NEWLY recorded entry that is
// also the newest entry can move the record, via RECORD_STATUS_FOR_UPDATE.
// "complete" is the user's call: Refresh never sets it and never overrides it.
// Confirmed / Processing are history only (the record stays Pending).
const RECORD_STATUS_FOR_UPDATE = {
  shipped: "in_transit",
  in_transit: "in_transit",
  out_for_delivery: "in_transit",
  delivered: "delivered",
  delivery_attempted: "issue",
  delayed: "issue", // includes rescheduled
  exception: "issue",
  lost: "issue",
  returned: "issue",
  cancelled: "issue",
};

function applyRefresh(existing, candidates, currentStatus) {
  const { updates, added } = mergeUpdates(existing, candidates);
  const newest = updates[0];
  const newestIsNew = !!newest && added.some((a) => a.id === newest.id);
  const target = newestIsNew ? RECORD_STATUS_FOR_UPDATE[newest.status] || null : null;
  // Legacy "received" records count as Delivered.
  const current = currentStatus === "received" ? "delivered" : currentStatus;
  const nextStatus = target && current !== "complete" && target !== current ? target : null;
  return { updates, added, nextStatus };
}

// The Firestore half of a Refresh, shared by the callable and its emulator
// test. Re-reads the record inside the transaction (so two simultaneous
// Refreshes can't both add the same entry), merges, writes only if something
// changed. `makeError` builds the not-found error (keeps this file free of
// firebase-functions imports); `FieldValue` is passed in for the same reason.
async function commitTrackingRefresh(db, ref, candidates, who, FieldValue, makeError) {
  return db.runTransaction(async (tx) => {
    const cur = await tx.get(ref);
    if (!cur.exists) throw makeError("That tracking record no longer exists.");
    const d = cur.data();
    const existing = Array.isArray(d.updates) ? d.updates : [];
    const r = applyRefresh(existing, candidates, d.status);
    if (r.added.length || r.nextStatus) {
      const patch = { updates: r.updates, lastRefreshedAt: FieldValue.serverTimestamp(), lastRefreshedBy: who };
      if (r.nextStatus) patch.status = r.nextStatus;
      tx.update(ref, patch);
    }
    return { ok: true, matched: candidates.length, added: r.added.length, newStatus: r.nextStatus, newestUpdateStatus: r.updates.length ? r.updates[0].status : null, status: r.nextStatus || d.status || null };
  });
}

module.exports = {
  commitTrackingRefresh,
  TRACKING_UPDATE_STATUSES,
  buildSearchTerms,
  classifyMessage,
  candidatesFromMessages,
  mergeUpdates,
  applyRefresh,
  searchTrackingMessages,
  htmlToText,
};
