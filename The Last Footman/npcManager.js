// Townspeople: the shared base, the placeholder art, the event bus and the banter.
// No townsperson is ever mirrored: every look is drawn once facing right and once
// facing left, so missing arms, scars and hand-held things stay on their own side.

const FW = 96, FH = 112, FEET = 106, NPC_SC = .88, NPC_FRAMES = 8;
// townsfolk stand as tall as the hero; SS draws the built sheets at twice the size so they stay sharp
const NPC_ZOOM = 1.35, NPC_SS = 2;
const INK = '#1c0d08';

// ---------- events ----------
const npcEvents = {
  subs: {}, queue: [],
  on(ev, fn) { (this.subs[ev] = this.subs[ev] || []).push(fn); },
  emit(ev, data = {}) { this.queue.push({ type: ev, ...data }); for (const f of this.subs[ev] || []) f(data); }
};

// ---------- placeholder art ----------
// Arm angles are radians from straight down; positive swings toward the way the figure faces.
function shape(g, fill, pts, line = 1.6) {
  g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath();
  g.lineJoin = 'round'; g.lineWidth = line; g.strokeStyle = INK; g.stroke(); g.fillStyle = fill; g.fill();
}
function disc(g, fill, x, y, rx, ry = rx, line = 1.6) {
  g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); if (line) { g.lineWidth = line; g.strokeStyle = INK; g.stroke(); } g.fillStyle = fill; g.fill();
}
function limb(g, col, pts, w) {
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (const [s, lw] of [[INK, w + 2], [col, w]]) {
    g.strokeStyle = s; g.lineWidth = lw; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke();
  }
}
const polar = (x, y, a, len, d) => [x + Math.sin(a) * len * d, y + Math.cos(a) * len];

function paintArm(g, L, sx, sy, a, d, item, far) {
  const [ex, ey] = polar(sx, sy, a[0], 13, d), [hx, hy] = polar(ex, ey, a[1], 12, d);
  limb(g, far ? L.sleeveFar || L.torso : L.sleeve || L.torso, [[sx, sy], [ex, ey]], 7);
  limb(g, L.arm || L.skin, [[ex, ey], [hx, hy]], 5);
  if (item) item(g, hx, hy, a[1], d);
  disc(g, L.hand || L.skin, hx, hy, 3.2);
}

// one frame of one townsperson, facing d (1 right, -1 left)
function paintFigure(g, L, P, d, mood) {
  const bob = P.bob || 0, lean = (P.lean || 0) * d, sit = P.sit || 0;
  const hx = 48, hipY = 76 + sit * 8 + bob * .5, shY = 48 + sit * 9 + bob, sx = hx + lean * 14, headY = 32 + sit * 9 + bob + (P.nod || 0), headX = hx + lean * 18 + d * 1.5;
  // the far arm is his left when he faces right and his right when he faces left
  const nearName = d > 0 ? 'r' : 'l', farName = d > 0 ? 'l' : 'r';
  const armOf = n => ({ a: P[n + 'Arm'], item: L[n + 'Item'], gone: L.missing === n });
  const far = armOf(farName), near = armOf(nearName), farX = sx + d * 6, nearX = sx - d * 6;

  if (L.cloakBack) shape(g, L.cloakBack, [[sx - 11, shY - 3], [sx + 11, shY - 3], [hx + 16 - d * 3, FEET - 8], [hx - 16 - d * 3, FEET - 8]]);
  if (!far.gone && far.a) paintArm(g, L, farX, shY + 1, far.a, d, far.item, true);
  if (!L.robe && !L.shroud) {
    for (const [off, col] of [[d * 5, L.legsFar || L.legs], [-d * 5, L.legs]]) {
      const kx = hx + off + sit * d * 9, ky = sit ? hipY + 5 : 90;
      limb(g, col, [[hx + off * .6, hipY], [kx, ky], [hx + off + sit * d * 8, FEET - 4]], 8);
      shape(g, L.boots, [[kx + (sit ? 0 : 0) - 4, FEET - 9], [hx + off + sit * d * 8 + 4, FEET - 9], [hx + off + sit * d * 8 + 4 + d * 4, FEET], [hx + off + sit * d * 8 - 4 + d * 2, FEET]].map((p, i) => i === 0 ? [hx + off + sit * d * 8 - 4, FEET - 9] : p));
    }
  }
  if (L.behind) L.behind(g, { sx, shY, hipY, hx, d, P });
  if (L.shroud) {
    const w = Math.sin((P.sway || 0) * 6.283) * 2.5;
    shape(g, L.torso, [[sx - 9, shY - 6], [sx + 9, shY - 6], [sx + 15, shY + 14], [hx + 19 + w, FEET], [hx + 8, FEET - 4], [hx, FEET + 1], [hx - 9, FEET - 4], [hx - 19 + w, FEET], [sx - 15, shY + 14]]);
  } else if (L.robe) {
    shape(g, L.torso, [[sx - 9, shY - 4], [sx + 9, shY - 4], [hx + 14, FEET - 1], [hx - 14, FEET - 1]]);
    if (L.hem) shape(g, L.hem, [[hx - 12.5, FEET - 9], [hx + 12.5, FEET - 9], [hx + 14, FEET - 1], [hx - 14, FEET - 1]], .8);
  } else {
    shape(g, L.torso, [[sx - 10, shY - 4], [sx + 10, shY - 4], [hx + 9, hipY + 3], [hx - 9, hipY + 3]]);
  }
  if (L.body) L.body(g, { sx, shY, hipY, hx, d, P });
  if (!L.shroud) shape(g, L.belt || '#4a2f1c', [[hx - 9.5, hipY - 4], [hx + 9.5, hipY - 4], [hx + 9.5, hipY + 1], [hx - 9.5, hipY + 1]], 1);
  // a missing arm: the empty sleeve is pinned up and tucked into the belt on that side
  if (L.missing) {
    const isNear = L.missing === nearName, x = isNear ? nearX : farX;
    shape(g, L.sleeve || L.torso, [[x - 4, shY - 2], [x + 4, shY - 2], [hx - d * (isNear ? 4 : -7) + 3, hipY], [hx - d * (isNear ? 4 : -7) - 3, hipY - 1]], 1.4);
    disc(g, '#d8b45a', hx - d * (isNear ? 4 : -7), hipY - 4, 1.5, 1.5, .8);
  }
  paintHead(g, L, headX, headY, d, P, mood);
  if (!near.gone && near.a) paintArm(g, L, nearX, shY + 1, near.a, d, near.item, false);
  if (L.front) L.front(g, { sx, shY, hipY, hx, d, P, headX, headY, nearName });
}

