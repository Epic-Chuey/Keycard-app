// ---------- the oath: Super Bang 2 ----------
// counted from the moment it is sworn; it unlocks itself the moment the last part is done
const OATH = [['e', '', 10], ['k', 'golem', 3], ['s', '', 5]];
function oathState() {
  const q = npcState().osric.oath;
  return { accepted: !!q, rows: OATH.map(([t, key, need], i) => ({ need, label: questLabel(t, key), have: q ? Math.max(0, Math.min(need, questRaw(t, key, q) - (q.base[i] || 0))) : 0 })) };
}
function acceptOath() {
  const o = npcState().osric;
  if (o.oath || S.flags.super2 || !superOpen()) return;
  o.oath = { base: OATH.map(([t, key]) => t === 's' ? 0 : questRaw(t, key)), stars: 0 };
  save();
}
function oathCheck() {
  if (S.cls !== 'Footman' || S.flags.super2 || !npcState().osric.oath || !oathState().rows.every(r => r.have >= r.need)) return;
  S.flags.super2 = true; npcState().osric.oath = null;
  toast('Oath fulfilled: Super Bang 2 unlocked');
  save();
}

// Townspeople rewards. They live inside each hero's save as `game_npc_state_v1`,
// so they follow that hero through cloud saves and backup codes.
// Loaded before the main game script; everything here reads `S` only when called.
const NPC_KEY = 'game_npc_state_v1';
const npcFresh = () => ({
  brannoc: { trainingCompleted: false },
  mira: { temperLevel: 0, weaponsTemperedCount: 0 },
  pell: { goldSpent: 0, items: { draught: 0, salve: 0, coal: 0, leather: 0, whet: 0 } },
  quill: { ledgerStats: { transactions: 0, drills: 0, paid: [] }, entries: [] },
  elowen: { cryptAgitation: 0 },
  stranger: { curiosOwned: [], active: null, bought: 0 },
  vexley: { maneuverUnlocked: false },
  osric: { lessonUnlocked: false, supers: 0, quest: null, oath: null },
  hunts11: 0,
  boosts: {} // id: 1 waiting for the next hunt, 2 in use on this one
});
function npcClean(o) {
  const s = npcFresh();
  if (!o || typeof o !== 'object') return s;
  const n = (x, b = 1e9) => Math.max(0, Math.min(b, Math.floor(Number(x)) || 0));
  s.brannoc.trainingCompleted = !!o.brannoc?.trainingCompleted;
  s.mira.temperLevel = [5, 8].includes(o.mira?.temperLevel) ? o.mira.temperLevel : 0;
  s.mira.weaponsTemperedCount = n(o.mira?.weaponsTemperedCount);
  s.pell.goldSpent = n(o.pell?.goldSpent, 1e12);
  for (const k in s.pell.items) s.pell.items[k] = n(o.pell?.items?.[k], 999);
  const q = o.quill || {};
  s.quill.ledgerStats.transactions = n(q.ledgerStats?.transactions);
  s.quill.ledgerStats.drills = n(q.ledgerStats?.drills);
  s.quill.ledgerStats.paid = (Array.isArray(q.ledgerStats?.paid) ? q.ledgerStats.paid : []).filter(x => typeof x === 'string').slice(0, 30);
  s.quill.entries = (Array.isArray(q.entries) ? q.entries : []).filter(x => typeof x === 'string').map(x => x.slice(0, 90)).slice(0, 12);
  s.elowen.cryptAgitation = n(o.elowen?.cryptAgitation, 100);
  s.stranger.curiosOwned = (Array.isArray(o.stranger?.curiosOwned) ? o.stranger.curiosOwned : []).filter(x => typeof x === 'string').slice(0, 20);
  s.stranger.active = s.stranger.curiosOwned.includes(o.stranger?.active) ? o.stranger.active : null;
  s.stranger.bought = n(o.stranger?.bought);
  s.vexley.maneuverUnlocked = !!o.vexley?.maneuverUnlocked;
  s.osric.lessonUnlocked = !!o.osric?.lessonUnlocked;
  s.osric.supers = n(o.osric?.supers, 10);
  const oq = o.osric?.quest;
  if (s.osric.supers < 10 && Array.isArray(oq?.base)) s.osric.quest = { base: oq.base.slice(0, 4).map(x => n(x)), stars: n(oq.stars) };
  const oa = o.osric?.oath;
  if (Array.isArray(oa?.base)) s.osric.oath = { base: oa.base.slice(0, 4).map(x => n(x)), stars: n(oa.stars) };
  s.hunts11 = n(o.hunts11);
  for (const k of ['draught', 'salve', 'whet', 'ward']) if ([1, 2].includes(o.boosts?.[k])) s.boosts[k] = o.boosts[k];
  return s;
}
const npcState = () => S[NPC_KEY] || (S[NPC_KEY] = npcFresh());
function resetNPCState() { S[NPC_KEY] = npcFresh(); save(); }

