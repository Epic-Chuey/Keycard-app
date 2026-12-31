// Checks the EXP database against the game's own tables and rewrites EXP-TABLE.md.
// Run: node test-exp.js
const fs = require('fs');
const path = require('path');
const { EXPDB, expNeed, expBase } = require('./expdb.js');

const src = fs.readFileSync(path.join(__dirname, 'The Last Footman.html'), 'utf8').replace(/\r\n/g, '\n');

// the source text from `at` to the `;` that ends the statement
function statement(at) {
  let depth = 0, q = '';
  for (let i = at; i < src.length; i++) {
    const c = src[i];
    if (q) { if (c === '\\') i++; else if (c === q) q = ''; continue; }
    if (c === '/' && src[i + 1] === '/') { i = src.indexOf('\n', i); continue; }
    if (c === '"' || c === "'" || c === '`') q = c;
    else if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) depth--;
    else if (c === ';' && !depth) return src.slice(at, i + 1);
  }
  throw new Error('no end for statement at ' + at);
}
const find = head => {
  const i = src.indexOf('\n' + head);
  if (i < 0) throw new Error('not found in the game: ' + head);
  return statement(i + 1);
};
const G = new Function(
  ['const MON=', 'const AREAS=', 'const MINI=', 'const STEPUP=', 'const PAIRS=', 'const STARX='].map(find).join('\n') +
  '\nreturn {MON,AREAS,MINI,STEPUP,PAIRS,STARX}')();
const { MON, AREAS, MINI, STEPUP, STARX } = G;
for (const k in MON) MON[k].id = k;

let failed = 0;
const check = (ok, what) => { if (!ok) { failed++; console.log('FAIL', what); } };

// ---------- one entry per monster ----------
for (const k in MON) check(EXPDB.monsters[k], 'no XP entry for monster ' + k);
for (const k in EXPDB.monsters) check(MON[k], 'XP entry without a monster: ' + k);

// ---------- thresholds only rise ----------
for (const rank of ['footman', 'warrior', 'knight'])
  for (let L = 2; L <= 30; L++) check(expNeed(L, rank) > expNeed(L - 1, rank), rank + ' level ' + L + ' is not dearer than the one before');
for (let L = 1; L <= 11; L++) check(expNeed(L, 'warrior') > expNeed(L, 'footman') || L > EXPDB.footman.length, 'beginner is not cheaper at level ' + L);

// ---------- monsters as the game builds them ----------
const scaled = (m, id, star) => ({ ...m, xs: (STEPUP[id] ? STEPUP[id][0] : 1) * (1 + STARX.xp * (star - 1)), L: m.L + STARX.lv * (star - 1) });
const hunting = AREAS.filter(a => a.foes.length);
const normal = (k, id, star = 1) => scaled(MON[k], id, star);
const mini = (id, star = 1) => scaled({ ...MON[MINI[id][0]], mini: true }, id, star);
const pay = (L, m) => {
  const d = L - m.L;
  return d >= 10 ? 1 : Math.max(1, Math.round(expBase(m) * (d >= 5 ? .5 : 1)));
};
for (const a of AREAS) {
  const bosses = a.boss ? (G.PAIRS[a.boss] || [a.boss]) : [];
  const pool = a.foes.length ? a.foes : a.road;
  const top = Math.max(...pool.map(k => expBase(normal(k, a.id))));
  const elite = Math.max(...pool.map(k => expBase({ ...normal(k, a.id), elite: true })));
  check(elite > top, a.id + ': an elite pays no more than a normal monster');
  if (MINI[a.id]) check(expBase(mini(a.id)) > elite / 3 * 3.5 && expBase(mini(a.id)) > expBase({ ...normal(MINI[a.id][0], a.id), elite: true }), a.id + ': mini-boss is not worth more than an elite');
  for (const b of bosses) {
    check(expBase(normal(b, a.id)) > (MINI[a.id] ? expBase(mini(a.id)) : top), a.id + ': boss ' + b + ' is not worth more than the mini-boss');
  }
}

// ---------- the climb: Footman to Lv 5, promotion, Warrior until total level 16 ----------
function climb() {
  let L = 1, past = 0, xp = 0, monsters = 0;
  const log = [];
  let since = 0;
  while (L + past < 16) {
    if (!past && L >= 5) { past = L - 1; L = 1; xp = 0; }
    const lvl = L + past;
    const a = [...hunting].reverse().find(z => z.lv <= lvl) || hunting[0];
    const star = Math.min(5, 1 + Math.floor((lvl - a.lv) / 2));
    const avg = a.foes.reduce((t, k) => t + pay(L, normal(k, a.id, star)), 0) / a.foes.length;
    const eliteAvg = a.foes.reduce((t, k) => t + pay(L, { ...normal(k, a.id, star), elite: true }), 0) / a.foes.length;
    const hunt = 9 * (avg * .95 + eliteAvg * .05) + pay(L, mini(a.id, star));
    xp += hunt / 10; monsters++; since++;
    while (xp >= expNeed(L, past ? 'warrior' : 'footman')) {
      xp -= expNeed(L, past ? 'warrior' : 'footman');
      log.push({ rank: past ? 'Warrior' : 'Footman', L, need: expNeed(L, past ? 'warrior' : 'footman'), monsters: since, total: monsters, stage: a.n });
      L++; since = 0;
      if (!past && L >= 5) break;
    }
  }
  return { log, monsters };
}
const run = climb();
check(run.monsters >= 2700 && run.monsters <= 3300, 'monsters to total level 16: ' + run.monsters + ' (want 3000 +/- 10%)');