function paintHead(g, L, x, y, d, P, mood) {
  if (L.hood) {
    shape(g, L.hood, [[x - 13, y + 13], [x - 14, y - 4], [x - 7, y - 14], [x + d * 4, y - 16], [x + 8, y - 13], [x + 14, y - 3], [x + 13, y + 13]]);
    if (L.shroud) { disc(g, '#050308', x + d * 2.5, y + 1, 8.5, 10, 0); return; }
  }
  if (L.backHair) L.backHair(g, x, y, d, P);
  disc(g, L.skin, x, y, 10, 11);
  if (L.hair) L.hair(g, x, y, d, P);
  const brow = { stern: 1.6, gruff_approval: -.6, reminiscing: -1.2, unimpressed: 0, focused_craft: 1.4, ledger_frown: 1.8, squinting: 1, sharp_critique: 1.5, defensive_tense: 1.8, calculating: .9, hushed_reproach: 1.4, crypt_warning: 1.8 }[mood] || 0;
  const squint = P.squint || mood === 'squinting' || mood === 'reminiscing' || mood === 'unbothered_laugh' || L.grin;
  for (const [ex, eyeName] of [[x + d * 1, d > 0 ? 'r' : 'l'], [x + d * 6.5, d > 0 ? 'l' : 'r']]) {
    if (L.blindEye === eyeName) { g.strokeStyle = '#e9c9b0'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(ex - 1, y - 5); g.lineTo(ex + 1.5, y + 3.5); g.stroke(); g.strokeStyle = INK; g.lineWidth = 1; g.beginPath(); g.moveTo(ex - 2, y - .5); g.lineTo(ex + 2, y - .5); g.stroke(); continue; }
    if (squint) { g.strokeStyle = INK; g.lineWidth = 1.3; g.beginPath(); g.moveTo(ex - 1.7, y); g.quadraticCurveTo(ex, y - 1.6, ex + 1.7, y); g.stroke(); }
    else disc(g, INK, ex, y - .5, 1.2, 1.5, 0);
    g.strokeStyle = L.brow || INK; g.lineWidth = 1.4; g.beginPath(); g.moveTo(ex - 2.2, y - 4 - (brow < 0 ? -brow * .4 : 0)); g.lineTo(ex + 2.2, y - 4 + (ex > x + d * 3 ? -1 : 1) * brow * d * .7); g.stroke();
  }
  const mx = x + d * 4, open = P.mouth || 0;
  if (L.grin) { shape(g, '#fff', [[mx - 4.5, y + 4], [mx + 4.5, y + 4], [mx + 1.5, y + 7 + open * 1.5], [mx - 1.5, y + 7 + open * 1.5]], 1); }
  else if (open > .3) disc(g, '#3a140e', mx, y + 6, 2.2, open * 2.2, .8);
  else { g.strokeStyle = INK; g.lineWidth = 1.1; g.beginPath(); g.moveTo(mx - 2.5, y + 6); g.lineTo(mx + 2.5, y + 6 + (mood === 'dry_amusement' || mood === 'one_eyed_grin' || mood === 'gruff_approval' ? -1.2 : 0)); g.stroke(); }
  if (L.face) L.face(g, x, y, d, P);
}

