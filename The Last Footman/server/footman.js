// The Last Footman accounts: Name + PIN sign-in and cloud saves. Runs in the
// game's own Firebase project; see README.md in the folder above.
const crypto = require("crypto");

const PLAYERS = "footmanPlayers";
const SESSIONS = "footmanSessions";
const LIMITS = "footmanLimits";

const NAME_RE = /^[a-z0-9]{3,20}$/i;
const PIN_RE = /^\d{6,12}$/;
const TOKEN_RE = /^[a-f0-9]{64}$/;
const SESSION_MS = 180 * 24 * 60 * 60 * 1000;
const SESSION_RENEW_MS = 24 * 60 * 60 * 1000;
const MAX_FAILS = 5;
const LOCK_MS = 15 * 60 * 1000;
const MAX_NEW_PER_IP_PER_DAY = 5;
const MAX_NEW_PER_DAY = 200;
const MAX_SAVE_BYTES = 200 * 1024;

const sha256 = (s) => crypto.createHash("sha256").update(s).digest("hex");
const hashPin = (pin, salt) => crypto.scryptSync(pin, salt, 32).toString("hex");
const samePin = (pin, salt, hash) =>
  crypto.timingSafeEqual(Buffer.from(hashPin(pin, salt), "hex"), Buffer.from(hash, "hex"));

const fail = (status, error, message, extra) => ({ status, body: { error, message, ...extra } });
const ok = (body) => ({ status: 200, body });

function newCredentials(pin) {
  const salt = crypto.randomBytes(16).toString("hex");
  return { salt, hash: hashPin(pin, salt) };
}

function validSave(save) {
  if (typeof save !== "string" || Buffer.byteLength(save) > MAX_SAVE_BYTES) return false;
  try {
    const o = JSON.parse(save);
    return !!o && Array.isArray(o.heroes) && o.heroes.length <= 12;
  } catch (e) {
    return false;
  }
}

