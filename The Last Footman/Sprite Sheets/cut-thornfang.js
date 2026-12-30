// Cuts the Thornfang sheet (Thornfang/thornfang-2.webp, a painted-in checkerboard backdrop) into ANIM.fang_fang in the game.
// Usage, from the game folder: node "Sprite Sheets/cut-thornfang.js" [previewDir]
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const preview = process.argv[2], W = 1536, H = 1024;
const load = f => execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(__dirname, 'Thornfang', f), '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1e8 });
const SHEETS = { a: load('thornfang-2.webp') };
// figures: left, top, right, bottom on the sheet, how much to enlarge (the sections are drawn at different sizes), mirrored if it faces right
const BOX = {
  i0: ['a', 880, 92, 990, 250, 1], i1: ['a', 993, 92, 1102, 250, 1],
  m0: ['a', 16, 470, 156, 595, 1.2], m1: ['a', 168, 470, 312, 595, 1.2], m2: ['a', 314, 470, 458, 595, 1.2], m3: ['a', 460, 470, 594, 595, 1.2],
  a0: ['a', 176, 276, 310, 428, 1], a1: ['a', 477, 650, 600, 794, 1.15], a2: ['a', 958, 650, 1106, 794, 1.15], a3: ['a', 316, 276, 446, 428, 1],
  h0: ['a', 752, 276, 866, 428, 1], h1: ['a', 882, 276, 990, 428, 1],
  f0: ['a', 1024, 884, 1108, 928, 2.2], f1: ['a', 933, 940, 1022, 988, 2.2], f2: ['a', 1022, 940, 1104, 988, 2.2],
  face: ['a', 1130, 416, 1332, 622, 1],
};
const ROWS = [['i0', 'i0', 'i1', 'i1'], ['m0', 'm1', 'm2', 'm3'], ['a0', 'a1', 'a2', 'a3'], ['h0', 'h1'], ['f0', 'f1', 'f2']];
// the checkerboard off: flood in from the edge through pale grey and white squares
function cut(name) {
  const [s, x0, y0, x1, y1, k] = BOX[name], img = SHEETS[s], w = x1 - x0, h = y1 - y0, n = w * h, out = Buffer.alloc(n * 4);
  for (let y = 0; y < h; y++) img.copy(out, y * w * 4, ((y0 + y) * W + x0) * 4, ((y0 + y) * W + x1) * 4);
  const pale = i => { const r = out[i * 4], g = out[i * 4 + 1], b = out[i * 4 + 2]; return Math.min(r, g, b) > 172 && Math.max(r, g, b) - Math.min(r, g, b) < 30; };
  const bg = new Uint8Array(n), q = [], seed = i => { if (!bg[i] && pale(i)) { bg[i] = 1; q.push(i); } };
  const near = i => { const x = i % w; return [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w].filter(j => j >= 0 && j < n); };
  if (name !== 'face') for (let i = 0; i < n; i++) if (i % w === 0 || i % w === w - 1 || i < w || i >= n - w) seed(i);
  for (let j = 0; j < q.length; j++) near(q[j]).forEach(seed);
  // squares of the board closed in by the tail, an arm or the legs
  const seen = new Uint8Array(n);
  if (name !== 'face') for (let i = 0; i < n; i++) if (!bg[i] && !seen[i] && pale(i)) { const c = [i]; seen[i] = 1; for (let j = 0; j < c.length; j++) for (const m of near(c[j])) if (!seen[m] && !bg[m] && pale(m)) { seen[m] = 1; c.push(m); } if (c.length > 20) c.forEach(m => bg[m] = 1); }
  for (let i = 0; i < n; i++) {
    const o = i * 4; out[o + 3] = bg[i] ? 0 : 255;
    // soften the rim left between the figure and the board
    if (!bg[i] && name !== 'face') { const lo = Math.min(out[o], out[o + 1], out[o + 2]); if (lo > 130 && near(i).some(j => bg[j])) out[o + 3] = Math.max(0, Math.min(255, (215 - lo) * 3)); }
  }
  // drop bits of neighbouring figures and stray shadow
  if (name !== 'face') { const done = new Uint8Array(n), groups = [];
    for (let i = 0; i < n; i++) if (out[i * 4 + 3] > 30 && !done[i]) { const c = [i]; done[i] = 1; let edge = false; for (let j = 0; j < c.length; j++) { const a = c[j], x = a % w; if (x < 2 || x > w - 3 || a < 2 * w || a > n - 2 * w) edge = true; for (const m of near(a)) if (!done[m] && out[m * 4 + 3] > 30) { done[m] = 1; c.push(m); } } groups.push({ c, edge }); }
    const big = Math.max(...groups.map(g => g.c.length)); for (const g of groups) if (g.c.length < big * .01 || (g.edge && g.c.length < big * .25)) g.c.forEach(j => out[j * 4 + 3] = 0); }
  // where he stands: the dark body, not the bright slash
  let l = w, r = 0, t = h, feet = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; if (out[o + 3] < 200 || out[o] + out[o + 1] + out[o + 2] > 300) continue; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); feet = Math.max(feet, y); }
  const png = execFileSync('ffmpeg', ['-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-i', '-', '-vf', `scale=${Math.round(w * k)}:${Math.round(h * k)}:flags=lanczos`, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { input: out, maxBuffer: 1e8 });
  return { w: Math.round(w * k), h: Math.round(h * k), px: png, mid: Math.round((l + r) / 2 * k), feet: Math.round((feet + 1) * k), bodyW: Math.round((r - l + 1) * k), bodyH: Math.round((feet - t + 1) * k), l: Math.round(l * k), t: Math.round(t * k) };
}