// ---------- the economy: gear is crafted, and each tier takes about the hunting it should ----------
const all = head => { const got = []; let i = -1; while ((i = src.indexOf('\n' + head, i + 1)) >= 0) got.push(statement(i + 1)); if (!got.length) throw new Error('not found in the game: ' + head); return got; };
const E = new Function(
  [...all('const ITEMS='), ...all('Object.assign(ITEMS,{'), find('const MATS='), find('const LOOT='), ...all('Object.assign(MATS,'), find('for(const[k,...d]of'), ...all('const RECIPES='), ...all('RECIPES.push('), find('const matValue='),
    src.match(/\nfunction priceCrafts\(\).*\n.*/)[0], fs.readFileSync(path.join(__dirname, 'pellShopInventory.js'), 'utf8')].join('\n') +
  '\npellItems(); priceCrafts(); return {ITEMS,MATS,LOOT,RECIPES,matValue}')();
const { ITEMS, MATS, LOOT, RECIPES, matValue } = E;
const DERIVED = Object.fromEntries(RECIPES.filter(r => MATS[r[0]]));
const gear = Object.keys(ITEMS).filter(id => ITEMS[id].slot);
const made = new Set(RECIPES.map(r => r[0]));
for (const id of gear) check(made.has(id) || ITEMS[id].mys || ['rusty', 'vest'].includes(id), 'no way to get ' + id);

// a recipe's needs, broken down to what monsters drop
const raw = (needs, times = 1, out = {}) => {
  for (const [k, q] of Object.entries(needs)) {
    if (DERIVED[k]) raw(DERIVED[k], q * times, out);
    else if (ITEMS[k]) raw((RECIPES.find(r => r[0] === k) || [k, {}])[1], q * times, out);
    else out[k] = (out[k] || 0) + q * times;
  }
  return out;
};
const dropped = new Set(Object.values(LOOT).flat().map(d => d[0]));
for (const [out, needs] of RECIPES) for (const k in raw(needs)) check(dropped.has(k), out + ' needs ' + k + ', which nothing drops');
for (const [out, needs] of RECIPES) if (ITEMS[out]) {
  const cost = Object.entries(needs).reduce((t, [k, q]) => t + (MATS[k] ? matValue(k, q) : (ITEMS[k].worth || 0) * q), 0);
  check(!ITEMS[out].worth || ITEMS[out].worth <= cost, out + ' sells for more than it takes to make');
}

