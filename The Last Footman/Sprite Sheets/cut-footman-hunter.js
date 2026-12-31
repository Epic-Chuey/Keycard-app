// Cuts the Night Hunter sheet (Footman/footman-hunter-sheet.png, pictures in grey cells) into PACKS.hunter.
// Usage, from the game folder: node "Sprite Sheets/cut-footman-hunter.js" [previewDir]
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const preview = process.argv[2], W = 1024;
const img = execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(__dirname, 'Footman', 'footman-hunter-sheet.png'), '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1e8 });
// a name is a row letter and a cell number: rows are [top, bottom] of their cells, cells are 98px apart
const ROWS = { i: [97, 186], w: [191, 277], r: [282, 366], j: [370, 455], a: [459, 540], b: [545, 627], c: [631, 712], d: [717, 797], h: [717, 797], k: [802, 879], v: [915, 1001] };
const X0 = { h: 613, v: 515 };
const rgb = (x, y) => { const i = (y * W + x) * 4; return [img[i], img[i + 1], img[i + 2]]; };
const far = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
function figure(name) {
  // cells start exactly at the row's top; hair and raised swords poke out above it
  const row = name[0], n = +name.slice(1), x0 = (X0[row] || 123) + n * 98 + 2, x1 = x0 + 88;
  // the rows are not evenly spaced: find where this cell's grey really starts and ends
  const grey = y => rgb(x0, y).reduce((a, v) => a + v) > 180;
  let top = ROWS[row][0] - 5, end = ROWS[row][1] + 4; while (!(grey(top) && grey(top + 1) && grey(top + 2))) top++; while (!(grey(end) && grey(end - 1) && grey(end - 2))) end--;
  top++; // the first grey row is half frame
  const y1 = end + 1;
  const sword = (row === 'v' && n > 1) || row === 'b', y0 = row === 'v' && n > 1 ? 856 : sword ? top - 7 : top - 5, w = x1 - x0, h = y1 - y0, t = top - y0;
  const bg = new Uint8Array(w * h), q = [], paper = (i, lim) => far(rgb(x0 + i % w, y0 + (i / w | 0)), rgb(x0, Math.max(top + 1, y0 + (i / w | 0)))) < lim;
  if (row === 'v' && n > 1) return raised(x0, w, y0, h, top);
  const seed = i => { if (!bg[i]) { bg[i] = 1; q.push(i); } };
  for (let i = t * w; i < w * h; i++) { if (i % w === 0 || i % w === w - 1 || i >= w * (h - 1)) seed(i); else if (i < (t + 1) * w && paper(i, 24)) seed(i); }
  for (let k = 0; k < q.length; k++) { const c = q[k], x = c % w; for (const j of [x ? c - 1 : -1, x < w - 1 ? c + 1 : -1, c - w, c + w]) if (j >= t * w && j < w * h && !bg[j] && paper(j, 42)) seed(j); }
  { const seen = new Uint8Array(w * h); for (let i = t * w; i < w * h; i++) if (!bg[i] && !seen[i] && paper(i, 20)) { const c = [i]; seen[i] = 1; for (let k = 0; k < c.length; k++) { const p = c[k], x = p % w; for (const j of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) if (j >= t * w && j < w * h && !bg[j] && !seen[j] && paper(j, 20)) { seen[j] = 1; c.push(j); } } if (c.length >= 14) c.forEach(j => bg[j] = 1); } } // gaps closed in by an arm or the blade
  const wide = new Uint8Array(w); for (let x = 0, a = 0; x <= w; x++) if (x === w || bg[t * w + x]) { if (x - a > 34) wide.fill(1, a, x); a = x + 1; }
  // above the cell, carry the head on up, narrowing a pixel a row; keep a raised sword by its colour
  for (let y = t - 1; y >= 0; y--) for (let x = 0; x < w; x++) { const k = t - y; let keep = k <= 5 && row !== 'a'; // the thrust row's hair ends inside its cells: carrying it up drew a point on his head
    for (let d = -k; keep && d <= k; d++) if (x + d < 0 || x + d >= w || bg[t * w + x + d] || wide[x + d]) keep = false;
    if (sword) { const [r, g, b] = rgb(x0 + x, y0 + y); keep = r + g + b > 135 || (r - b > 18 && r > 40) || (row === 'v' && keep); }
    if (!keep) bg[y * w + x] = 1; }
  // the sheet's rules and box edges are flat strips, one or two pixels thick
  { const cut = []; for (let y = 0; y < h; y++) for (let x = 0, a = 0; x <= w; x++) { const i = y * w + x; const thin = x < w && !bg[i] && (y < 2 || bg[i - 2 * w] || bg[i - w]) && (y > h - 3 || bg[i + 2 * w] || bg[i + w]);
      if (!thin) { if (x - a >= 7) for (let X = a; X < x; X++) { const p = rgb(x0 + X, y0 + y); if (p[0] + p[1] + p[2] < 270 && p[0] - p[2] < 14) cut.push(y * w + X); } a = x + 1; } } cut.forEach(i => bg[i] = 1); }
  { const cut = []; for (let y = 0; y < h; y++) for (let x = 0, a = 0; x <= w; x++) { let ok = x < w && !bg[y * w + x]; if (ok) { const p = rgb(x0 + x, y0 + y); let n = 1; for (let u = y - 1; u >= 0 && !bg[u * w + x] && n < 7; u--) n++; for (let d = y + 1; d < h && !bg[d * w + x] && n < 7; d++) n++; ok = n < 6 && p[2] > p[0] + 6 && p[0] + p[1] + p[2] > 120 && p[0] + p[1] + p[2] < 300; } if (!ok) { if (x - a >= 8) for (let X = a; X < x; X++) cut.push(y * w + X); a = x + 1; } } cut.forEach(i => bg[i] = 1); }
  // drop specks and stray lines left by the cells
  { const seen = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) if (!bg[i] && !seen[i]) { const c = [i]; seen[i] = 1; for (let k = 0; k < c.length; k++) { const x = c[k] % w, y = c[k] / w | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy, j = Y * w + X; if (X >= 0 && X < w && Y >= 0 && Y < h && !bg[j] && !seen[j]) { seen[j] = 1; c.push(j); } } }
    const ys = c.map(j => j / w | 0); if (c.length < (name === 'i2' ? 300 : 45) || Math.max(...ys) - Math.min(...ys) < 3) c.forEach(j => bg[j] = 1); } }
  const out = Buffer.alloc(w * h * 4), xs = [];
  let gy = 0, hy = h;
  for (let y = 0; y < h; y++) { let c = 0; for (let x = 0; x < w; x++) { if (bg[y * w + x]) continue; const p = rgb(x0 + x, y0 + y), o = (y * w + x) * 4; out[o] = p[0]; out[o + 1] = p[1]; out[o + 2] = p[2]; out[o + 3] = 255; c++; if (p[0] + p[1] + p[2] < 260) xs.push(x); } if (c > 2) { gy = y; if (y < hy) hy = y; } }
  xs.sort((a, b) => a - b);
  return { w, h, out, fx: xs[xs.length >> 1], gy: gy + 1, top: hy };
}
function raised(x0, w, y0, h, top) {
  const page = rgb(x0, 880), bg = new Uint8Array(w * h), q = [];
  const paper = i => { const x = x0 + i % w, y = y0 + (i / w | 0), p = rgb(x, y); if (y >= top + 1) return far(p, rgb(x0, y)) < 42;
    // near the head the page is kept tight, or the dark hair goes with it; higher up, the empty cells above count as page too
    return y >= top - 7 ? far(p, page) < 11 || far(p, rgb(x0, y)) < 16 : far(p, page) < 30 || far(p, rgb(720, 866)) < 26 || far(p, rgb(720, 877)) < 26; };
  const seed = i => { if (!bg[i] && paper(i)) { bg[i] = 1; q.push(i); } };
  for (let i = 0; i < w * h; i++) if (i % w === 0 || i % w === w - 1 || i < w || i >= w * (h - 1)) seed(i);
  for (let k = 0; k < q.length; k++) { const c = q[k], x = c % w; for (const j of [x ? c - 1 : -1, x < w - 1 ? c + 1 : -1, c - w, c + w]) if (j >= 0 && j < w * h) seed(j); }
  { const seen = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) if (!bg[i] && !seen[i]) { const c = [i]; seen[i] = 1; for (let k = 0; k < c.length; k++) { const x = c[k] % w, y = c[k] / w | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy, j = Y * w + X; if (X >= 0 && X < w && Y >= 0 && Y < h && !bg[j] && !seen[j]) { seen[j] = 1; c.push(j); } } } if (c.length < 60) c.forEach(j => bg[j] = 1); } }
  for (const d of [2, 1]) { const cut = []; for (let y = Math.max(3, top - y0 - 12); y < top - y0 + 10; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (bg[i] || !bg[i - d * w] || !bg[i + d * w]) continue; const p = rgb(x0 + x, y0 + y); if (Math.max(...p) - Math.min(...p) < 40) cut.push(i); } cut.forEach(i => bg[i] = 1); }
  { const flat = i => !bg[i] && far(rgb(x0 + i % w, y0 + (i / w | 0)), rgb(x0, top + 2)) < 20, seen = new Uint8Array(w * h); for (let i = (top - y0) * w; i < (top - y0 + 30) * w; i++) if (!seen[i] && flat(i)) { const c = [i]; seen[i] = 1; for (let k = 0; k < c.length; k++) { const p = c[k], x = p % w; for (const j of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) if (j >= 0 && j < w * h && !seen[j] && flat(j)) { seen[j] = 1; c.push(j); } } if (c.length >= 14) c.forEach(j => bg[j] = 1); } }
  const out = Buffer.alloc(w * h * 4), xs = []; let gy = 0, hy = h;
  for (let y = 0; y < h; y++) { let c = 0; for (let x = 0; x < w; x++) { if (bg[y * w + x]) continue; const p = rgb(x0 + x, y0 + y), o = (y * w + x) * 4; out[o] = p[0]; out[o + 1] = p[1]; out[o + 2] = p[2]; out[o + 3] = 255; c++; if (y0 + y > top + 40 && p[0] + p[1] + p[2] < 260) xs.push(x); } if (c > 2) { gy = y; if (y < hy) hy = y; } }
  xs.sort((a, b) => a - b);
  return { w, h, out, fx: xs[xs.length >> 1], gy: gy + 1, top: hy };
}
const list = s => s.split(' '), L = (a, b) => [list(a), list(b)];
// only frames with the blade drawn: i1, w0, w4, b6 and c2 on the sheet have none, and the sword would blink out
const ANIM = { idle: list('i3 i2 i3 i4'), stance: list('i3 i2 i3 i4'), walk: list('w1 w2 w3 w6'), run: list('r0 r1 r2 r3 r4 r5 r7 r8'), charge: 'r6', hit: 'h0', down: list('h1 k0 k1 k2 k3 k4 k5'), win: list('v4'),
  attack: L('a0 a1 a2', 'a3 a3 a3 a4'), attack2: L('b0 b1 b2 b3 b4', 'b5 b5 c0'), attack3: L('c0 j3', 'c1 c3 c4 c4 c5 c6'), skill: L('b0 b3 b4', 'b5 b5 c0'), leap: L('j1 j3', 'j4 j4 j5'), dash: L('d0 d1', 'd2 d3'), spin: L('b3', 'b5'), rise: L('j5 j5 c0 a0', 'a5 w5 v3 v3 v3'), ult: L('v2 v3', 'c1 c4'),
  fidget: list('i2 i3 i4'), tired: 'h2', block: list('j0 j5'), rage: list('v2 v3'), drink: 'i3' };
