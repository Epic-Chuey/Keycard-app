// Standup "Transfer to Issue" existing-Issue matching + learned-category
// rule sanitizers (added 2026-09-29). Pure, dependency-free helpers shared by
// the transferStandupEntryToIssue / lookupStandupIssueLinks /
// saveStandupCategoryRules callables in functions/index.js - same split as
// functions/wifiHistory.js (sanitizers here, Firestore handlers in
// index.js). See docs/standup-tab.md ("Transfer to Issue from Pull",
// "Learned categories").

const STANDUP_CATEGORY_RULES_COLLECTION = "standupCategoryRules";

// Max lengths / caps - kept small on purpose, a rule is a short pattern, not
// a stored email.
const MAX_RULE_TOKENS = 12;
const MAX_RULE_SENDERS = 5;
const MAX_RULE_CATEGORIES = 10;
const MAX_ISSUE_LINK_IDS = 50;

function str(v, max) {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

// Exact-subject comparison key: lowercased, RE:/FW:/FWD: prefixes and a
// bracketed ticket id ("[ITS-24402]") stripped, everything that isn't a
// letter/digit collapsed to single spaces. "RE: [ITS-1] Gate Reader" and
// "Gate reader" are the same subject; "Gate Reader" and "Gate Readers" are
// not (this is the EXACT-subject tier, not the fuzzy one).
function normalizeIssueTitleKey(s) {
  let t = (typeof s === "string" ? s : "").toLowerCase();
  let prev;
  do {
    prev = t;
    t = t.replace(/^\s*(re|fw|fwd)\s*:\s*/i, "");
  } while (t !== prev);
  t = t.replace(/\[[a-z]+-\d+\]/g, " ");
  return t.replace(/[^a-z0-9]+/g, " ").trim();
}

function lowerList(arr) {
  return Array.isArray(arr) ? arr.filter((x) => typeof x === "string" && x).map((x) => x.toLowerCase()) : [];
}

function sanitizeMatchEntry(raw) {
  const e = raw && typeof raw === "object" ? raw : {};
  return {
    clientKey: str(e.clientKey, 200),
    existingIssueId: str(e.existingIssueId, 200),
    conversationId: str(e.conversationId, 400),
    sourceMessageId: str(e.sourceMessageId, 400),
    ticket: str(e.ticket, 60),
    title: str(e.title, 2000),
    location: str(e.location, 300),
    senderEmail: str(e.senderEmail, 200).toLowerCase(),
  };
}

// Finds the existing Issue (if any) a Standup entry belongs to. `issues` is
// [{ id, ...issueDoc, _createdMs }]. Strongest identifier first (per the
// 2026-09-29 spec):
//   1. exact Conversation ID   (issue.conversationIds)
//   2. exact Issue ID          (entry.existingIssueId - a prior link)
//   3. source message relation (issue.sourceMessageIds)
//   4. exact normalized subject + supporting metadata (same location, or
//      same ticket, or same requester email)
//   5. exact Helpdesk ticket number alone
// Several issues can tie inside one tier (rare) - prefer a not-yet-complete
// one, then the newest. Returns { issue, matchedBy } or null. Never fuzzy:
// the fuzzy, learned behavior lives on the category side only, an Issue is
// only ever merged into on an exact identifier.
function findMatchingIssue(rawEntry, issues) {
  const entry = sanitizeMatchEntry(rawEntry);
  const list = Array.isArray(issues) ? issues : [];
  const pick = (cands) =>
    cands
      .slice()
      .sort((a, b) => {
        const aDone = a.status === "complete" ? 1 : 0;
        const bDone = b.status === "complete" ? 1 : 0;
        if (aDone !== bDone) return aDone - bDone;
        return (b._createdMs || 0) - (a._createdMs || 0);
      })[0];

  if (entry.conversationId) {
    const c = list.filter((i) => i.conversationId === entry.conversationId || (Array.isArray(i.conversationIds) && i.conversationIds.includes(entry.conversationId)));
    if (c.length) return { issue: pick(c), matchedBy: "conversationId" };
  }
  if (entry.existingIssueId) {
    const c = list.filter((i) => i.id === entry.existingIssueId);
    if (c.length) return { issue: c[0], matchedBy: "issueId" };
  }
  if (entry.sourceMessageId) {
    const c = list.filter((i) => Array.isArray(i.sourceMessageIds) && i.sourceMessageIds.includes(entry.sourceMessageId));
    if (c.length) return { issue: pick(c), matchedBy: "sourceMessageId" };
  }
  const titleKey = normalizeIssueTitleKey(entry.title);
  const ticketKey = entry.ticket.toLowerCase();
  const locKey = entry.location.toLowerCase();
  if (titleKey) {
    const c = list.filter((i) => {
      if (normalizeIssueTitleKey(i.title) !== titleKey) return false;
      const sameLoc = locKey && typeof i.location === "string" && i.location.trim().toLowerCase() === locKey;
      const sameTicket = ticketKey && typeof i.ticket === "string" && i.ticket.trim().toLowerCase() === ticketKey;
      const sameSender = entry.senderEmail && lowerList(i.sourceSenderEmails).includes(entry.senderEmail);
      return Boolean(sameLoc || sameTicket || sameSender);
    });
    if (c.length) return { issue: pick(c), matchedBy: "subject" };
  }
  if (ticketKey) {
    const c = list.filter((i) => typeof i.ticket === "string" && i.ticket.trim().toLowerCase() === ticketKey);
    if (c.length) return { issue: pick(c), matchedBy: "ticket" };
  }
  return null;
}

// Order-preserving union of tag keys, existing ones first (an Issue's own
// categories are never reordered or dropped by a Standup update - only
// added to).
function mergeTagKeys(existing, incoming, isValidKey, max = MAX_RULE_CATEGORIES) {
  const out = [];
  for (const k of [...(Array.isArray(existing) ? existing : []), ...(Array.isArray(incoming) ? incoming : [])]) {
    if (typeof k === "string" && isValidKey(k) && !out.includes(k)) out.push(k);
  }
  return out.slice(0, max);
}

// "Other" is the display-only fallback bucket, never a learned/selected
// category in its own right.
function cleanCategoryKeys(arr, isValidKey) {
  return mergeTagKeys([], (Array.isArray(arr) ? arr : []).filter((k) => k !== "other"), isValidKey);
}

function sanitizeStringList(arr, maxItems, maxLen, lower) {
  const out = [];
  for (const v of Array.isArray(arr) ? arr : []) {
    if (typeof v !== "string") continue;
    let s = v.trim().slice(0, maxLen);
    if (lower) s = s.toLowerCase();
    if (s && !out.includes(s)) out.push(s);
    if (out.length >= maxItems) break;
  }
  return out;
}

// One learned category rule as sent by the client (which owns tokenization -
// see standupSubjectTokens in src/app.js). Returns null when the rule isn't
// worth storing: fewer than 2 meaningful tokens is too weak a pattern to
// ever auto-select from (spec item 8/9 - don't learn from a bare keyword).
function sanitizeCategoryRuleInput(raw, isValidKey) {
  const r = raw && typeof raw === "object" ? raw : {};
  const tokens = sanitizeStringList(r.tokens, MAX_RULE_TOKENS, 40, true).sort();
  if (tokens.length < 2) return null;
  const lead = str(r.lead, 120).toLowerCase() || null;
  return {
    ruleId: str(r.ruleId, 80),
    tokens,
    patternKey: tokens.join(" ").slice(0, 200),
    lead,
    categories: cleanCategoryKeys(r.categories, isValidKey),
    sender: str(r.sender, 200).toLowerCase() || null,
    exampleSubject: str(r.exampleSubject, 300),
  };
}

function ruleDocId(crypto, owner, patternKey) {
  return crypto.createHash("sha1").update(`${owner}|${patternKey}`).digest("hex").slice(0, 32);
}

// Dated, human-readable block appended to an existing Issue's `notes` when a
// later Standup entry lands on it. Idempotent by construction - the caller
// skips the append when the source message was already linked, and this
// also refuses to append text that's already present verbatim.
function buildStandupUpdateNote(existingNotes, dateLabel, summary, title) {
  const body = str(summary, 4000) || str(title, 2000);
  if (!body) return null;
  const existing = typeof existingNotes === "string" ? existingNotes : "";
  if (existing.includes(body)) return null;
  const block = `— Standup update ${dateLabel} —\n${body}`;
  return existing.trim() ? `${existing.replace(/\s+$/, "")}\n\n${block}` : block;
}

module.exports = {
  STANDUP_CATEGORY_RULES_COLLECTION,
  MAX_ISSUE_LINK_IDS,
  MAX_RULE_SENDERS,
  normalizeIssueTitleKey,
  sanitizeMatchEntry,
  findMatchingIssue,
  mergeTagKeys,
  cleanCategoryKeys,
  sanitizeCategoryRuleInput,
  ruleDocId,
  buildStandupUpdateNote,
};
