// Cuts the Mosslord sheets (Mosslord/mosslord-1.jpg and -3.jpg, white backdrop) into ANIM.moss in the game.
// Usage, from the game folder: node "Sprite Sheets/cut-mosslord.js" [previewDir]
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const preview = process.argv[2], W = 1248, H = 832;
const load = f => execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(__dirname, 'Mosslord', f), '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1e8 });
const SHEETS = { a: load('mosslord-1.jpg'), c: load('mosslord-3.jpg') };
// sheet 3 is drawn smaller than sheet 1
const SCALE = { a: 1, c: 1.25 };
// figures: sheet, left, top, right, bottom (read by eye)
const BOX = {
  i0: ['a', 28, 4, 240, 152], i1: ['a', 255, 4, 482, 152], i2: ['a', 505, 4, 728, 152], i3: ['a', 758, 4, 978, 152],
  m0: ['c', 62, 308, 195, 418], m1: ['c', 222, 308, 365, 418], m2: ['c', 390, 308, 532, 418], m3: ['c', 562, 306, 712, 420],
  a0: ['a', 36, 500, 222, 648], a1: ['a', 556, 498, 718, 642], a2: ['a', 282, 490, 472, 650], a3: ['a', 510, 652, 700, 822],
  h0: ['a', 805, 498, 978, 642], h1: ['a', 34, 660, 222, 815],
  f0: ['c', 250, 698, 400, 812], f1: ['c', 760, 696, 915, 815], f2: ['a', 260, 690, 470, 812],
  face: ['a', 1030, 628, 1218, 822],
};
const ROWS = [['i0', 'i1', 'i2', 'i3'], ['m0', 'm1', 'm2', 'm3'], ['a0', 'a1', 'a2', 'a3'], ['h0', 'h1'], ['f0', 'f1', 'f2']];

// white backdrop off: flood in from the edge through pale pixels, then un-mix the white so the flames stay see-through
function cut(name) {
  const [s, x0, y0, x1, y1] = BOX[name], img = SHEETS[s], w = x1 - x0, h = y1 - y0, n = w * h, out = Buffer.alloc(n * 4);
  for (let y = 0; y < h; y++) img.copy(out, y * w * 4, ((y0 + y) * W + x0) * 4, ((y0 + y) * W + x1) * 4);
  const min = i => Math.min(out[i * 4], out[i * 4 + 1], out[i * 4 + 2]);
  // backdrop and flame: near white, or a light green
  const pale = i => min(i) > 232 || (out[i * 4 + 1] > 150 && out[i * 4 + 1] >= out[i * 4] && min(i) > 90);
  const bg = new Uint8Array(n), q = [], seed = i => { if (!bg[i] && pale(i)) { bg[i] = 1; q.push(i); } };
  const near = i => { const x = i % w; return [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w].filter(j => j >= 0 && j < n); };
  for (let i = 0; i < n; i++) if (i % w === 0 || i % w === w - 1 || i < w || i >= n - w) seed(i);
  for (let k = 0; k < q.length; k++) near(q[k]).forEach(seed);
  // pockets of white closed in by an arm or a leg
  const seen = new Uint8Array(n);
  for (let i = 0; i < n; i++) if (!bg[i] && !seen[i] && min(i) > 238) {
    const c = [i]; seen[i] = 1; for (let k = 0; k < c.length; k++) for (const j of near(c[k])) if (!seen[j] && !bg[j] && min(j) > 238) { seen[j] = 1; c.push(j); }
    // between the antlers even a tiny fleck of white is backdrop; lower down it may be a fang
    if (c.length > (c[0] / w < h * .3 ? 2 : 24)) c.forEach(j => bg[j] = 1);
  }
  for (let i = 0; i < n; i++) {
    const o = i * 4; out[o + 3] = 255;
    // the one-pixel fringe round the outline fades too
    const fringe = !bg[i] && min(i) > 150 && near(i).some(j => bg[j]);
    if (!bg[i] && !fringe) continue;
    const a = Math.min(1, (255 - min(i)) / 190);
    if (a < .06) { out[o + 3] = 0; continue; }
    for (let c = 0; c < 3; c++) out[o + c] = Math.max(0, Math.min(255, Math.round((out[o + c] - 255 * (1 - a)) / a)));
    out[o + 3] = Math.round(a * 255);
  }
  // drop bits of neighbouring figures: loose pieces that touch the box edge
  { const done = new Uint8Array(n); const groups = [];
    for (let i = 0; i < n; i++) if (out[i * 4 + 3] > 30 && !done[i]) { const c = [i]; done[i] = 1; let edge = false; for (let k = 0; k < c.length; k++) { const j0 = c[k], x = j0 % w; if (x < 2 || x > w - 3 || j0 < 2 * w || j0 > n - 2 * w) edge = true; for (const j of near(j0)) if (!done[j] && out[j * 4 + 3] > 30) { done[j] = 1; c.push(j); } } groups.push({ c, edge }); }
    const big = Math.max(...groups.map(g => g.c.length)); for (const g of groups) if (g.c.length < big * .004 || (g.edge && g.c.length < big * .2)) g.c.forEach(j => out[j * 4 + 3] = 0); }
  // where he stands: the dark body, not the flames
  let l = w, r = 0, t = h, b = 0, feet = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; if (out[o + 3] < 200 || out[o + 1] > 190) continue; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); feet = Math.max(feet, y); }
  const k = SCALE[s], png = execFileSync('ffmpeg', ['-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-i', '-', '-vf', `scale=${Math.round(w * k)}:${Math.round(h * k)}:flags=lanczos`, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { input: out, maxBuffer: 1e8 });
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
if (preview) fs.writeFileSync(path.join(preview, 'atlas-moss.png'), execFileSync('ffmpeg', [...raw, '-f', 'lavfi', '-i', `color=0x506078:s=${CW * cols}x${CH * ROWS.length}`, '-filter_complex', '[1][0]overlay', '-frames:v', '1', '-f', 'image2pipe', '-c:v', 'png', '-'], { input: atlas, maxBuffer: 1e8 }));

// the big grinning close-up is his portrait
const face = cut('face'), fz = Math.min(face.w, face.h) - 20;
const faceUri = 'data:image/png;base64,' + execFileSync('ffmpeg', ['-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${face.w}x${face.h}`, '-i', '-', '-vf', `crop=${fz}:${fz}:${Math.max(0, Math.min(face.w - fz, face.mid - (fz >> 1)))}:${Math.max(0, face.t - 4)}`, '-f', 'image2pipe', '-c:v', 'png', '-'], { input: face.px, maxBuffer: 1e8 }).toString('base64');

const stand = frames.i0, entry = { src: 'data:image/webp;base64,' + webp.toString('base64'), cw, ch, w: Math.round(stand.bodyW / U), h: Math.round(stand.bodyH / U), n: ROWS.map(r => r.length), painted: down / U, face: faceUri };
const file = path.join(__dirname, '..', 'The Last Footman.html'), lines = fs.readFileSync(file, 'utf8').split('\n').filter(l => !l.startsWith('ANIM.moss='));
const at = lines.findIndex(l => l.startsWith('for(const n in ANIM){const i=new Image()'));
if (at < 0) throw new Error('ANIM loader not found');
lines.splice(at, 0, 'ANIM.moss=' + JSON.stringify(entry) + ';');
fs.writeFileSync(file, lines.join('\n'));
console.log('cell', cw, ch, 'body', entry.w, entry.h, 'feet gap', entry.painted, 'webp', webp.length);
