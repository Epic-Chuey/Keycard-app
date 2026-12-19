// Standup > HikCentral Access Level Project list (ported from the Cubework IT Next.js Standup, 2026-12-18).
//
// A cumulative list of the sites named in the Report step's pasted "Additional updates", in three groups:
// Cubework, Unis, Decommissioned. One doc per site at standupAccessLevels/{id}. A site already recorded in the
// same section (compared case-insensitively, whitespace collapsed) is never added again, so pasting the same
// update on a later day does not duplicate it.
//
// Clients read the collection directly (firestore.rules: hasAnyRole() && tabAllowed("standup")); every write goes
// through the two callables below (Admin SDK), at the same "edit" role the other Standup writers use.
//
// Also here: organizeStandupNotes (Stage 2, 2026-12-18) - the AI tidy-up of the Report step's plain Additional updates into topic
// headings, bullets and a one-sentence summary (ported from the .NET StandupRules.OrganizeSystemPrompt/ParseOrganized).
//
// Registered from functions/index.js: require("./standupAccessLevels")({...}).

const COLLECTION = "standupAccessLevels";
const SECTIONS = ["cubework", "unis", "decommissioned"];
const MAX_SECTIONS = 3;
const MAX_ROWS_PER_SECTION = 200;
const MAX_SYSTEMS = 12;