// ---------- what the rewards do ----------
const inCrypt = () => !!(typeof F !== 'undefined' && F && F.area && F.area.id === 'chapel');
// takes the game's worked-out stats and adds what the townspeople gave
function npcAdjust(s) {
  if (!S || !S[NPC_KEY]) return s;
  const n = S[NPC_KEY], b = n.boosts, cur = n.stranger.active;
  if (n.brannoc.trainingCompleted) s.spd += 2;
  s.crit += n.mira.temperLevel;
  if (b.draught) s.spd += 3;
  if (b.whet) { s.lo += 1; s.hi += 1; }
  let dmg = 1;
  if (b.salve) dmg += .15;
  if (cur === 'ash') { dmg += .25; s.max = Math.round(s.max * .9); }
  if (cur === 'key') { s.spd += 4; s.max = Math.round(s.max * .85); }
  if (cur === 'vial') s.def = Math.max(0, s.def - 2);
  if (cur === 'coin') { s.crit += 10; s.def = Math.max(0, s.def - 3); }
  if (cur === 'thorn') { s.def += 4; s.spd = Math.max(1, s.spd - 3); }
  if (b.ward && inCrypt()) s.def += 2;
  if (dmg > 1) { s.lo = Math.round(s.lo * dmg); s.hi = Math.max(s.lo + 1, Math.round(s.hi * dmg)); }
  return s;
}
const npcLeech = () => {
  const n = S && S[NPC_KEY];
  return n ? (n.stranger.active === 'vial' ? 8 : 0) + (n.boosts.ward && inCrypt() ? 8 : 0) : 0;
};
// boosts bought or blessed in town last for one hunt
function npcRunStart() {
  const b = npcState().boosts;
  for (const k in b) if (b[k] === 2) delete b[k]; else b[k] = 2;
}
function npcRunEnd() {
  const b = npcState().boosts;
  for (const k in b) if (b[k] === 2) delete b[k];
}
function npcHuntDone(area, star) {
  const q = npcState().osric.quest;
  if (q && star >= 2) q.stars++;
  const oa = npcState().osric.oath;
  if (oa && star >= 2) { oa.stars++; oathCheck(); }
  if (area !== 'fields') return;
  const h = ++npcState().hunts11;
  if (h === 5) setTimeout(() => toast('Quill has found something in the old ledger. Visit the training yard.'), 1500);
}
// forge discounts from Pell's materials
const npcForgeCost = c => npcState().pell.items.coal ? Math.round(c * .8) : c;
const npcForgeOre = (kind, o) => kind === 'armour' && npcState().pell.items.leather ? Math.max(0, o - 2) : o;
function npcForged(kind) {
  const it = npcState().pell.items;
  if (it.coal) it.coal--;
  if (kind === 'armour' && it.leather) it.leather--;
}

