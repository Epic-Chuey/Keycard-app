// Cuts the Nightwarden sheet (Nightwarden/nightwarden-3.jpg, dark flat backdrop) into PACKS.warden.
// Usage, from the game folder: node "Sprite Sheets/cut-nightwarden.js" [previewDir]
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const preview = process.argv[2], W = 1248, H = 832;
const img = execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(__dirname, 'Nightwarden', 'nightwarden-3.jpg'), '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1e8 });
const px = (x, y, c) => img[(y * W + x) * 4 + c], lum = (x, y) => (px(x, y, 0) + px(x, y, 1) + px(x, y, 2)) / 3;
// figures: left, top, right, bottom on the sheet (read by eye)
const BOX = {
  i0: [248, 8, 436, 194], i1: [442, 8, 634, 194], i2: [642, 8, 832, 194], i3: [846, 8, 1038, 194],
  m0: [68, 222, 260, 349], m1: [258, 210, 444, 349], m2: [472, 199, 638, 349], m3: [646, 208, 838, 349], m4: [856, 199, 1018, 349], m5: [1032, 234, 1216, 349],
  a0: [95, 357, 252, 506], a1: [260, 353, 445, 506], a2: [450, 353, 648, 506], a3: [648, 353, 848, 506], a4: [852, 353, 1032, 506], a5: [1018, 353, 1218, 506],
  k: [250, 692, 462, 822],
};
const GRAIN = +process.env.GRAIN || 7, STEP = +process.env.STEP || 5;
function figure(name) {
  const [x0, y0, x1, y1] = BOX[name], w = x1 - x0, h = y1 - y0;
  // backdrop: grey, smooth, and reachable from the edge of the box without crossing an outline
  const smooth = (x, y) => { let m = 0; const l = lum(x, y); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) m = Math.max(m, Math.abs(lum(Math.min(W - 1, Math.max(0, x + dx)), Math.min(H - 1, Math.max(0, y + dy))) - l)); return m <= GRAIN; };
  const grey = (x, y) => { const r = px(x, y, 0), g = px(x, y, 1), b = px(x, y, 2), l = (r + g + b) / 3; return Math.max(r, g, b) - Math.min(r, g, b) < 14 && l > 16 && l < 96; };
  const bg = new Uint8Array(w * h), q = [];
  const seed = i => { if (!bg[i]) { bg[i] = 1; q.push(i); } };
  for (let i = 0; i < w * h; i++) if ((i % w === 0 || i % w === w - 1 || i < w || i >= w * (h - 1)) && grey(x0 + i % w, y0 + (i / w | 0))) seed(i);
  for (let k = 0; k < q.length; k++) { const c = q[k], x = c % w, y = c / w | 0; for (const j of [x ? c - 1 : -1, x < w - 1 ? c + 1 : -1, c - w, c + w]) if (j >= 0 && j < w * h && !bg[j]) { const X = x0 + j % w, Y = y0 + (j / w | 0); if (grey(X, Y) && smooth(X, Y) && Math.abs(lum(X, Y) - lum(x0 + x, y0 + y)) <= STEP) seed(j); } }
  // pockets of backdrop closed in by the legs, an arm or the cloak: the lit floor behind him is paler than his clothes
  { const seen = new Uint8Array(w * h), open = i => { const X = x0 + i % w, Y = y0 + (i / w | 0); return !bg[i] && grey(X, Y) && smooth(X, Y) && lum(X, Y) > 33; };
    for (let i = 0; i < w * h; i++) if (!seen[i] && open(i)) { const c = [i]; seen[i] = 1; for (let k = 0; k < c.length; k++) { const j0 = c[k], x = j0 % w; for (const j of [x ? j0 - 1 : -1, x < w - 1 ? j0 + 1 : -1, j0 - w, j0 + w]) if (j >= 0 && j < w * h && !seen[j] && open(j)) { seen[j] = 1; c.push(j); } } if (c.length >= 40) c.forEach(j => bg[j] = 1); } }
  // the sheet's own lettering behind the kneeling figure
  if (name === 'k') for (let y = 0; y < 768 - y0; y++) for (let x = 0; x < 292 - x0; x++) bg[y * w + x] = 1;
  // take the one-pixel fringe the smoothness test leaves behind
  for (let pass = 0; pass < 4; pass++) { const add = []; for (let i = 0; i < w * h; i++) if (!bg[i] && grey(x0 + i % w, y0 + (i / w | 0)) && lum(x0 + i % w, y0 + (i / w | 0)) > 30) { const x = i % w; let n = 0; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < w * h && bg[j]) n++; if (n >= (pass < 2 ? 1 : 2)) add.push(i); } add.forEach(i => bg[i] = 1); }
  // keep the figure and what belongs to it; drop loose specks and neighbours poking into the box
  { const seen = new Uint8Array(w * h), groups = []; for (let i = 0; i < w * h; i++) if (!bg[i] && !seen[i]) { const c = [i]; seen[i] = 1; for (let k = 0; k < c.length; k++) { const x = c[k] % w, y = c[k] / w | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy, j = Y * w + X; if (X >= 0 && X < w && Y >= 0 && Y < h && !bg[j] && !seen[j]) { seen[j] = 1; c.push(j); } } } groups.push(c); }
    const big = Math.max(...groups.map(g => g.length)); for (const g of groups) if (g.length < big * .04) g.forEach(j => bg[j] = 1); }
  // flipped left to right: the sheet faces left, heroes face right
  const out = Buffer.alloc(w * h * 4), legs = []; let gy = 0, top = h;
  for (let y = 0; y < h; y++) { let c = 0; for (let x = 0; x < w; x++) { if (bg[y * w + x]) continue; const o = (y * w + (w - 1 - x)) * 4; out[o] = px(x0 + x, y0 + y, 0); out[o + 1] = px(x0 + x, y0 + y, 1); out[o + 2] = px(x0 + x, y0 + y, 2); out[o + 3] = 255; c++; } if (c > 2) { gy = y; if (y < top) top = y; } }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; if (out[o + 3] !== 255) continue; let n = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || X >= w || Y < 0 || Y >= h || !out[(Y * w + X) * 4 + 3]) n++; } if (n) out[o + 3] = n > 1 ? 120 : 190; }
  // stand him by his boots, not by cloak or blade
  for (let y = gy - 14; y <= gy; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; if (out[o + 3] && out[o] + out[o + 1] + out[o + 2] < 170) legs.push(x); }
  legs.sort((a, b) => a - b);
  return { w, h, out, fx: legs.length ? legs[legs.length >> 1] : w >> 1, gy: gy + 1, top };
}
const list = s => s.split(' '), L = (a, b) => [list(a), list(b)];
const ANIM = { idle: list('i0 i1 i2 i3'), stance: list('i0 i1 i2 i3'), walk: list('m1 m2 m3 m2'), run: list('m0 m1 m2 m3'), charge: 'm3', hit: 'm5', down: list('m5 k'), win: list('a4 a5'),
  attack: L('a0', 'a2 a3'), attack2: L('a4', 'a2 a3'), attack3: L('a0 a1', 'a5 a3'), skill: L('a1', 'a2 a3'), leap: L('m2 m3', 'm4 m5'), dash: L('m1', 'm3'), spin: L('a2', 'a3'), ult: L('a1 a5', 'a2 a3'),
  fidget: list('i1 i2 i3'), tired: 'm5', block: list('a4 a5'), rage: list('a1 a5'), drink: 'i0' };