const used = [...new Set(Object.values(ANIM).flat(2))], frames = used.map(figure);
const ax = Math.max(...frames.map(f => f.fx)) + 1, ay = Math.max(...frames.map(f => f.gy)) + 1;
const w = ax + Math.max(...frames.map(f => f.w - f.fx)) + 1, h = ay + Math.max(...frames.map(f => f.h - f.gy)) + 1, cols = 8, rows = Math.ceil(frames.length / cols);
const atlas = Buffer.alloc(w * cols * h * rows * 4);
frames.forEach((f, n) => { for (let y = 0; y < f.h; y++) { const Y = (n / cols | 0) * h + ay - f.gy + y; if (Y >= 0 && Y < h * rows) f.out.copy(atlas, (Y * w * cols + (n % cols) * w + ax - f.fx) * 4, y * f.w * 4, (y + 1) * f.w * 4); } });
const png = (b, x, y) => execFileSync('ffmpeg', ['-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${x}x${y}`, '-i', '-', '-f', 'image2pipe', '-c:v', 'png', '-'], { input: b, maxBuffer: 1e8 });
// portrait: head and shoulders of the standing figure
const stand = frames[0], side = 34, bust = Buffer.alloc(side * side * 4);
{ let sx = 0, c = 0; for (let y = stand.top; y < stand.top + 14; y++) for (let x = 0; x < stand.w; x++) if (stand.out[(y * stand.w + x) * 4 + 3]) { sx += x; c++; }
  const bx = Math.round(sx / c) - side / 2, by = stand.top - 3;
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) { const X = bx + x, Y = by + y; if (X >= 0 && X < stand.w && Y >= 0 && Y < stand.h) stand.out.copy(bust, (y * side + x) * 4, (Y * stand.w + X) * 4, (Y * stand.w + X) * 4 + 4); } }
const at = k => used.indexOf(k), map = v => Array.isArray(v) ? v.map(map) : at(v);
const anim = Object.fromEntries(Object.entries(ANIM).map(([k, v]) => [k, map(v)]));
const url = (b, x, y) => 'data:image/png;base64,' + png(b, x, y).toString('base64');
const out = `PACKS.hunter=${JSON.stringify({ img: url(atlas, w * cols, h * rows), w, h, cols, ax, ay, hgt: stand.gy - stand.top, smooth: 1, snap: 0, thrust: 1, step: 9, calm: 1, anim, bust: url(bust, side, side) })};`;
if (preview) fs.writeFileSync(path.join(preview, 'atlas-hunter.png'), execFileSync('ffmpeg', ['-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w * cols}x${h * rows}`, '-i', '-', '-f', 'lavfi', '-i', `color=0x60a060:s=${w * cols}x${h * rows}`, '-filter_complex', '[1][0]overlay,scale=iw*2:ih*2:flags=neighbor', '-frames:v', '1', '-f', 'image2pipe', '-c:v', 'png', '-'], { input: atlas, maxBuffer: 1e8 }));
const game = path.join(__dirname, '..', 'The Last Footman.html');
let s = fs.readFileSync(game, 'utf8');
const nl = s.includes('\r\n') ? '\r\n' : '\n', A = '// HUNTER SHEET start', Z = '// HUNTER SHEET end', block = A + nl + out + nl + Z;
if (s.includes(A)) s = s.slice(0, s.indexOf(A)) + block + s.slice(s.indexOf(Z) + Z.length);
else { const m = '// TOP SHEETS end', i = s.indexOf(m); if (i < 0) throw new Error('anchor'); s = s.slice(0, i + m.length) + nl + block + s.slice(i + m.length); }
fs.writeFileSync(game, s);
console.log(used.length, 'frames', w, h, 'hgt', stand.gy - stand.top, 'kb', out.length >> 10);