// what one hunt of a stage brings home, on average: nine road foes (now and then an elite) and the tenth
const average = list => list.reduce((t, x) => t + x, 0) / list.length;
function haul(a) {
  const got = {}, add = (k, n) => got[k] = (got[k] || 0) + n;
  const foes = a.foes.length ? a.foes : a.road;
  for (const k of foes) for (const [m, p, q] of LOOT[k]) add(m, 9 * p * q / foes.length);
  add('scrap', 9 * .05); add('meat', 9 * .05);
  if (MINI[a.id]) { for (const [m, p, q] of LOOT[MINI[a.id][0]]) add(m, p * q); add('scrap', 2); add('meat', 1); }
  else if (a.boss) { const b = G.PAIRS[a.boss] || [a.boss]; for (const k of b) for (const [m, p, q] of LOOT[k]) add(m, p * q / b.length); }
  return got;
}
const HAULS = AREAS.map(haul);
// hunts to gather a recipe, going to the best open stage for each material
function hunts(needs, open) {
  const stops = {};
  for (const [k, q] of Object.entries(raw(needs))) {
    let best = -1, rate = 0;
    for (let i = 0; i < open; i++) if ((HAULS[i][k] || 0) > rate) { rate = HAULS[i][k]; best = i; }
    if (best < 0) return Infinity;
    stops[best] = Math.max(stops[best] || 0, q / rate);
  }
  return Object.values(stops).reduce((t, x) => t + x, 0);
}
const TIERS = [
  { n: 'Starter', open: 1, lo: .3, hi: 1.5, ids: ['bronze', 'plank', 'cap', 'worn', 'pebble'] },
  { n: 'Militia', open: 3, lo: 1.5, hi: 3.5, ids: ['hatchet', 'salvblade', 'steel', 'apron', 'chain', 'lid', 'oak', 'helm', 'trail', 'mitts', 'bonecharm', 'tooth', 'cring', 'pendant', 'stud', 'hoop', 'sring', 'jerkin', 'buckler', 'road', 'fang'] },
  { n: 'Soldier', open: 4, lo: 3.5, hi: 7, ids: ['s1_weapon', 's1_armour', 's1_shield', 's1_helm', 's1_gloves', 's1_boots', 's1_charm', 's1_ring', 's1_neck', 's1_ear', 'rspear'] },
  { n: 'Knightly and boss', open: 6, lo: 7, hi: 13, ids: ['s2_weapon', 's2_armour', 's2_shield', 's2_helm', 's2_gloves', 's2_boots', 's2_charm', 's2_ring', 's2_neck', 's2_ear', 'rcleaver', 'gristle', 'cleaver'] },
];
const grind = [];
for (const t of TIERS) for (const id of t.ids) {
  const r = RECIPES.find(x => x[0] === id);
  if (!r) { check(false, 'no recipe for ' + id); continue; }
  const n = hunts(r[1], t.open);
  check(n >= t.lo && n <= t.hi, `${id} takes ${n.toFixed(1)} hunts (${t.n} wants ${t.lo} to ${t.hi})`);
  grind.push({ tier: t.n, name: ITEMS[id].n, needs: Object.entries(r[1]).map(([k, q]) => q + ' ' + (MATS[k] ? MATS[k][0] : ITEMS[k].n)).join(', '), hunts: n.toFixed(1), sell: ITEMS[id].worth });
}

// ---------- the table ----------
const out = ['# EXP table', '', 'Written by `node test-exp.js`. Change `expdb.js`, not this file.', '',
  '## Monsters (star 1, before the level gap and gear bonuses)', '',
  '| Stage | Monster | HP | XP | Difficulty | Boss |', '|---|---|---|---|---|---|'];
AREAS.forEach((a, i) => {
  const step = STEPUP[a.id] || [1];
  const pool = [...new Set(a.foes.length ? a.foes : a.road)];
  const row = (m, hp, tier, boss) => out.push(`| 1-${i + 1} ${a.n} | ${m.n} | ${hp} | ${Math.round(expBase(m))} | ${tier} | ${boss} |`);
  for (const k of pool) row(MON[k] && normal(k, a.id), Math.round(MON[k].hp * step[0]), EXPDB.monsters[k].tier, '');
  if (MINI[a.id]) row({ ...mini(a.id), n: MINI[a.id][1] }, Math.round(MON[MINI[a.id][0]].hp * 2.6 * step[0]), 'mini-boss', 'mini');
  if (a.boss) for (const b of G.PAIRS[a.boss] || [a.boss]) row(normal(b, a.id), Math.round(MON[b].hp * step[0]), 'boss', 'stage boss');
});
out.push('', 'HP here is the stage figure before the in-game toughness factors. A boss or mini-boss felled for the first time pays ' + EXPDB.firstKill + ' times its XP.', '',
  '## Hero levels', '', '| Level | Footman | Warrior | Knight (not open yet) |', '|---|---|---|---|');
for (let L = 1; L <= 15; L++) out.push(`| ${L} to ${L + 1} | ${expNeed(L, 'footman')} | ${expNeed(L, 'warrior')} | ${expNeed(L, 'knight')} |`);
out.push('', '## Simulated climb to total level 16', '', 'Hunting the newest open stage, promoting at Footman level 5. Stage bosses and first-kill bonuses are left out, so real play is a little faster.', '',
  '| Rank and level | XP needed | Monsters for this level | Monsters so far | Hunting at |', '|---|---|---|---|---|');
for (const r of run.log) out.push(`| ${r.rank} ${r.L} to ${r.L + 1} | ${r.need} | ${r.monsters} | ${r.total} | ${r.stage} |`);
out.push('', '## Crafting grind', '', 'Average hunts to gather the materials from nothing, at the stages open for that tier. Ten monsters to a hunt.', '', '| Tier | Piece | Materials | Hunts | Sells for |', '|---|---|---|---|---|');
for (const g of grind) out.push(`| ${g.tier} | ${g.name} | ${g.needs} | ${g.hunts} | ${g.sell} |`);
fs.writeFileSync(path.join(__dirname, 'EXP-TABLE.md'), out.join('\n') + '\n');

console.log('monsters to total level 16:', run.monsters);
console.log(run.log.map(r => r.rank[0] + r.L + ':' + r.monsters).join(' '));
console.log(failed ? failed + ' check(s) FAILED' : 'all checks passed');
process.exit(failed ? 1 : 0);