const used = [...new Set(Object.values(ANIM).flat(2))], frames = used.map(figure);
const ax = Math.max(...frames.map(f => f.fx)) + 1, ay = Math.max(...frames.map(f => f.gy)) + 1;
const w = ax + Math.max(...frames.map(f => f.w - f.fx)) + 1, h = ay + Math.max(...frames.map(f => f.h - f.gy)) + 1, cols = 5, rows = Math.ceil(frames.length / cols);
const atlas = Buffer.alloc(w * cols * h * rows * 4);
frames.forEach((f, n) => { for (let y = 0; y < f.h; y++) { const Y = (n / cols | 0) * h + ay - f.gy + y; if (Y >= (n / cols | 0) * h && Y < ((n / cols | 0) + 1) * h) f.out.copy(atlas, (Y * w * cols + (n % cols) * w + ax - f.fx) * 4, y * f.w * 4, (y + 1) * f.w * 4); } });
const png = (b, x, y) => execFileSync('ffmpeg', ['-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${x}x${y}`, '-i', '-', '-f', 'image2pipe', '-c:v', 'png', '-'], { input: b, maxBuffer: 1e8 });
if (preview) fs.writeFileSync(path.join(preview, 'atlas-warden.png'), execFileSync('ffmpeg', ['-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w * cols}x${h * rows}`, '-i', '-', '-f', 'lavfi', '-i', `color=0x60a060:s=${w * cols}x${h * rows}`, '-filter_complex', '[1][0]overlay', '-frames:v', '1', '-f', 'image2pipe', '-c:v', 'png', '-'], { input: atlas, maxBuffer: 1e8 }));
console.log(used.length, 'frames', w, h, w * cols, h * rows);

// Portraits: the sheets' own close-ups, cropped only. calm = sheet 3; focus, resolve, vigil = sheet 2's three.
const face = (file, x, y, w, h) => 'data:image/jpeg;base64,' + execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(__dirname, 'Nightwarden', file), '-vf', `crop=${w}:${h}:${x}:${y},hflip,scale=208:192:flags=lanczos`, '-q:v', '3', '-f', 'image2pipe', '-c:v', 'mjpeg', '-'], { maxBuffer: 1e8 }).toString('base64');
const faces = { calm: face('nightwarden-3.jpg', 505, 683, 117, 108), focus: face('nightwarden-2.jpg', 364, 622, 124, 114), resolve: face('nightwarden-2.jpg', 520, 622, 124, 114), vigil: face('nightwarden-2.jpg', 674, 622, 124, 114) };

const stand = frames[0], at = k => used.indexOf(k), map = v => Array.isArray(v) ? v.map(map) : at(v);
const anim = Object.fromEntries(Object.entries(ANIM).map(([k, v]) => [k, map(v)]));
const out = `PACKS.warden=${JSON.stringify({ img: 'data:image/png;base64,' + png(atlas, w * cols, h * rows).toString('base64'), w, h, cols, ax, ay, hgt: stand.gy - stand.top, smooth: 1, snap: 1, thrust: 1, step: 9, tumble: 1, anim, bust: faces.calm, faces })};`;
const game = path.join(__dirname, '..', 'The Last Footman.html');
let s = fs.readFileSync(game, 'utf8');
const nl = s.includes('\r\n') ? '\r\n' : '\n', A = '// WARDEN SHEET start', Z = '// WARDEN SHEET end', block = A + nl + out + nl + Z;
if (s.includes(A)) s = s.slice(0, s.indexOf(A)) + block + s.slice(s.indexOf(Z) + Z.length);
else { const m = '// HUNTER SHEET end', i = s.indexOf(m); if (i < 0) throw new Error('anchor'); s = s.slice(0, i + m.length) + nl + block + s.slice(i + m.length); }
fs.writeFileSync(game, s);
console.log('hgt', stand.gy - stand.top, 'kb', out.length >> 10);
