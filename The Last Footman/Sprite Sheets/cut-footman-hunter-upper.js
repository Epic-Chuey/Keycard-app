// Cuts Kaelen's uppercut sheet (Footman/footman-hunter-uppercut.webp, the user's art) into KUP for Heavy: Rising Cut.
// Usage, from the game folder: node "Sprite Sheets/cut-footman-hunter-upper.js" [previewDir]
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const preview = process.argv[2], W = 1536;
const img = execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(__dirname, 'Footman', 'footman-hunter-uppercut.webp'), '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1e8 });
// rows are [top, bottom] of their cells, then each cell's [left, right]
const ROWS = [
  [[142, 279], [[12, 155], [165, 305], [313, 453], [462, 600], [610, 755], [764, 900]]],
  [[345, 503], [[12, 145], [150, 295], [300, 430], [437, 575], [583, 728], [738, 884], [892, 1055]]],
  [[566, 753], [[12, 152], [160, 322], [330, 518], [548, 715], [722, 912], [920, 1085]]],
  [[830, 975], [[12, 165], [170, 330], [335, 495], [502, 680], [688, 860], [868, 1050]]]];
// wind-up, the climb, the air follow-through, the landing (only frames with the blade drawn)
const PRE = ['0.0', '0.1', '0.3', '1.1', '1.2', '1.3'], POST = ['1.4', '1.5', '1.6', '2.2', '2.3', '2.4', '2.5', '3.4', '3.5'];
const lum = p => (p[0] * 3 + p[1] * 6 + p[2]) / 10;
function figure(name) {
  const [r, c] = name.split('.').map(Number), [[y0, y1], cells] = ROWS[r], [x0, x1] = cells[c], w = x1 - x0, h = y1 - y0;
  const rgb = i => { const o = ((y0 + (i / w | 0)) * W + x0 + i % w) * 4; return [img[o], img[o + 1], img[o + 2]]; };
  // the cell's own slate, row by row: the darker of its two edges, so an arc touching one edge does not count
  const paper = []; for (let y = 0; y < h; y++) { const a = rgb(y * w + 2), b = rgb(y * w + w - 3); paper.push(lum(a) < lum(b) ? a : b); }
  const far = (p, q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]);
  const kind = i => { const p = rgb(i), q = paper[i / w | 0]; if (far(p, q) < 22) return 1; if (p[2] - p[0] > 22 && lum(p) > lum(q) + 8) return 2; // glow
    if (p[2] - p[0] > 16 && lum(p) > 34 && lum(p) <= lum(q) + 8) return 1; if ((i / w | 0) > h - 34 && p[2] - p[0] > 9 && lum(p) < lum(q)) return 1; // the painted floor shadow: the game draws its own
    return 0; }; // shadow and darker slate
  const bg = new Uint8Array(w * h), q = [], seed = i => { if (!bg[i]) { const k = kind(i); if (k) { bg[i] = k; q.push(i); } } };
  for (let i = 0; i < w * h; i++) if (i % w < 2 || i % w > w - 3 || i < 2 * w || i >= w * (h - 2)) seed(i);
  for (let k = 0; k < q.length; k++) { const c = q[k], x = c % w; for (const j of [x ? c - 1 : -1, x < w - 1 ? c + 1 : -1, c - w, c + w]) if (j >= 0 && j < w * h) seed(j); }
  for (let i = 0; i < w * h; i++) if (!bg[i] && far(rgb(i), paper[i / w | 0]) < 14) bg[i] = 1; // slate shut in by an arm or the blade
  const out = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) { const p = rgb(i), s = paper[i / w | 0]; let a = 1, col = p;
    if (bg[i]) { a = bg[i] === 2 ? Math.min(1, Math.max(0, (lum(p) - lum(s) - 14) / 110)) : 0; if (a < .09) a = 0; if (a) col = p.map((v, n) => Math.max(0, Math.min(255, s[n] + (v - s[n]) / a))); }
    out[i * 4] = col[0]; out[i * 4 + 1] = col[1]; out[i * 4 + 2] = col[2]; out[i * 4 + 3] = Math.round(a * 255); }
  // drop specks
  { const seen = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) if (out[i * 4 + 3] > 20 && !seen[i]) { const c = [i]; seen[i] = 1; for (let k = 0; k < c.length; k++) { const x = c[k] % w, y = c[k] / w | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy, j = Y * w + X; if (X >= 0 && X < w && Y >= 0 && Y < h && out[j * 4 + 3] > 20 && !seen[j]) { seen[j] = 1; c.push(j); } } } if (c.length < 60) c.forEach(j => out[j * 4 + 3] = 0); } }
  // the body: its solid dark pixels, which the pale arc and dust never are
  const xs = []; let low = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!bg[i] && out[i * 4 + 3] && lum(rgb(i)) < 55) { xs.push(x); low = y; } }
  xs.sort((a, b) => a - b);
  return { r, w, h, out, fx: xs[xs.length >> 1], low: y0 + low };
}
const used = [...PRE, ...POST], frames = used.map(figure);
// one floor for each row of the sheet (where the standing feet are), so the leap stays drawn in
const floor = [266, 491, 732, 960];
frames.forEach(f => f.gy = floor[f.r] - ROWS[f.r][0][0]);
console.log('lowest dark pixel per frame', frames.map((f, i) => used[i] + ':' + f.low).join(' '));
const ax = Math.max(...frames.map(f => f.fx)) + 1, ay = Math.max(...frames.map(f => f.gy)) + 1;
const w = ax + Math.max(...frames.map(f => f.w - f.fx)) + 1, h = ay + Math.max(...frames.map(f => f.h - f.gy)) + 1, cols = 5, rows = Math.ceil(frames.length / cols);
const atlas = Buffer.alloc(w * cols * h * rows * 4);
frames.forEach((f, n) => { for (let y = 0; y < f.h; y++) { const Y = (n / cols | 0) * h + ay - f.gy + y; f.out.copy(atlas, (Y * w * cols + (n % cols) * w + ax - f.fx) * 4, y * f.w * 4, (y + 1) * f.w * 4); } });
const size = ['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w * cols}x${h * rows}`, '-i', '-'];
const webp = execFileSync('ffmpeg', ['-v', 'error', ...size, '-f', 'image2pipe', '-c:v', 'libwebp', '-quality', '90', '-'], { input: atlas, maxBuffer: 1e8 });
// hgt is how tall he would stand in these pixels; it sets his size beside the other frames
const out = `const KUP=${JSON.stringify({ img: 'data:image/webp;base64,' + webp.toString('base64'), w, h, cols, ax, ay, hgt: 132, pre: PRE.map((_, i) => i), post: POST.map((_, i) => PRE.length + i) })};PACKS.hunter.anim.upper=1;`;
if (preview) fs.writeFileSync(path.join(preview, 'atlas-upper.png'), execFileSync('ffmpeg', ['-v', 'error', ...size, '-f', 'lavfi', '-i', `color=0x60a060:s=${w * cols}x${h * rows}`, '-filter_complex', '[1][0]overlay', '-frames:v', '1', '-f', 'image2pipe', '-c:v', 'png', '-'], { input: atlas, maxBuffer: 1e8 }));
const game = path.join(__dirname, '..', 'The Last Footman.html');
let s = fs.readFileSync(game, 'utf8');
const nl = s.includes('\r\n') ? '\r\n' : '\n', A = '// HUNTER UPPERCUT start', Z = '// HUNTER UPPERCUT end', block = A + nl + out + nl + Z;
if (s.includes(A)) s = s.slice(0, s.indexOf(A)) + block + s.slice(s.indexOf(Z) + Z.length);
else { const m = '// HUNTER SHEET end', i = s.indexOf(m); if (i < 0) throw new Error('anchor'); s = s.slice(0, i + m.length) + nl + block + s.slice(i + m.length); }
fs.writeFileSync(game, s);
console.log(used.length, 'frames', w, h, 'kb', out.length >> 10);