// ---------- Old Osric's Super quests ----------
// Only a Footman has to learn them; Warriors and Knights keep all ten.
const learned = () => S.cls === 'Footman' ? npcState().osric.supers : 10;
// need: [k]ills of a monster, [n]amed foe felled, [e]lites, [m]aterials handed over, [s]tarred hunts cleared
const SUPER_QUESTS = [
  { fee: 0, need: [['k', 'slime', 10]], hint: 'Begin on the path you just walked. Boarlings charge in a straight line, so there is no excuse for missing one. Ten. Then we talk.' },
  { fee: 200, need: [['k', 'rat', 40]], hint: 'Wolves on the torch road go first and ask after. Learn to answer a bite with a second cut. Forty of them.' },
  { fee: 450, need: [['n', 'fields', 4], ['m', 'tail', 20]], hint: 'The first real stroke. Bristleback teaches it, if you let the old brute charge you four times. Bring me hide for a grip: boarlings and wolves wear it.' },
  { fee: 750, need: [['k', 'crow', 60], ['m', 'feather', 25]], hint: 'Down in the Sunken Crypt the wolves have gone dark and hard to hit. Good. Stop swinging where they were. Their fangs will do me for a whetting charm.' },
  { fee: 1200, need: [['k', 'bones', 80], ['n', 'chapel', 5]], hint: 'Something is keeping that crypt door open. Cut its Treants down until you can do it without thinking, and put the Warden on its back five times.' },
  { fee: 1800, need: [['k', 'goblin', 130], ['m', 'scrap', 50]], hint: 'Heavier blows now. Boars dig graves in the thorns; they will not move for a light one. And bring iron. My cane is not what you will practise with.' },
  { fee: 2700, need: [['k', 'golem', 7]], hint: "Old Tusk, in Boar's Hollow. A hill with a temper. You do not stop him, you let him arrive somewhere you are not. Seven times." },
  { fee: 4500, need: [['k', 'bandit', 160], ['e', '', 24]], hint: 'Centaurs on the plank bridge ride like soldiers. Someone drilled them. A rider in a blue cloak, is it? ...I know the name. Beat the riders, and two dozen of the elite.' },
  { fee: 7500, need: [['k', 'shaman', 135], ['k', 'hound', 135], ['m', 'herb', 70]], hint: 'The Hollow and the Elder Grove. Old trees that mend themselves and wolves that burn. He went that way. Follow him properly, and bring me the sap.' },
  { fee: 12000, need: [['k', 'grubb', 10], ['s', '', 10]], hint: 'The last stroke. I never taught it to Vexley. Put the Rootwarden down ten times, and finish ten hunts at two stars or better, before you take the Desert road.' }
];
const questRaw = (t, key, q) => t === 'k' ? played(S.kills, S.idled.k, key) + (key === 'grubb' ? played(S.kills, S.idled.k, 'moss') : key === 'golem' ? played(S.kills, S.idled.k, 'fang') : 0) : t === 'n' ? played(S.named, S.idled.n, key) : t === 'e' ? Object.keys(S.elites).reduce((a, k) => a + played(S.elites, S.idled.e, k), 0) : t === 's' ? q.stars : S.mats[key] || 0;
const questLabel = (t, key) => t === 'k' ? MON[key].short || MON[key].n : t === 'n' ? MINI[key][1] : t === 'e' ? 'Elites' : t === 's' ? 'Hunts cleared at ★2 or higher' : MATS[key][0] + ' (handed over)';
// the lesson he is offering or waiting on, with how far along each part is
function superQuest() {
  const o = npcState().osric, Q = SUPER_QUESTS[o.supers];
  if (!Q) return null;
  const q = o.quest, rows = Q.need.map(([t, key, need], i) => ({ t, key, need, label: questLabel(t, key), have: q ? Math.max(0, Math.min(need, questRaw(t, key, q) - (q.base[i] || 0))) : 0 }));
  return { n: o.supers + 1, fee: Q.fee, hint: Q.hint, accepted: !!q, rows, ready: !!q && rows.every(r => r.have >= r.need) && S.gold >= Q.fee };
}
// materials a lesson still to come asks for: idle hunts leave these alone
const questMats = () => new Set(S.cls === 'Footman' ? SUPER_QUESTS.slice(npcState().osric.supers).flatMap(q => q.need.filter(n => n[0] === 'm').map(n => n[1])) : []);
// kills count from the moment he is told yes; materials and stars do not need a starting figure
function acceptQuest() {
  const o = npcState().osric, Q = SUPER_QUESTS[o.supers];
  if (!Q || o.quest) return;
  o.quest = { base: Q.need.map(([t, key]) => t === 'm' || t === 's' ? 0 : questRaw(t, key)), stars: 0 };
  save();
}
function handInQuest() {
  const q = superQuest();
  if (!q || !q.ready) return false;
  S.gold -= q.fee;
  for (const r of q.rows) if (r.t === 'm') S.mats[r.key] -= r.need;
  const o = npcState().osric; o.supers++; o.quest = null;
  if (o.supers === 1 && !S.flags.superBuy) toast('Super Bang unlocked');
  save();
  return true;
}