function str(v, max) {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

// The comparison key for "is this site already on the list": lowercase, every run of whitespace collapsed to one space.
function siteKey(site) {
  return String(site || "").toLowerCase().replace(/\s+/g, " ").trim();
}

// Validates and trims the callable payload into [{ section, rows: [{ site, systems }] }]; anything malformed is dropped
// rather than thrown on, except a payload with no usable site at all (the caller gets "invalid-argument").
function sanitizeSections(raw) {
  const out = [];
  for (const s of Array.isArray(raw) ? raw.slice(0, MAX_SECTIONS) : []) {
    const section = str(s && s.section, 20);
    if (!SECTIONS.includes(section)) continue;
    const rows = [];
    for (const r of Array.isArray(s.rows) ? s.rows.slice(0, MAX_ROWS_PER_SECTION) : []) {
      const site = str(r && r.site, 300);
      if (!site) continue;
      const systems = (Array.isArray(r.systems) ? r.systems : []).map((x) => str(x, 60)).filter(Boolean).slice(0, MAX_SYSTEMS);
      rows.push({ site, systems });
    }
    if (rows.length) out.push({ section, rows });
  }
  return out;
}

// ---- AI organize (same prompt and fail-closed parsing as the Cubework IT backend) ----
const ORGANIZE_MODEL = "gemini-2.5-flash-lite"; // same model the other Standup AI callables use
const ORGANIZE_LOCATION = "us-central1";
const ORGANIZE_SYSTEM_PROMPT =
  "You tidy a person's own daily IT work notes into a clear standup report. The notes are lines in the order typed; a line ending in a colon is a lead-in and lines starting with '- ' are its items. " +
  "Group related lines under short Title Case topic headings, in the order the topics first appear. Under each heading write bullets: one plain past-tense line each (the person is the doer; do not start with 'I'). " +
  "A bare label (for example 'Roadmap') may become one short descriptive line saying what it is for (for example 'Roadmap: Monitor upcoming projects and planned activities.'). " +
  "Keep every name, number and any text in quotes exactly as written. Do not invent outcomes, statuses, results, dates, people or numbers that are not in the notes. " +
  "Finish with one sentence that summarises the day. " +
  'Return only JSON: {"sections":[{"heading":"...","items":["..."]}],"summary":"..."}';
// ---- AI polish of one typed line (ported from StandupRules.PolishSystemPrompt / CleanPolished): wording only, never new facts ----
const POLISH_SYSTEM_PROMPT =
  "You polish one line of a person's own daily work log for a standup report. " +
  "Fix grammar and spelling and write it as a short past-tense line (the person is the doer; do not start with 'I'). " +
  "Keep every name, number, product name and any text in quotes exactly as written, and keep the same meaning. " +
  "Do not add reasons, requests, statuses, results or any detail that is not in the line. " +
  "If the line is already fine, return it unchanged. Return only the one line, no bullet, no extra quotes.";
const MAX_POLISH_LINES = 40;

// The AI's answer as one line: whitespace collapsed, one pair of wrapping quotes removed, cut to 1000 characters; null when empty.
function cleanPolished(answer) {
  let s = String(answer == null ? "" : answer).replace(/\s+/g, " ").trim();
  if (s.length >= 2 && '"\u201c'.includes(s[0]) && '"\u201d'.includes(s[s.length - 1]) && s.indexOf('"', 1) === s.length - 1) s = s.slice(1, -1).trim();
  if (!s) return null;
  return s.length <= 1000 ? s : s.slice(0, 1000).trimEnd();
}

const MAX_ORGANIZE_LINES = 80;
const MAX_ORGANIZE_LINE_CHARS = 1000;

const collapse = (v) => String(v == null ? "" : v).replace(/\s+/g, " ").trim();

// The AI's JSON answer (code fences or text around the JSON tolerated) as { sections, summary }; null when it is not usable.
function parseOrganized(answer) {
  const text = String(answer || "");
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  let parsed;
  try {
    parsed = JSON.parse(text.slice(start, end + 1));
  } catch (_) {
    return null;
  }
  if (!parsed || typeof parsed !== "object") return null;
  const sections = (Array.isArray(parsed.sections) ? parsed.sections : [])
    .map((sec) => ({
      heading: collapse(sec && sec.heading),
      items: (Array.isArray(sec && sec.items) ? sec.items : [])
        .map((i) => collapse(i))
        .filter(Boolean)
        .slice(0, 40)
        .map((i) => (i.length <= 500 ? i : i.slice(0, 500).trimEnd())),
    }))
    .filter((sec) => sec.heading && sec.items.length)
    .slice(0, 20);
  if (!sections.length) return null;
  const summary = collapse(parsed.summary);
  return { sections, summary: summary ? (summary.length <= 800 ? summary : summary.slice(0, 800).trimEnd()) : null };
}

function register({ onCall, HttpsError, db, FieldValue, requireRole }) {
  const col = () => db.collection(COLLECTION);

  // { date: "YYYY-MM-DD", sections: [{ section, rows: [{ site, systems }] }] } -> { ok, added, skipped }
  const addStandupAccessLevels = onCall({ timeoutSeconds: 30 }, async (t) => {
    await requireRole(t, "edit");
    const date = str(t.data && t.data.date, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new HttpsError("invalid-argument", "date (YYYY-MM-DD) is required.");
    const sections = sanitizeSections(t.data && t.data.sections);
    if (!sections.length) throw new HttpsError("invalid-argument", "At least one site in a Cubework, Unis or Decommissioned section is required.");

    // Existing sites per section, so a repeat is skipped. The list is small (one row per site), so one read is fine.
    const snap = await col().get();
    const seen = new Set(snap.docs.map((d) => `${d.get("section")}|${siteKey(d.get("site"))}`));

    const batch = db.batch();
    let added = 0;
    let skipped = 0;
    for (const s of sections) {
      for (const r of s.rows) {
        const key = `${s.section}|${siteKey(r.site)}`;
        if (seen.has(key)) {
          skipped += 1;
          continue;
        }
        seen.add(key); // also covers the same site twice inside one paste
        batch.set(col().doc(), {
          section: s.section,
          site: r.site,
          systems: r.systems,
          first_added_date: date,
          addedBy: t.auth.token.email,
          addedAt: FieldValue.serverTimestamp(),
        });
        added += 1;
      }
    }
    if (added) await batch.commit();
    return { ok: true, added, skipped };
  });

  const deleteStandupAccessLevel = onCall({ timeoutSeconds: 30 }, async (t) => {
    await requireRole(t, "edit");
    const id = t.data && t.data.id;
    if (!id || typeof id !== "string") throw new HttpsError("invalid-argument", "id (string) is required.");
    await col().doc(id).delete();
    return { ok: true };
  });

  // { lines: string[] } -> { sections: [{ heading, items }], summary }. Empty sections = nothing usable (the page keeps
  // the typed notes); an AI failure is not an error for the caller either.
  const organizeStandupNotes = onCall({ timeoutSeconds: 60 }, async (t) => {
    await requireRole(t, "view");
    const lines = (Array.isArray(t.data && t.data.lines) ? t.data.lines : []).map((l) => (typeof l === "string" ? l.trim() : "")).filter(Boolean);
    if (!lines.length) return { sections: [], summary: null };
    if (lines.length > MAX_ORGANIZE_LINES || lines.some((l) => l.length > MAX_ORGANIZE_LINE_CHARS)) {
      throw new HttpsError("invalid-argument", "Too many or too long lines.");
    }
    try {
      const { GoogleGenAI } = require("@google/genai"); // lazy: keeps cold-start and function discovery fast
      const ai = new GoogleGenAI({ vertexai: true, project: process.env.GCLOUD_PROJECT || "keycard-helpdesk", location: ORGANIZE_LOCATION });
      const res = await ai.models.generateContent({
        model: ORGANIZE_MODEL,
        contents: "Notes:\n" + lines.join("\n") + "\n",
        config: { systemInstruction: ORGANIZE_SYSTEM_PROMPT, maxOutputTokens: 4000, temperature: 0.2 },
      });
      return parseOrganized(res.text) || { sections: [], summary: null };
    } catch (err) {
      console.warn("organizeStandupNotes failed:", err && err.message);
      return { sections: [], summary: null };
    }
  });

  // { lines: [{ id, text }] } -> { data: [{ id, text|null }] }. null = nothing usable (the page keeps the typed wording); an AI
  // failure on one line is not an error for the caller.
  const polishStandupLines = onCall({ timeoutSeconds: 120 }, async (t) => {
    await requireRole(t, "view");
    const lines = (Array.isArray(t.data && t.data.lines) ? t.data.lines : [])
      .map((l) => ({ id: str(l && l.id, 60), text: str(l && l.text, MAX_ORGANIZE_LINE_CHARS) }))
      .filter((l) => l.id && l.text);
    if (!lines.length) return { data: [] };
    if (lines.length > MAX_POLISH_LINES) throw new HttpsError("invalid-argument", "At most " + MAX_POLISH_LINES + " lines at a time.");
    let ai = null;
    try {
      const { GoogleGenAI } = require("@google/genai");
      ai = new GoogleGenAI({ vertexai: true, project: process.env.GCLOUD_PROJECT || "keycard-helpdesk", location: ORGANIZE_LOCATION });
    } catch (err) {
      console.warn("polishStandupLines: no AI client:", err && err.message);
    }
    const data = await Promise.all(
      lines.map(async (l) => {
        if (!ai) return { id: l.id, text: null };
        try {
          const res = await ai.models.generateContent({
            model: ORGANIZE_MODEL,
            contents: "Line:\n" + l.text + "\n",
            config: { systemInstruction: POLISH_SYSTEM_PROMPT, maxOutputTokens: 1000, temperature: 0.2 },
          });
          return { id: l.id, text: cleanPolished(res.text) };
        } catch (err) {
          console.warn("polishStandupLines line failed:", err && err.message);
          return { id: l.id, text: null };
        }
      })
    );
    return { data };
  });

  return { addStandupAccessLevels, deleteStandupAccessLevel, organizeStandupNotes, polishStandupLines };
}

module.exports = register;
module.exports.COLLECTION = COLLECTION;
module.exports.SECTIONS = SECTIONS;
module.exports.siteKey = siteKey;
module.exports.sanitizeSections = sanitizeSections;
module.exports.parseOrganized = parseOrganized;
module.exports.cleanPolished = cleanPolished;
