// Cuts the four painted footman sheets (footman-bronze-1..4.jpg, paper background) into PACKS.bronze.
// Usage, from the game folder: node "Sprite Sheets/cut-footman-bronze.js" [previewDir]
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const dir = path.join(__dirname, 'Footman'), preview = process.argv[2];
const BOXES = JSON.parse(fs.readFileSync(path.join(dir, 'footman-bronze.json'), 'utf8')); // [x0,y0,x1,y1] per figure
// a frame is "sheet.figure"
const f = (s, ...n) => n.map(i => s + '.' + i);
// footman-bronze-walk-N.jpg is sheet 4+N, its figures counted left to right. One leg leads in 5.x, the other in 6.x
const WALK = ['5.0', '5.1', '6.2', '6.0', '6.4', '6.1'];
const ANIM = {
  idle: f(4, 11, 12, 13, 14, 15, 16), stance: f(4, 17, 18, 19, 20, 21), walk: WALK, run: WALK, charge: '6.0',
  attack: [f(4, 22, 23), f(4, 33, 34)], attack2: [f(3, 22, 24), f(3, 38, 39)], attack3: [f(4, 24, 25), f(4, 36, 37)],
  skill: [f(4, 69, 70), f(3, 42, 44)], leap: [f(4, 50), f(4, 52, 54)], dash: [f(4, 7), f(4, 36)], spin: [f(4, 34), f(4, 37)], ult: [f(4, 69, 70, 71), f(3, 42, 43, 45)],
  hit: f(4, 50), down: [...f(4, 50), ...f(1, 86)], win: f(4, 78, 72, 78, 74), fidget: [...f(4, 79), ...f(1, 11)], tired: f(1, 11), block: f(4, 44, 47), rage: f(4, 69, 70), drink: f(4, 79),
};
const BUST = '4.64';
// drawn size against the sheets' own, so the large walking art keeps its detail
const RES = 1.6;
// some rows were painted smaller than the walking row of sheet 4: bring them up to it
const scaleOf = key => { const [s, n] = key.split('.').map(Number); if (s > 4) { load(s); return RES * 108 / (BOXES[s].reduce((a, b) => a + b[3] - b[1] + 1, 0) / BOXES[s].length); } return RES * (s === 3 ? 1.12 : s === 4 && n >= 11 && n <= 21 ? 1.13 : 1); };
const sheets = {};
function load(s) {
  if (sheets[s]) return sheets[s];
  const file = path.join(dir, s > 4 ? `footman-bronze-walk-${s - 4}.jpg` : `footman-bronze-${s}.jpg`);
  const [W, H] = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', file]).toString().trim().split(',').map(Number);
  const img = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1e8 });
  const bg = new Uint8Array(W * H), q = [];
  const d = (i, j) => Math.abs(img[i * 4] - img[j * 4]) + Math.abs(img[i * 4 + 1] - img[j * 4 + 1]) + Math.abs(img[i * 4 + 2] - img[j * 4 + 2]);
  const ref = i => (i / W | 0) * W + 2, lum = i => .3 * img[i * 4] + .59 * img[i * 4 + 1] + .11 * img[i * 4 + 2];
  const near = j => { const x = j % W; return [x ? j - 1 : -1, x < W - 1 ? j + 1 : -1, j - W, j + W < W * H ? j + W : -1]; };
  for (let i = 0; i < W * H; i++) if (i % W === 0 || i % W === W - 1 || i < W || i >= W * (H - 1)) { bg[i] = 1; q.push(i); }
  const flood = ok => { for (let h = 0; h < q.length; h++) for (const k of near(q[h])) if (k >= 0 && !bg[k] && ok(k, q[h])) { bg[k] = 1; q.push(k); } };
  flood((k, j) => d(k, j) < 22 && d(k, ref(k)) < 48);
  for (let i = 0; i < W * H; i++) if (!bg[i] && d(i, ref(i)) < 20) { bg[i] = 1; q.push(i); } // paper seen through arms and legs
  // the pale floor shadow and the paper fringe; the game draws its own shadow
  const again = [...q]; q.length = 0; for (const i of again) q.push(i);
  flood(k => lum(k) > 150 && d(k, ref(k)) < 190 && img[k * 4] - img[k * 4 + 2] < 75);
  if (s > 4) { // the walking sheets hold one row of large figures: find them here
    const seen = new Uint8Array(W * H), found = [];
    for (let i = 0; i < W * H; i++) if (!bg[i] && !seen[i]) {
      const c = [i]; seen[i] = 1; let x0 = W, y0 = H, x1 = 0, y1 = 0;
      for (let h = 0; h < c.length; h++) { const x = c[h] % W, y = c[h] / W | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); for (const k of near(c[h])) if (k >= 0 && !bg[k] && !seen[k]) { seen[k] = 1; c.push(k); } }
      if (c.length > 4000) found.push([x0, y0, x1, y1]);
    }
    BOXES[s] = found.sort((a, b) => a[0] - b[0]);
    console.log('sheet', s, 'figures', found.length, found.map(b => (b[2] - b[0]) + 'x' + (b[3] - b[1])).join(' '));
  }
  return (sheets[s] = { W, H, img, bg });
}
const box = key => { const [s, n] = key.split('.').map(Number); return { s, b: BOXES[s][n], sheet: load(s) }; };
// one figure, its own blob only, resized to the common size
function figure(key, scale) {
  if (+key.split('.')[0] > 4) load(+key.split('.')[0]);
  const { s, b: [x0, y0, x1, y1], sheet: { W, img, bg } } = box(key);
  const w = x1 - x0 + 1, h = y1 - y0 + 1, on = (x, y) => !bg[(y0 + y) * W + x0 + x];
  const lab = new Int32Array(w * h), sizes = [0];
  for (let i = 0; i < w * h; i++) if (!lab[i] && on(i % w, i / w | 0)) {
    const id = sizes.length, q = [i]; lab[i] = id;
    for (let k = 0; k < q.length; k++) { const x = q[k] % w, y = q[k] / w | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy, j = Y * w + X; if (X >= 0 && X < w && Y >= 0 && Y < h && !lab[j] && on(X, Y)) { lab[j] = id; q.push(j); } } }
    sizes.push(q.length);
  }
  // drop scraps of the row above that fall inside this box
  const low = sizes.map(() => 0); for (let i = 0; i < w * h; i++) if (lab[i]) low[lab[i]] = Math.max(low[lab[i]], i / w | 0);
  const main = sizes.indexOf(Math.max(...sizes)); sizes.forEach((n, id) => { if (id !== main && low[id] < h * .2) sizes[id] = 0; });
  const k = scale ?? scaleOf(key), W2 = Math.round(w * k), H2 = Math.round(h * k), out = Buffer.alloc(W2 * H2 * 4);
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    const fx = Math.min(w - 1, Math.max(0, (x + .5) / k - .5)), fy = Math.min(h - 1, Math.max(0, (y + .5) / k - .5)), X = fx | 0, Y = fy | 0, u = fx - X, v = fy - Y;
    let a = 0, c = [0, 0, 0];
    for (const [dx, dy, m] of [[0, 0, (1 - u) * (1 - v)], [1, 0, u * (1 - v)], [0, 1, (1 - u) * v], [1, 1, u * v]]) {
      const px = Math.min(w - 1, X + dx), py = Math.min(h - 1, Y + dy), id = lab[py * w + px];
      if (!id || sizes[id] < 60) continue;
      const i = ((y0 + py) * W + x0 + px) * 4; a += m; for (let n = 0; n < 3; n++) c[n] += img[i + n] * m;
    }
    if (a > .01) { const o = (y * W2 + x) * 4; for (let n = 0; n < 3; n++) out[o + n] = c[n] / a; out[o + 3] = Math.round(a * 255); }
  }
  // the painted floor shadow under the boots: paler and greyer than anything on the man
  for (let y = Math.max(0, H2 - Math.round(18 * RES)); y < H2; y++) for (let x = 0; x < W2; x++) { const o = (y * W2 + x) * 4, [r, g, b] = out.subarray(o, o + 3); if (.3 * r + .59 * g + .11 * b > 92 && r - b < (s > 4 ? 22 : 85)) out[o + 3] = 0; }
  // feet: the lowest solid row, and the middle of what stands on it
  const solid = (x, y) => out[(y * W2 + x) * 4 + 3] > 180;
  let gy = H2 - 1; const count = y => { let n = 0; for (let x = 0; x < W2; x++) if (solid(x, y)) n++; return n; };
  while (gy > 0 && count(gy) < 4) gy--;
  let lo = W2, hi = 0; for (let y = gy - Math.round(H2 * .12); y <= gy; y++) for (let x = 0; x < W2; x++) if (solid(x, y)) { lo = Math.min(lo, x); hi = Math.max(hi, x); }
  // walking frames are pinned by the head: the feet move too much to steady him
  let sum = 0, n = 0; for (let y = 0; y < H2 * .22; y++) for (let x = 0; x < W2; x++) if (solid(x, y)) { sum += x; n++; }
  return { w: W2, h: H2, out, fx: s > 4 ? Math.round(sum / n - 8 * RES) : Math.round((lo + hi) / 2), gy: gy + 1 };
}

