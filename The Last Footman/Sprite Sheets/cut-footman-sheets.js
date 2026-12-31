// Cuts the three small footman sheets (flat backgrounds) into game packs: PACKS.axe, .sword, .crest.
// Usage, from the game folder: node "Sprite Sheets/cut-footman-sheets.js" [previewDir]
// Writes the PACKS lines into "The Last Footman.html" between the FOOTMAN SHEETS marks.
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const dir = path.join(__dirname, 'Footman'), preview = process.argv[2];

// Boxes are in sheet pixels: [x0, y0, x1, y1], numbered left to right, top to bottom.
const BOXES = JSON.parse(fs.readFileSync(path.join(dir, 'footman-sheets.json'), 'utf8'));
const L = (pre, post) => [pre, post];
const HEROES = {
  axe: { bust: null, anim: { idle: [0], stance: [0, 1, 2, 3, 4], walk: [1, 2, 3, 4], run: [18, 19, 20, 21], charge: 30, hit: [12], down: [12], win: [6, 7, 8, 7],
    attack: L([6, 7], [30, 31]), attack2: L([27, 28], [33, 34]), attack3: L([24, 26], [9, 13]), skill: L([41], [43, 35]), leap: L([10], [9, 31]), dash: L([39], [30]), spin: L([33], [35]), ult: L([5, 23, 41], [9, 13]),
    fidget: [24, 25, 26], tired: [12], block: [37, 38], rage: [23, 41], drink: [17] } },
  sword: { flipBust: 1, bust: 54, anim: { idle: [0], stance: [0], walk: [9, 10, 11, 12], run: [8, 9, 10, 11], charge: 3, hit: [22], down: [24], win: [21, 20, 21, 0],
    attack: L([1, 3], [4, 5]), attack2: L([2, 3], [6, 7]), attack3: L([14, 15], [16, 17]), skill: L([20, 21], [5, 6]), leap: L([3], [4, 5]), dash: L([25], [6]), spin: L([15], [17]), ult: L([19, 20, 21], [4, 5, 6]),
    fidget: [19, 0, 19], tired: [24], block: [26, 23], rage: [20, 21], drink: [24] } },
  // Crest: rebuilt frame by frame. Numbers are sheet figures; names are made below from those figures (COMPOSE).
  // hgt is fixed so an upright sword in the idle frame does not shrink him. lunges, combo and moves are read by the game.
  crest: { flipBust: 1, bust: [1440, 2060, 1790, 2380], hgt: 37,
    extra: { lunges: 1, combo: ['c1', 'c2', 'c3', 'c4', 'c5'], moves: { lunge: 'lunge', leapcut: 'leapcut', backstab: 'backstab', slidecut: 'slidecut', fin4: 'exec', fin5: 'oath' } },
    anim: { idle: [21], stance: [18], walk: ['walk0', 'walk1', 'walk2', 'walk3'], run: ['run0', 'run1', 'run2', 'run3'], charge: 29, hit: ['reel', 'stagger'], down: ['reel', 'stagger', 'kneel', 'slump', 'lie'], win: [23, 24, 28, 29, 30, 31],
    attack: L([3, 4], [7, 7, 17]), attack2: L([4, 5], [6, 7, 7]), attack3: L([9, 10], [11, 16, 17]),
    c1: L([3, 4, 5], [6, 7, 17]), c2: L([11, 10], [23, 24, 24]), c3: L([18, 'coil'], ['drive', 7, 14]), c4: L([8, 9], [11, 16, 17]), c5: L([4, 12], [13, 13, 15]),
    lunge: L([18, 3, 'coil'], ['drive', 'drive', 14, 17]), leapcut: L([4, 12], [13, 13, 14]), backstab: L([9, 10, 11], [6, 7, 7]), slidecut: L([17, 'coil'], ['low', 'low', 16]),
    rise: L(['coil', 'coil'], [23, 24, 31]), exec: L([23, 24, 27], [13, 13, 15]), oath: L([29, 28, 30, 12], [13, 13, 14, 15]),
    skill: L([23, 24], [13, 14]), leap: L([5, 12], [13, 14]), backjump: L(['coil'], ['tuck']), dash: L([17], ['drive']), spin: L([8, 11], [6, 13, 15]), ult: L([28, 29, 30, 31], [12, 13, 14]),
    fidget: [22, 21, 25, 21], tired: ['slump'], block: ['guard', 'brace'], rage: [23, 28, 29, 30], drink: [21] } },
};
// Poses the sheet does not have, built from its own pixels: [source figure, steps]. y is up from the ground.
//  legs: how far the back and front foot move, and how high each lifts. lean: the top of him tips this far.
//  drop: he sinks this many rows, taken out of the legs. lie: turned onto his back.
const COMPOSE = {
  walk0: [18, { legs: [-2, 2] }], walk1: [18, { legs: [0, 0, 0, 2], bob: 1 }], walk2: [18, { legs: [2, -2] }], walk3: [18, { legs: [0, 0, 2, 0], bob: 1 }],
  run0: [18, { legs: [-5, 4, 1, 0], lean: 2 }], run1: [18, { legs: [0, -1, 0, 4], lean: 3, bob: 2 }], run2: [18, { legs: [4, -5, 0, 1], lean: 2 }], run3: [18, { legs: [-1, 0, 4, 0], lean: 3, bob: 2 }],
  coil: [18, { drop: 3, lean: -2, legs: [-2, 2] }], drive: [7, { lean: 4, legs: [-4, 2] }], low: [14, { drop: 5, lean: 3, legs: [-5, 4] }],
  tuck: [18, { lean: -3, legs: [3, 3, 4, 3], bob: 2 }], guard: [21, { drop: 2, lean: -1 }], brace: [21, { drop: 3, lean: -3, legs: [-2, 2] }],
  reel: [18, { lean: -5, legs: [-1, 3, 0, 2] }], stagger: [18, { lean: -3, drop: 2, legs: [-2, 2] }],
  kneel: [21, { drop: 6, lean: 2, legs: [-4, 2] }], slump: [18, { drop: 5, lean: 4, legs: [-3, 3] }], lie: [21, { lie: 1 }],
};
const HIP = 11, SHADOW = '41,41,41';
function compose(src, op) {
  const out = new Map(), put = (x, y, p) => out.set(x + ',' + y, p);
  // the ground shadow shares its grey with the sword outline, so it is told apart by being at the feet
  const flat = ([, y, p]) => y >= -6 && p.join() === SHADOW, body = src.filter(q => !flat(q)), shade = src.filter(flat);
  for (const [x, y, p] of shade) put(x, y, p);
  if (op.lie) { // onto his back, head behind him, resting on the ground
    const low = Math.max(...body.map(([x]) => x));
    for (const [x, y, p] of body) put(y + 20, x - low - 1, p);
  } else {
    const [bx = 0, fx = 0, bl = 0, fl = 0] = op.legs || [], drop = op.drop || 0, lean = op.lean || 0, bob = op.bob || 0;
    // the shield hangs in front of the legs and must not be torn by them
    const isLeg = (x, y) => y > -HIP && x < 6;
    const at = (x, y) => {
      if (!isLeg(x, y)) { // the body: sinks with the drop, rises with the bob, tips about the hip
        const up = Math.max(0, -y - HIP);
        return [x + Math.round(lean * Math.min(1, up / 20)), Math.min(-1, y + drop) - bob];
      }
      const t = (y + HIP) / HIP, front = x >= -2, lift = front ? fl : bl; // t: 0 at the hip, 1 at the foot
      return [x + Math.round((front ? fx : bx) * t), Math.min(-1, Math.round(-HIP + drop - bob + (y + HIP) * (HIP - drop + bob - lift) / HIP))];
    };
    const moved = body.map(([x, y, p]) => [...at(x, y), p, isLeg(x, y)]);
    for (const leg of [true, false]) for (const [x, y, p, l] of moved) if (l === leg) { put(x, y, p); }
    // close the one-pixel cracks a slant leaves
    for (const [x, y, p] of moved) if (!out.has((x + 1) + ',' + y) && out.has((x + 2) + ',' + y)) put(x + 1, y, p);
  }
  return [...out].map(([k, p]) => [...k.split(',').map(Number), p]);
}
HEROES.crest.bust = [720, 1032, 896, 1192];

