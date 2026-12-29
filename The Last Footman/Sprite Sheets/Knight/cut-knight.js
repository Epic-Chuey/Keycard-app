// Cuts the Knight frames out of the concept sheet into one game sprite sheet.
// Usage: node cut-knight.js "Knight Fire 001.jpg" .   (needs ffmpeg), then paste the PNGs into PACKS.knight in the game.
const { execFileSync } = require('child_process');
const fs = require('fs');
const src = process.argv[2], out = process.argv[3];
const W = 1344, H = 756;
const rgb = execFileSync('ffmpeg', ['-v', 'error', '-i', src, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1e8 });

// crop [x0,y0,x1,y1], cx = point between the feet, gy = ground line (null = lowest pixel)
function cut([x0, y0, x1, y1], cx, gy, erase = [], trail = false) {
  const w = x1 - x0, h = y1 - y0, n = w * h;
  const px = i => { const k = ((y0 + (i / w | 0)) * W + x0 + i % w) * 3; return [rgb[k], rgb[k + 1], rgb[k + 2]]; };
  // paper, soft shadows and label-grey: light and nearly colourless
  const paper = i => { const [r, g, b] = px(i), l = .3 * r + .59 * g + .11 * b, s = Math.max(r, g, b) - Math.min(r, g, b); return (l > 222 && s < 30) || (l > 150 && s < 17); };
  const bg = new Uint8Array(n), stack = [];
  const push = i => { if (!bg[i] && paper(i)) { bg[i] = 1; stack.push(i); } };
  for (let x = 0; x < w; x++) { push(x); push(n - w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  const near = i => { const x = i % w, y = i / w | 0, a = []; if (x) a.push(i - 1); if (x < w - 1) a.push(i + 1); if (y) a.push(i - w); if (y < h - 1) a.push(i + w); return a; };
  while (stack.length) near(stack.pop()).forEach(push);
  // paper enclosed by arms and cape
  for (let i = 0; i < n; i++) if (!bg[i]) { const [r, g, b] = px(i); if (r > 236 && g > 234 && b > 228 && Math.max(r, g, b) - Math.min(r, g, b) < 14) bg[i] = 1; }
  for (let i = 0; i < n; i++) { const X = x0 + i % w, Y = y0 + (i / w | 0); if (erase.some(([a0, b0, a1, b1]) => X >= a0 && X < a1 && Y >= b0 && Y < b1)) bg[i] = 1; }
  // the sprint sheet paints a pale flame trail behind the runner: drop it, keep the dark cape
  if (trail) for (let i = 0; i < n; i++) { const X = x0 + i % w, Y = y0 + (i / w | 0), [r, g, b] = px(i); if (X < cx - 8 && Y > 160 && .3 * r + .59 * g + .11 * b > 150) bg[i] = 1; }
  // keep the figure and anything sizeable that is not a neighbour poking in from the edge
  const lab = new Int32Array(n), parts = [];
  for (let i = 0; i < n; i++) if (!bg[i] && !lab[i]) {
    const id = parts.length + 1, p = { id, size: 0, edge: false }, q = [i]; lab[i] = id;
    while (q.length) { const j = q.pop(), x = j % w; p.size++; if (!x || x === w - 1) p.edge = true; near(j).forEach(k => { if (!bg[k] && !lab[k]) { lab[k] = id; q.push(k); } }); }
    parts.push(p);
  }
  const main = Math.max(...parts.map(p => p.size));
  const keep = new Set(parts.filter(p => p.size === main || (p.size > 25 && !p.edge)).map(p => p.id));
  const a = new Uint8Array(n * 4);
  let bottom = 0, top = h;
  for (let i = 0; i < n; i++) if (keep.has(lab[i])) {
    const rim = near(i).some(k => bg[k]), [r, g, b] = px(i);
    const l = .3 * r + .59 * g + .11 * b;
    a.set([r, g, b, rim && l > 165 ? 110 : 255], i * 4);
    const y = i / w | 0; bottom = Math.max(bottom, y); top = Math.min(top, y);
  }
  return { a, w, h, ox: cx - x0, oy: gy === null ? bottom + 1 : gy - y0, top };
}

// area-average resize, weighted by alpha
function scale(f, s) {
  const w = Math.round(f.w * s), h = Math.round(f.h * s), a = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let r = 0, g = 0, b = 0, al = 0, c = 0;
    for (let v = y / s | 0; v < Math.min(f.h, Math.ceil((y + 1) / s)); v++) for (let u = x / s | 0; u < Math.min(f.w, Math.ceil((x + 1) / s)); u++) {
      const k = (v * f.w + u) * 4, q = f.a[k + 3]; r += f.a[k] * q; g += f.a[k + 1] * q; b += f.a[k + 2] * q; al += q; c++;
    }
    if (al) a.set([r / al, g / al, b / al, al / c], (y * w + x) * 4);
  }
  return { a, w, h, ox: f.ox * s, oy: f.oy * s };
}

const frames = [
  scale(cut([36, 90, 268, 424], 146, 418), .325),            // 0 stand (main concept)
  cut([716, 112, 806, 226], 757, 222, [], true),               // 1-3 sprint
  cut([798, 112, 890, 226], 838, 222, [], true),
  cut([882, 112, 972, 226], 918, 222, [], true),
  cut([283, 312, 362, 440], 332, 436, [[352, 368, 362, 425]]),                       // 4 wind-up
  cut([351, 312, 466, 440], 403, 436, [[430, 380, 466, 440]]),                       // 5 smear slash
  cut([431, 312, 546, 440], 478, 436, [[431, 312, 462, 388], [512, 340, 546, 396], [498, 312, 546, 344]]), // 6 follow-through
  cut([511, 312, 606, 440], 552, 436, [[511, 394, 540, 440], [581, 382, 606, 440]]), // 7 reverse swing
  cut([581, 312, 672, 440], 627, 436, [[581, 312, 604, 376]]),                       // 8 recovery
  cut([972, 160, 1029, 227], 1007, null, [[1022, 160, 1029, 190]]),                   // 9 crouch
  cut([1012, 104, 1079, 217], 1055, null, [[1012, 160, 1028, 217]]),                 // 10 launch
  cut([1071, 100, 1125, 206], 1100, null, [[1071, 158, 1076, 206]]),                 // 11 spin
  cut([1115, 80, 1176, 195], 1149, null, [[1115, 80, 1121, 130]]),                   // 12 apex
  cut([1166, 106, 1220, 207], 1195, null, [[1166, 106, 1175, 160]]),                 // 13 dive
  cut([1211, 146, 1267, 228], 1244, 224),                    // 14 landing
  cut([1275, 134, 1320, 228], 1297, 222),                    // 15 stand
  cut([34, 522, 122, 598], 78, null),                        // 16 kneel / meditate
];

const CW = 200, CH = 160, COLS = 6, AX = 100, AY = 152, ROWS = Math.ceil(frames.length / COLS);
const sheet = new Uint8Array(CW * COLS * CH * ROWS * 4);
frames.forEach((f, i) => {
  const dx = (i % COLS) * CW + Math.round(AX - f.ox), dy = (i / COLS | 0) * CH + Math.round(AY - f.oy);
  for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
    const k = (y * f.w + x) * 4; if (!f.a[k + 3]) continue;
    const X = dx + x, Y = dy + y;
    if (X < (i % COLS) * CW || X >= (i % COLS + 1) * CW || Y < (i / COLS | 0) * CH || Y >= ((i / COLS | 0) + 1) * CH) throw new Error('frame ' + i + ' leaves its cell');
    sheet.set(f.a.subarray(k, k + 4), (Y * CW * COLS + X) * 4);
  }
});
const png = (buf, w, h, file) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', w + 'x' + h, '-i', '-', '-frames:v', '1', '-compression_level', '100', file], { input: Buffer.from(buf) });
png(sheet, CW * COLS, CH * ROWS, out + '/knight-sheet.png');

// 104x96 head portrait from the main concept
const b = scale(cut([98, 90, 228, 210], 163, 210), .8);
png(b.a, b.w, b.h, out + '/knight-bust.png');

// preview on a dark ground, to check the edges by eye
const dark = Buffer.from(sheet);
for (let i = 0; i < dark.length; i += 4) { const t = dark[i + 3] / 255; dark[i] = dark[i] * t + 30 * (1 - t); dark[i + 1] = dark[i + 1] * t + 45 * (1 - t); dark[i + 2] = dark[i + 2] * t + 60 * (1 - t); dark[i + 3] = 255; }
png(dark, CW * COLS, CH * ROWS, require('os').tmpdir() + '/knight-preview.png');
console.log(frames.length, 'frames', CW * COLS, 'x', CH * ROWS, fs.statSync(out + '/knight-sheet.png').size, 'bytes; bust', b.w, b.h);