function createFootmanApi(db, now = Date.now) {
  async function openSession(tx, key, pinVersion) {
    const token = crypto.randomBytes(32).toString("hex");
    tx.set(db.collection(SESSIONS).doc(sha256(token)), { player: key, pinVersion, expiresAt: now() + SESSION_MS });
    return token;
  }

  // Runs fn inside a transaction with the signed-in player, or answers 401.
  async function withPlayer(token, fn) {
    const signedOut = fail(401, "signed-out", "Please sign in again.");
    if (typeof token !== "string" || !TOKEN_RE.test(token)) return signedOut;
    const sessionRef = db.collection(SESSIONS).doc(sha256(token));
    return db.runTransaction(async (tx) => {
      const session = (await tx.get(sessionRef)).data();
      if (!session || session.expiresAt < now()) return signedOut;
      const ref = db.collection(PLAYERS).doc(session.player);
      const player = (await tx.get(ref)).data();
      if (!player || player.blocked || player.pinVersion !== session.pinVersion) return signedOut;
      const result = await fn(tx, ref, player, sessionRef);
      if (result.keepSession !== false && session.expiresAt - now() < SESSION_MS - SESSION_RENEW_MS) {
        tx.set(sessionRef, { ...session, expiresAt: now() + SESSION_MS });
      }
      return result;
    });
  }

  // Wrong PINs are counted on the player, and the count has to be committed
  // even though the request fails, so this returns a result instead of throwing.
  function checkPin(tx, ref, player, pin) {
    if (player.lockedUntil > now()) {
      return fail(429, "locked", "Too many wrong PINs. Try again in 15 minutes.");
    }
    // tempPin is typed by the owner into the Firebase console to reset a
    // forgotten PIN; using it once makes it the new PIN.
    if (player.tempPin !== undefined && String(player.tempPin) === pin) return null;
    if (samePin(pin, player.salt, player.hash)) return null;
    const fails = (player.fails || 0) + 1;
    tx.update(ref, fails >= MAX_FAILS ? { fails: 0, lockedUntil: now() + LOCK_MS } : { fails });
    return fail(401, "bad-pin", "That name and PIN do not match.");
  }

  // Admin actions. "admin" is a field on the player's record that only the owner
  // can set, in the Firebase console; nothing here can turn it on.
  const notAdmin = fail(403, "not-admin", "This account is not an admin.");

  function summary(p) {
    let heroes = [];
    try {
      heroes = JSON.parse(p.save).heroes.map((h) => ({ name: String(h.name), level: Number(h.L) || 0, gold: Number(h.gold) || 0 }));
    } catch (e) { /* no save yet, or unreadable */ }
    return {
      name: p.name, createdAt: p.createdAt || 0, savedAt: p.savedAt || 0,
      locked: p.lockedUntil > now(), blocked: !!p.blocked, admin: p.admin === true, heroes,
    };
  }

  // Changes one other player's record on behalf of a signed-in admin.
  function manage({ token, player: target }, change) {
    return withPlayer(token, async (tx, ref, admin) => {
      if (admin.admin !== true) return notAdmin;
      const missing = fail(404, "no-player", "No such account.");
      if (typeof target !== "string" || !NAME_RE.test(target)) return missing;
      const key = target.toLowerCase();
      if (key === ref.id) return fail(400, "own-account", "You cannot do that to your own account.");
      const otherRef = db.collection(PLAYERS).doc(key);
      const other = (await tx.get(otherRef)).data();
      if (!other) return missing;
      return change(tx, otherRef, other);
    });
  }

  const actions = {
    async adminList({ token }) {
      const check = await withPlayer(token, (tx, ref, player) => (player.admin === true ? ok({}) : notAdmin));
      if (check.status !== 200) return check;
      const all = await db.collection(PLAYERS).get();
      return ok({ players: all.docs.map((d) => summary(d.data())).sort((a, b) => a.name.localeCompare(b.name)) });
    },

    // Gives the player a new random PIN, shown to the admin once, and signs them out everywhere.
    adminResetPin(body) {
      return manage(body, (tx, ref, p) => {
        const pin = String(crypto.randomInt(0, 1000000)).padStart(6, "0");
        const next = { ...p, ...newCredentials(pin), pinVersion: p.pinVersion + 1, fails: 0, lockedUntil: 0 };
        delete next.tempPin;
        tx.set(ref, next);
        return ok({ pin });
      });
    },

    adminUnlock(body) {
      return manage(body, (tx, ref) => {
        tx.update(ref, { fails: 0, lockedUntil: 0 });
        return ok({ done: true });
      });
    },

    // Blocking also signs the player out everywhere, and unblocking does not sign them back in.
    adminBlock(body) {
      return manage(body, (tx, ref, p) => {
        tx.update(ref, { blocked: !!body.blocked, pinVersion: p.pinVersion + 1 });
        return ok({ done: true });
      });
    },

    adminDelete(body) {
      return manage(body, (tx, ref) => {
        tx.delete(ref);
        return ok({ done: true });
      });
    },

    async register({ name, pin }, ip) {
      if (typeof name !== "string" || !NAME_RE.test(name)) return fail(400, "bad-name", "Use 3 to 20 letters or numbers for the name.");
      if (typeof pin !== "string" || !PIN_RE.test(pin)) return fail(400, "weak-pin", "Use a PIN of 6 to 12 digits.");
      const key = name.toLowerCase();
      const day = new Date(now()).toISOString().slice(0, 10);
      const ref = db.collection(PLAYERS).doc(key);
      const allRef = db.collection(LIMITS).doc(day);
      const ipRef = db.collection(LIMITS).doc(`${day}_${sha256(ip).slice(0, 24)}`);
      const credentials = newCredentials(pin);
      return db.runTransaction(async (tx) => {
        const [existing, all, mine] = [await tx.get(ref), await tx.get(allRef), await tx.get(ipRef)];
        if (existing.exists) return fail(409, "name-taken", "That name is taken.");
        const total = all.exists ? all.data().count : 0;
        const fromIp = mine.exists ? mine.data().count : 0;
        if (total >= MAX_NEW_PER_DAY || fromIp >= MAX_NEW_PER_IP_PER_DAY) {
          return fail(429, "too-many", "Too many new accounts today. Try again tomorrow.");
        }
        // pinVersion starts at the time, so a deleted account's old sessions never match a new one.
        const pinVersion = now();
        tx.set(ref, { name, ...credentials, pinVersion, fails: 0, lockedUntil: 0, rev: 0, save: null, createdAt: now() });
        tx.set(allRef, { count: total + 1 });
        tx.set(ipRef, { count: fromIp + 1 });
        const token = await openSession(tx, key, pinVersion);
        return ok({ token, name, rev: 0, save: null });
      });
    },

    async login({ name, pin }) {
      const bad = fail(401, "bad-pin", "That name and PIN do not match.");
      if (typeof name !== "string" || !NAME_RE.test(name) || typeof pin !== "string" || !PIN_RE.test(pin)) return bad;
      const key = name.toLowerCase();
      const ref = db.collection(PLAYERS).doc(key);
      return db.runTransaction(async (tx) => {
        const player = (await tx.get(ref)).data();
        if (!player) return bad;
        const wrong = checkPin(tx, ref, player, pin);
        if (wrong) return wrong;
        if (player.blocked) return fail(403, "blocked", "This account has been blocked.");
        const reset = player.tempPin !== undefined && String(player.tempPin) === pin;
        const pinVersion = player.pinVersion + (reset ? 1 : 0);
        const token = await openSession(tx, key, pinVersion);
        const next = { ...player, fails: 0, lockedUntil: 0, pinVersion, ...(reset ? newCredentials(pin) : {}) };
        if (reset) delete next.tempPin;
        tx.set(ref, next);
        return ok({ token, name: player.name, admin: player.admin === true, rev: player.rev, save: player.save });
      });
    },

    load({ token, rev }) {
      return withPlayer(token, (tx, ref, player) =>
        ok({ name: player.name, admin: player.admin === true, rev: player.rev,
          ...(player.rev === rev ? { unchanged: true } : { save: player.save }) }));
    },

    async save({ token, baseRev, save }) {
      if (!validSave(save)) return fail(400, "bad-save", "That save could not be stored.");
      return withPlayer(token, (tx, ref, player) => {
        if (player.rev !== baseRev) return fail(409, "conflict", "A newer save exists.", { rev: player.rev, save: player.save });
        const rev = player.rev + 1;
        tx.update(ref, { save, rev, savedAt: now() });
        return ok({ rev });
      });
    },

    // Changing the PIN signs every other device out (pinVersion moves on).
    async changePin({ token, pin, newPin }) {
      if (typeof pin !== "string" || !PIN_RE.test(pin)) return fail(403, "bad-pin", "Your current PIN is not right.");
      if (typeof newPin !== "string" || !PIN_RE.test(newPin)) return fail(400, "weak-pin", "Use a PIN of 6 to 12 digits.");
      return withPlayer(token, async (tx, ref, player, sessionRef) => {
        const wrong = checkPin(tx, ref, player, pin);
        // 403, not 401: the session is still good, only the typed PIN is wrong.
        if (wrong) return wrong.status === 401 ? fail(403, "bad-pin", "Your current PIN is not right.") : wrong;
        const pinVersion = player.pinVersion + 1;
        const next = { ...player, ...newCredentials(newPin), pinVersion, fails: 0, lockedUntil: 0 };
        delete next.tempPin;
        tx.set(ref, next);
        tx.set(sessionRef, { player: ref.id, pinVersion, expiresAt: now() + SESSION_MS });
        return { ...ok({ changed: true }), keepSession: false };
      });
    },

    async logout({ token }) {
      if (typeof token === "string" && TOKEN_RE.test(token)) await db.collection(SESSIONS).doc(sha256(token)).delete();
      return ok({ signedOut: true });
    },
  };

  return async function handle(body, ip) {
    const action = body && typeof body.action === "string" && Object.hasOwn(actions, body.action) ? actions[body.action] : null;
    if (!action) return fail(400, "bad-request", "Unknown request.");
    return action(body, ip || "unknown");
  };
}

module.exports = ({ onRequest, db }) => {
  const handle = createFootmanApi(db);
  return {
    footman: onRequest({ timeoutSeconds: 20, maxInstances: 5 }, async (req, res) => {
      res.set("Cache-Control", "no-store");
      if (req.method !== "POST" || !req.is("application/json")) {
        res.status(405).json({ error: "bad-request", message: "Unknown request." });
        return;
      }
      try {
        const ip = String(req.headers["x-forwarded-for"] || req.ip || "").split(",")[0].trim();
        const { status, body } = await handle(req.body, ip);
        res.status(status).json(body);
      } catch (e) {
        console.error("footman failed:", e);
        res.status(500).json({ error: "server", message: "Something went wrong. Try again." });
      }
    }),
  };
};
module.exports.createFootmanApi = createFootmanApi;
