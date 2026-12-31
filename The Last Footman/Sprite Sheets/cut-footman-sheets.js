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
  crest: { flipBust: 1, bust: [1440, 2060, 1790, 2380], anim: { idle: [22], stance: [22], walk: [17, 18, 19, 20], run: [16, 17, 18, 19], charge: 4, hit: [34], down: [37], win: [24, 30, 31, 22],
    attack: L([3, 4], [6, 7]), attack2: L([12, 4], [13, 14]), attack3: L([8, 9], [10, 11]), skill: L([23, 24], [14, 15]), leap: L([5], [13, 14]), dash: L([35], [7]), spin: L([9], [11]), ult: L([28, 29, 30], [13, 15]),
    fidget: [23, 22], tired: [45], block: [36, 33], rage: [27, 28], drink: [25] } },
};
HEROES.crest.bust = [720, 1032, 896, 1192];

const png = (buf, w, h) => execFileSync('ffmpeg', ['-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-i', '-', '-f', 'image2pipe', '-c:v', 'png', '-'], { input: buf, maxBuffer: 1e8 });
let out = '';
for (const [name, hero] of Object.entries(HEROES)) {
  const file = path.join(dir, `footman-${name}-sheet.png`), boxes = BOXES[name];
  const W = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width', '-of', 'csv=p=0', file]).toString().trim() | 0;
  const img = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1e8 });
  const bg = [0, 1, 2].map(c => img[(2 * W + 2) * 4 + c]);
  const keyed = (x, y) => { const i = (y * W + x) * 4, p = [img[i], img[i + 1], img[i + 2]]; return Math.abs(p[0] - bg[0]) + Math.abs(p[1] - bg[1]) + Math.abs(p[2] - bg[2]) > 24 ? p : null; };
  const used = [...new Set(Object.values(hero.anim).flat(2))].sort((a, b) => a - b);
  const frames = used.map(n => {
    const [x0, y0, x1, y1] = boxes[n], solid = (x, y) => { const p = keyed(x, y); return p && !(Math.min(...p) > 185 || (p[0] > 225 && p[1] > 150)); };
    let ground = y1; // lowest row that is the figure or its shadow, not a flash
    const count = y => { let c = 0; for (let x = x0; x <= x1; x++) if (solid(x, y)) c++; return c; };
    while (ground > y0 && count(ground) < 3) ground--;
    let sum = 0, c = 0;
    for (let y = ground - 5; y <= ground; y++) for (let x = x0; x <= x1; x++) if (solid(x, y)) { sum += x; c++; }
    return { n, x0, y0, x1, y1, fx: Math.round(c ? sum / c : (x0 + x1) / 2), gy: ground + 1 };
  });
  const ax = Math.max(...frames.map(f => f.fx - f.x0)) + 1, ay = Math.max(...frames.map(f => f.gy - f.y0)) + 1;
  const w = ax + Math.max(...frames.map(f => f.x1 - f.fx)) + 2, h = ay + Math.max(...frames.map(f => f.y1 - f.gy + 1)) + 1, cols = 8, rows = Math.ceil(frames.length / cols);
  const AW = w * cols, AH = h * rows, atlas = Buffer.alloc(AW * AH * 4);
  const put = (buf, bw, x, y, p) => { const i = (y * bw + x) * 4; buf[i] = p[0]; buf[i + 1] = p[1]; buf[i + 2] = p[2]; buf[i + 3] = 255; };
  frames.forEach((f, k) => { for (let y = f.y0; y <= f.y1; y++) for (let x = f.x0; x <= f.x1; x++) { const p = keyed(x, y); if (p) put(atlas, AW, (k % cols) * w + ax + x - f.fx, (k / cols | 0) * h + ay + y - f.gy, p); } });
  const at = n => used.indexOf(n), map = v => Array.isArray(v) ? v.map(map) : at(v);
  const anim = Object.fromEntries(Object.entries(hero.anim).map(([k, v]) => [k, map(v)]));
  const idle = frames[at(hero.anim.idle[0])], hgt = idle.gy - idle.y0;
  // portrait: the sheet's own, or the head of the idle figure
  const [bx0, by0, bx1, by1] = Array.isArray(hero.bust) ? hero.bust.map(v => v >> 1) : hero.bust != null ? boxes[hero.bust] : [idle.fx - 11, idle.y0, idle.fx + 11, idle.y0 + 22];
  const bw = bx1 - bx0 + 1, bh = by1 - by0 + 1, side = Math.max(bw, bh), bust = Buffer.alloc(side * side * 4);
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const p = keyed(bx0 + x, by0 + y); if (p) put(bust, side, hero.flipBust ? side - 1 - (x + ((side - bw) >> 1)) : x + ((side - bw) >> 1), y + side - bh, p); }
  const url = (b, x, y) => 'data:image/png;base64,' + png(b, x, y).toString('base64');
  out += `PACKS.${name}=${JSON.stringify({ img: url(atlas, AW, AH), w, h, cols, ax, ay, hgt, smooth: 0, snap: 1, tumble: 1, anim, bust: url(bust, side, side) })};\n`;
  if (preview) fs.writeFileSync(path.join(preview, `atlas-${name}.png`), png(atlas, AW, AH));
  console.log(name, frames.length, 'frames', w, h, 'hgt', hgt);
}
const game = path.join(__dirname, '..', 'The Last Footman.html');
let s = fs.readFileSync(game, 'utf8');
const nl = s.includes('\r\n') ? '\r\n' : '\n', A = '// FOOTMAN SHEETS start', Z = '// FOOTMAN SHEETS end';
const block = A + nl + out.replace(/\n/g, nl) + Z;
if (s.includes(A)) s = s.slice(0, s.indexOf(A)) + block + s.slice(s.indexOf(Z) + Z.length);
else { const i = s.indexOf('PACKS.blue.snap=1;'), e = s.indexOf(nl, i); if (i < 0) throw new Error('anchor'); s = s.slice(0, e + nl.length) + block + nl + s.slice(e + nl.length); }
fs.writeFileSync(game, s);