// head crop for the HUD banner
function paintPortrait(cv, look, mood, P) {
  const g = cv.getContext('2d');
  g.imageSmoothingEnabled = false; g.clearRect(0, 0, cv.width, cv.height);
  const k = cv.width / 40; g.save(); g.scale(k, k); g.translate(-30, -12);
  paintFigure(g, look, P || { rArm: [.1, .2], lArm: [.1, .2] }, 1, mood);
  g.restore();
}

// ---------- the shared townsperson ----------
class BaseNPC {
  constructor(def) {
    Object.assign(this, { zoom: NPC_ZOOM, width: 30, height: 70, facing: 'left', observationRadius: 170, interactRadius: 58, collide: 14, state: null, anim: null, animT: 0, animDur: 0, bubble: null, cool: {}, t: Math.random() * 9 }, def);
    this.home = this.facing;
    this.rows = this.sheet.rows; // [name_right, name_left, ...]
    this.anim = this.defaultAnim;
  }
  available() { return true; }
  dist(p) { return Math.hypot(p.x - this.x, (p.y - this.y) * 1.8); }
  near(p) { return this.dist(p) <= this.observationRadius; }
  inReach(p) { return this.dist(p) <= this.interactRadius; }
  play(anim, dur = 1.6) { this.anim = anim; this.animT = 0; this.animDur = dur; }
  // a floating line; `key` keeps him from repeating himself too often
  say(text, anim, key = text, wait = 9) {
    if (this.cool[key] > 0 || (this.cool.any > 0 && key !== 'now')) return false;
    this.cool[key] = wait; this.cool.any = 2.5;
    this.bubble = { text, life: Math.max(2.6, text.length * .055), age: 0 };
    if (anim) this.play(anim, this.bubble.life * .8);
    return true;
  }
  update(dt, player, world) {
    this.t += dt; this.animT += dt;
    for (const k in this.cool) this.cool[k] -= dt;
    if (this.bubble && (this.bubble.age += dt) > this.bubble.life) this.bubble = null;
    if (this.near(player)) this.facing = player.x < this.x ? 'left' : 'right'; else this.facing = this.home;
    if (this.animDur && this.animT >= this.animDur) { this.anim = this.defaultAnim; this.animDur = 0; this.animT = 0; }
    this.observePlayer(player, world.events, dt, world);
    if (!this.animDur) this.anim = this.restAnim(player);
  }
  restAnim() { return this.defaultAnim; }
  observePlayer() {}
  // the built sheet, or a PNG in the same row layout when `sheet.src` is set
  image() {
    if (this.img) return this.img;
    const S_ = this.sheet;
    if (S_.src) { const i = new Image(); i.src = S_.src; return this.img = i; }
    const c = document.createElement('canvas'); c.width = FW * NPC_FRAMES * NPC_SS; c.height = FH * this.rows.length * NPC_SS;
    const g = c.getContext('2d');
    this.rows.forEach((row, r) => {
      const d = row.endsWith('_right') ? 1 : -1, name = row.replace(/_(right|left)$/, '');
      for (let f = 0; f < NPC_FRAMES; f++) {
        g.save(); g.scale(NPC_SS, NPC_SS); g.translate(f * FW, r * FH); g.beginPath(); g.rect(0, 0, FW, FH); g.clip();
        paintFigure(g, this.look, this.poses[name](f / NPC_FRAMES, f), d, this.animMood?.[name]);
        g.restore();
      }
    });
    return this.img = c;
  }
  frameNow() {
    const a = this.sheet.anims[this.anim] || {}, fps = a.fps || 8, n = Math.floor(this.animT * fps);
    return a.loop === false ? Math.min(NPC_FRAMES - 1, n) : n % NPC_FRAMES;
  }
  render(g) {
    const img = this.image();
    if (img.complete === false) return;
    const row = this.rows.indexOf(this.anim + '_' + this.facing), fw = this.sheet.frameWidth, fh = this.sheet.frameHeight, k = NPC_SC * FW / fw, ss = this.sheet.src ? 1 : NPC_SS;
    g.save(); g.fillStyle = '#0007'; g.beginPath(); g.ellipse(this.x, this.y, 17, 4.5, 0, 0, 7); g.fill();
    g.imageSmoothingEnabled = ss > 1;
    g.drawImage(img, this.frameNow() * fw * ss, Math.max(0, row) * fh * ss, fw * ss, fh * ss, this.x - fw * k / 2, this.y - FEET * fh / FH * k, fw * k, fh * k);
    g.restore();
    this.overlay?.(g);
  }
  portrait(cv, mood) { paintPortrait(cv, this.look, mood, this.portraitPose); }
}