const png = (buf, w, h) => execFileSync('ffmpeg', ['-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-i', '-', '-f', 'image2pipe', '-c:v', 'png', '-'], { input: buf, maxBuffer: 1e8 });
let out = '';
for (const [name, hero] of Object.entries(HEROES)) {
  const file = path.join(dir, `footman-${name}-sheet.png`), boxes = BOXES[name];
  const W = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width', '-of', 'csv=p=0', file]).toString().trim() | 0;
  const img = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1e8 });
  const bg = [0, 1, 2].map(c => img[(2 * W + 2) * 4 + c]);
  const keyed = (x, y) => { const i = (y * W + x) * 4, p = [img[i], img[i + 1], img[i + 2]]; return Math.abs(p[0] - bg[0]) + Math.abs(p[1] - bg[1]) + Math.abs(p[2] - bg[2]) > 24 ? p : null; };
  const wanted = [...new Set(Object.values(hero.anim).flat(2))];
  const used = [...wanted.filter(v => typeof v === 'number').sort((a, b) => a - b), ...wanted.filter(v => typeof v === 'string')];
  const figure = n => {
    const [x0, y0, x1, y1] = boxes[n], solid = (x, y) => { const p = keyed(x, y); return p && !(Math.min(...p) > 185 || (p[0] > 225 && p[1] > 150)); };
    let ground = y1; // lowest row that is the figure or its shadow, not a flash
    const count = y => { let c = 0; for (let x = x0; x <= x1; x++) if (solid(x, y)) c++; return c; };
    while (ground > y0 && count(ground) < 3) ground--;
    let sum = 0, c = 0;
    for (let y = ground - 5; y <= ground; y++) for (let x = x0; x <= x1; x++) if (solid(x, y)) { sum += x; c++; }
    const fx = Math.round(c ? sum / c : (x0 + x1) / 2), gy = ground + 1, pix = [];
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const p = keyed(x, y); if (p) pix.push([x - fx, y - gy, p]); }
    return { pix, l: fx - x0, t: gy - y0, r: x1 - fx, b: y1 - gy + 1, fx, y0, gy };
  };
  const frames = used.map(n => {
    if (typeof n === 'number') return figure(n);
    const [from, op] = COMPOSE[n], pix = compose(figure(from).pix, op);
    return { pix, l: -Math.min(...pix.map(p => p[0])), t: -Math.min(...pix.map(p => p[1])), r: Math.max(...pix.map(p => p[0])), b: Math.max(0, ...pix.map(p => p[1])) + 1 };
  });
  const ax = Math.max(...frames.map(f => f.l)) + 1, ay = Math.max(...frames.map(f => f.t)) + 1;
  const w = ax + Math.max(...frames.map(f => f.r)) + 2, h = ay + Math.max(...frames.map(f => f.b)) + 1, cols = 8, rows = Math.ceil(frames.length / cols);
  const AW = w * cols, AH = h * rows, atlas = Buffer.alloc(AW * AH * 4);
  const put = (buf, bw, x, y, p) => { const i = (y * bw + x) * 4; buf[i] = p[0]; buf[i + 1] = p[1]; buf[i + 2] = p[2]; buf[i + 3] = 255; };
  frames.forEach((f, k) => { for (const [dx, dy, p] of f.pix) put(atlas, AW, (k % cols) * w + ax + dx, (k / cols | 0) * h + ay + dy, p); });
  const at = n => used.indexOf(n), map = v => Array.isArray(v) ? v.map(map) : at(v);
  const anim = Object.fromEntries(Object.entries(hero.anim).map(([k, v]) => [k, map(v)]));
  const idle = frames[at(hero.anim.idle[0])], hgt = hero.hgt || idle.gy - idle.y0;
  // portrait: the sheet's own, or the head of the idle figure
  const [bx0, by0, bx1, by1] = Array.isArray(hero.bust) ? hero.bust.map(v => v >> 1) : hero.bust != null ? boxes[hero.bust] : [idle.fx - 11, idle.y0, idle.fx + 11, idle.y0 + 22];
  const bw = bx1 - bx0 + 1, bh = by1 - by0 + 1, side = Math.max(bw, bh), bust = Buffer.alloc(side * side * 4);
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const p = keyed(bx0 + x, by0 + y); if (p) put(bust, side, hero.flipBust ? side - 1 - (x + ((side - bw) >> 1)) : x + ((side - bw) >> 1), y + side - bh, p); }
  const url = (b, x, y) => 'data:image/png;base64,' + png(b, x, y).toString('base64');
  out += `PACKS.${name}=${JSON.stringify({ img: url(atlas, AW, AH), w, h, cols, ax, ay, hgt, smooth: 0, snap: 1, tumble: hero.extra ? 0 : 1, ...hero.extra, anim, bust: url(bust, side, side) })};\n`;
  if (preview) fs.writeFileSync(path.join(preview, `atlas-${name}.png`), png(atlas, AW, AH));
  console.log(name, frames.length, 'frames', w, h, 'hgt', hgt, 'idle at', at(hero.anim.idle[0]));
}
const game = path.join(__dirname, '..', 'The Last Footman.html');
let s = fs.readFileSync(game, 'utf8');
const nl = s.includes('\r\n') ? '\r\n' : '\n', A = '// FOOTMAN SHEETS start', Z = '// FOOTMAN SHEETS end';
const block = A + nl + out.replace(/\n/g, nl) + Z;
if (s.includes(A)) s = s.slice(0, s.indexOf(A)) + block + s.slice(s.indexOf(Z) + Z.length);
else { const i = s.indexOf('PACKS.blue.snap=1;'), e = s.indexOf(nl, i); if (i < 0) throw new Error('anchor'); s = s.slice(0, e + nl.length) + block + nl + s.slice(e + nl.length); }
fs.writeFileSync(game, s);