const frames = {}; for (const r of ROWS) for (const k of r) frames[k] = cut(k);
const all = Object.values(frames);
// 4 sheet pixels to one game unit, like a treant cell
const U = 4, half = Math.max(...all.map(f => Math.max(f.mid, f.w - f.mid))), up = Math.max(...all.map(f => f.feet)), down = Math.max(...all.map(f => f.h - f.feet));
const cw = Math.ceil((half * 2 + 8) / U), ch = Math.ceil((up + down + 6) / U), CW = cw * U, CH = ch * U, cols = 4;
const atlas = Buffer.alloc(CW * cols * CH * ROWS.length * 4);
ROWS.forEach((row, r) => row.forEach((k, c) => {
  const f = frames[k], ox = c * CW + (CW >> 1) - f.mid, oy = r * CH + CH - down - f.feet;
  for (let y = 0; y < f.h; y++) f.px.copy(atlas, ((oy + y) * CW * cols + ox) * 4, y * f.w * 4, (y + 1) * f.w * 4);
}));
const raw = ['-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${CW * cols}x${CH * ROWS.length}`, '-i', '-'];
const webp = execFileSync('ffmpeg', [...raw, '-c:v', 'libwebp', '-quality', '86', '-f', 'webp', '-'], { input: atlas, maxBuffer: 1e8 });
if (preview) fs.writeFileSync(path.join(preview, 'atlas-fang.png'), execFileSync('ffmpeg', [...raw, '-f', 'lavfi', '-i', `color=0x506078:s=${CW * cols}x${CH * ROWS.length}`, '-filter_complex', '[1][0]overlay', '-frames:v', '1', '-f', 'image2pipe', '-c:v', 'png', '-'], { input: atlas, maxBuffer: 1e8 }));

// the sheet's icon close-up is his portrait
const face = cut('face');
const faceUri = 'data:image/png;base64,' + execFileSync('ffmpeg', ['-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${face.w}x${face.h}`, '-i', '-', '-f', 'image2pipe', '-c:v', 'png', '-'], { input: face.px, maxBuffer: 1e8 }).toString('base64');

const stand = frames.i0, entry = { src: 'data:image/webp;base64,' + webp.toString('base64'), cw, ch, w: Math.round(stand.bodyW / U), h: Math.round(stand.bodyH / U), n: ROWS.map(r => r.length), painted: down / U, face: faceUri };
const file = path.join(__dirname, '..', 'The Last Footman.html'), lines = fs.readFileSync(file, 'utf8').split('\n').filter(l => !l.startsWith('ANIM.fang='));
const at = lines.findIndex(l => l.startsWith('for(const n in ANIM){const i=new Image()'));
if (at < 0) throw new Error('ANIM loader not found');
lines.splice(at, 0, 'ANIM.fang=' + JSON.stringify(entry) + ';');
fs.writeFileSync(file, lines.join('\n'));
console.log('cell', cw, ch, 'body', entry.w, entry.h, 'feet gap', entry.painted, 'webp', webp.length);