const used = [...new Set(Object.values(ANIM).flat(3))];
const frames = used.map(k => figure(k));
const ax = Math.max(...frames.map(f => f.fx)) + 1, ay = Math.max(...frames.map(f => f.gy)) + 1;
const w = ax + Math.max(...frames.map(f => f.w - f.fx)) + 1, h = ay + Math.max(...frames.map(f => f.h - f.gy)) + 1, cols = 8, rows = Math.ceil(frames.length / cols);
const atlas = Buffer.alloc(w * cols * h * rows * 4);
frames.forEach((f, n) => { for (let y = 0; y < f.h; y++) f.out.copy(atlas, (((n / cols | 0) * h + ay - f.gy + y) * w * cols + (n % cols) * w + ax - f.fx) * 4, y * f.w * 4, (y + 1) * f.w * 4); });
const webp = (buf, W, H) => execFileSync('ffmpeg', ['-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-i', '-', '-c:v', 'libwebp', '-q:v', '90', '-f', 'webp', '-'], { input: buf, maxBuffer: 1e8 });
const url = (b, W, H) => 'data:image/webp;base64,' + webp(b, W, H).toString('base64');
const map = v => Array.isArray(v) ? v.map(map) : used.indexOf(v);
const face = figure(BUST, RES), side = Math.max(face.w, face.h), bust = Buffer.alloc(side * side * 4);
for (let y = 0; y < face.h; y++) face.out.copy(bust, ((y + side - face.h) * side + ((side - face.w) >> 1)) * 4, y * face.w * 4, (y + 1) * face.w * 4);
const anim = Object.fromEntries(Object.entries(ANIM).map(([k, v]) => [k, map(v)]));
const hgt = frames[used.indexOf(ANIM.idle[0])].gy;
const out = `PACKS.bronze=${JSON.stringify({ img: url(atlas, w * cols, h * rows), w, h, cols, ax, ay, hgt, smooth: 1, snap: 1, step: 9, bob: 3, anim, bust: url(bust, side, side) })};`;
if (preview) fs.writeFileSync(path.join(preview, 'atlas-bronze.png'), execFileSync('ffmpeg', ['-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w * cols}x${h * rows}`, '-i', '-', '-f', 'image2pipe', '-c:v', 'png', '-'], { input: atlas, maxBuffer: 1e8 }));
const game = path.join(__dirname, '..', 'The Last Footman.html');
let s = fs.readFileSync(game, 'utf8');
const nl = s.includes('\r\n') ? '\r\n' : '\n', A = '// BRONZE SHEETS start', Z = '// BRONZE SHEETS end', block = A + nl + out + nl + Z;
if (s.includes(A)) s = s.slice(0, s.indexOf(A)) + block + s.slice(s.indexOf(Z) + Z.length);
else { const m = '// FOOTMAN SHEETS end', i = s.indexOf(m); if (i < 0) throw new Error('anchor'); s = s.slice(0, i + m.length) + nl + block + s.slice(i + m.length); }
fs.writeFileSync(game, s);
console.log(used.length, 'frames', w, h, 'hgt', hgt, 'kb', out.length >> 10);