// sheet layout from a list of animation names: one row facing right, then one facing left
const sheetOf = (names, opt = {}) => ({
  src: null, frameWidth: FW, frameHeight: FH,
  rows: names.flatMap(n => [n + '_right', n + '_left']),
  anims: Object.fromEntries(names.map(n => [n, { fps: 8, loop: true, ...opt[n] }]))
});
const wave = u => Math.sin(u * 6.283);
const talkPose = (extra = {}) => (u, f) => ({ bob: f % 4 < 2 ? 0 : 1, mouth: [0, .8, .3, 1, 0, .6, 1, .2][f], rArm: [.45 + .12 * wave(u), 1.35 + .25 * wave(u)], lArm: [.1, .2], ...extra });

// ---------- manager ----------
const npcManager = {
  npcs: [], focus: null, banterT: 14, banterNext: 0, pending: [],
  register(npc) { this.npcs.push(npc); return npc; },
  list() { return this.npcs.filter(n => n.available()); },
  getClosestInteractable(player) {
    return this.list().filter(n => n.inReach(player)).sort((a, b) => a.dist(player) - b.dist(player))[0] || null;
  },
  updateAll(dt, player, world) {
    world.events = npcEvents.queue.splice(0);
    for (const n of this.list()) n.update(dt, player, world);
    for (const p of this.pending) if ((p.t -= dt) <= 0) { p.n.say(p.text, p.anim, 'now', 0); p.done = true; }
    this.pending = this.pending.filter(p => !p.done);
    this.banter(dt, player, world);
  },
  // two-line exchanges, only when you are near and nothing is open
  banter(dt, player, world) {
    if (this.focus || world.busy || (this.banterT -= dt) > 0) return;
    this.banterT = 25 + Math.random() * 15;
    const by = id => this.list().find(n => n.id === id);
    const ready = BANTER.filter(([a, , b]) => by(a) && by(b) && (by(a).near(player) || by(b).near(player)));
    if (!ready.length) { this.banterT = 5; return; }
    const [a, la, b, lb, an, bn] = ready[this.banterNext++ % ready.length];
    by(a).say(la, an, 'now', 0);
    this.pending.push({ t: 2.4, n: by(b), text: lb, anim: bn });
  },
  // things to draw, each with the y of its feet, so the nearer one is drawn over the farther
  drawables() {
    // a townsperson and what they work at grow together from their own feet
    return this.list().flatMap(n => [{ y: n.y, draw: (g, t) => n.render(g, t) }, ...(n.props ? n.props() : [])].map(d => ({ y: n.y + (d.y - n.y) * n.zoom, draw: (g, t) => {
      g.save(); g.translate(n.x, n.y); g.scale(n.zoom, n.zoom); g.translate(-n.x, -n.y); d.draw(g, t); g.restore();
    } })));
  }
};
const BANTER = [
  ['brannoc', 'Spine straight!', 'osric', 'Still yelling at their shoulders, Brannoc? Watch their feet.', 'drill_bark', 'chuckle_nod'],
  ['vexley', 'The north perimeter is quiet, Sergeant.', 'brannoc', 'Keep your eyes on your own post, Captain.', 'check_letter', 'idle_attention'],
  ['pell', 'Another dry crate accounted for, Quill!', 'quill', 'Three crates went in the river, Pell. My ledger remembers.', 'wave_pitch', 'squint_listen'],
  ['stranger', '...', 'mira', 'Keep cold iron off my coals. Bad for the temper.', 'reveal_wares', 'inspect_work']
];
