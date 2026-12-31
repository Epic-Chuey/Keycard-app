// The EXP database: every number that decides how fast a hero levels. Tune here,
// then run `node test-exp.js` to check the pace and rewrite EXP-TABLE.md.
// A monster's name and HP stay in MON (the game file), so nothing is kept twice.
const EXPDB = {
  // base XP for felling one, before the stage, star and level-gap factors.
  // tier: normal | tough | rare | boss | hidden
  monsters: {
    slime: { xp: 5, tier: 'normal' },
    rat: { xp: 7, tier: 'normal' },
    crow: { xp: 9, tier: 'normal' },
    bones: { xp: 11, tier: 'normal' },
    goblin: { xp: 13, tier: 'normal' },
    bunny: { xp: 14, tier: 'rare' },
    bandit: { xp: 22, tier: 'tough' },
    shaman: { xp: 30, tier: 'tough' },
    hound: { xp: 32, tier: 'tough' },
    golem: { xp: 320, tier: 'boss' },
    fang: { xp: 320, tier: 'boss' },
    grubb: { xp: 450, tier: 'boss' },
    moss: { xp: 450, tier: 'boss' },
    rabbit: { xp: 0, tier: 'hidden' }   // the Gilded Hare King is worked out from `hare` below
  },
  elite: 3,       // an Elite pays this many times its own base
  mini: 8,        // a stage's mini-boss, the tenth fight
  hare: 12,       // the Hare King: this many times the base of that stage's mini-boss monster
  firstKill: 3,   // a boss or mini-boss never felled before pays this many times, once
  // XP from each level to the next. The first entry is level 1 -> 2.
  // Footman: the levels before promotion. Past them it pays the Warrior rate.
  footman: [300, 500, 750, 1200],
  warrior: [4100, 5000, 6100, 7500, 9100, 11200, 13500, 16000, 18800, 21800, 25000],
  step: 3400,     // added for every level past the end of the table
  knight: 1.5     // times the Warrior rate (unused until Knight promotion exists)
};

// rank: 'footman' (never promoted), 'warrior' or 'knight'
function expNeed(L, rank) {
  const W = EXPDB.warrior;
  if (rank === 'footman' && L <= EXPDB.footman.length) return EXPDB.footman[L - 1];
  const w = L <= W.length ? W[L - 1] : W[W.length - 1] + EXPDB.step * (L - W.length);
  return rank === 'knight' ? Math.round(w * EXPDB.knight) : w;
}

// what a monster from the table is worth before the level gap: `m` is the built monster
function expBase(m) {
  const T = EXPDB.monsters, scale = m.xs || 1;
  if (m.hidden) return T[m.hk || 'hound'].xp * EXPDB.hare * scale;
  const e = T[m.id];
  if (!e) return 0;
  return e.xp * (m.mini ? EXPDB.mini : m.elite ? EXPDB.elite : 1) * scale;
}

if (typeof module !== 'undefined') module.exports = { EXPDB, expNeed, expBase };
