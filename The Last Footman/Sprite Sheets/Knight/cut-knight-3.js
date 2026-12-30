// Cuts the Knight frames out of the concept sheet into one game sprite sheet.
// All frames. Usage: node cut-knight-3.js "Knight Fire 002.jpg" .  (also reads "Knight Attacks.jpg" beside it)
const { execFileSync } = require('child_process');
const fs = require('fs');
const src = process.argv[2], out = process.argv[3];
const W = 864, H = 1152; // both character sheets are this size
let rgb = execFileSync('ffmpeg', ['-v', 'error', '-i', src, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1e8 });

// crop [x0,y0,x1,y1], cx = point between the feet, gy = ground line (null = lowest pixel)
function cut([x0, y0, x1, y1], cx, gy, erase = []) {
  // soft grey shadows only lie around the feet; higher up, the same grey is sword steel
  const floor = (gy === null ? y1 : gy) - 9;
  const w = x1 - x0, h = y1 - y0, n = w * h;
  const px = i => { const k = ((y0 + (i / w | 0)) * W + x0 + i % w) * 3; return [rgb[k], rgb[k + 1], rgb[k + 2]]; };
  // paper, soft shadows and label-grey: light and nearly colourless
  const paper = i => { const [r, g, b] = px(i), l = .3 * r + .59 * g + .11 * b, s = Math.max(r, g, b) - Math.min(r, g, b); return (l > 236 && s < 22) || (l > 165 && l < 236 && s < 17 && y0 + (i / w | 0) > floor)
    // the painted floor shadows are bluish, so the test above lets them through
    || (l > 150 && l <= 236 && s < 32 && b >= r && y0 + (i / w | 0) > floor); };
  const bg = new Uint8Array(n), stack = [];
  const push = i => { if (!bg[i] && paper(i)) { bg[i] = 1; stack.push(i); } };
  for (let x = 0; x < w; x++) { push(x); push(n - w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  const near = i => { const x = i % w, y = i / w | 0, a = []; if (x) a.push(i - 1); if (x < w - 1) a.push(i + 1); if (y) a.push(i - w); if (y < h - 1) a.push(i + w); return a; };
  while (stack.length) near(stack.pop()).forEach(push);
  // paper enclosed by arms and cape
  for (let i = 0; i < n; i++) if (!bg[i]) { const [r, g, b] = px(i); if (r > 236 && g > 234 && b > 228 && Math.max(r, g, b) - Math.min(r, g, b) < 14) bg[i] = 1; }
  for (let i = 0; i < n; i++) { const X = x0 + i % w, Y = y0 + (i / w | 0); if (erase.some(([a0, b0, a1, b1]) => X >= a0 && X < a1 && Y >= b0 && Y < b1)) bg[i] = 1; }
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
    const d = Math.min(i % w, w - 1 - i % w, y);
    if (l > 170 && d < 9) a[i * 4 + 3] = a[i * 4 + 3] * (d + 1) / 10;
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

// [box, feet x, ground y, scale]
const F = (box, cx, gy, s = 1, erase) => scale(cut(box, cx, gy, erase), s);
const frames = [
  F([395, 975, 496, 1132], 446, 1126, .9),  // 0 idle, sword on shoulder
  F([21, 55, 134, 192], 75, 186),            // 1-3 walk
  F([128, 55, 233, 192], 175, 186, 1, [[229, 140, 234, 158]]),
  F([230, 55, 328, 192], 277, 186),
  F([343, 70, 476, 192], 420, 186),          // 4-5 sprint
  F([478, 70, 599, 192], 543, 186),
  F([31, 244, 132, 360], 82, 352),           // 6 wind-up
  F([145, 247, 283, 360], 205, 352),         // 7 smear slash
  F([396, 255, 531, 360], 452, 352),         // 8 follow-through, low
  F([602, 44, 710, 184], 672, 178),          // 9 jump
  F([720, 50, 842, 188], 782, 180),          // 10 flip
  F([281, 247, 381, 362], 345, 355),         // 11 leap strike
  F([100, 384, 197, 514], 165, 509),         // 12 raised
  F([204, 366, 304, 514], 255, 509),         // 13 holy circle
  F([298, 383, 425, 514], 360, 509, 1, [[298, 405, 303, 445]]),         // 14 slam
  F([416, 366, 556, 516], 478, 509, 1, [[416, 420, 420, 516]]),         // 15 lion impact
  F([420, 540, 532, 720], 475, 710, 1),    // 16 charging fire
  F([31, 776, 146, 912], 85, 908),           // 17 hit
  F([292, 776, 424, 906], 362, 900),         // 18 knocked back
  F([406, 810, 571, 918], 500, 906),         // 19 sliding
  F([692, 805, 848, 920], 755, 906),         // 20 collapsed
  F([252, 944, 352, 1132], 300, 1126, .9, [[24, 930, 308, 956]]),  // 21 victory, sword raised
  F([18, 615, 122, 716], 72, 710, 1),      // 22 kneel
];

// ---- attack sheet ("Knight Attacks.jpg"), frames 23 onward ----
rgb = execFileSync('ffmpeg', ['-v', 'error', '-i', require('path').join(require('path').dirname(src), 'Knight Attacks.jpg'), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1e8 });
const row = (y0, y1, gy) => (x0, x1, cx, erase) => frames.push(F([x0, y0, x1, y1], cx, gy, 1, erase));
const I = row(45, 185, 179), II = row(233, 375, 367), III = row(418, 568, 555), IV = row(610, 766, 750), V = row(800, 945, 937), VI = row(990, 1150, 1126);
I(30, 192, 138); I(226, 418, 308); I(432, 602, 508); I(604, 836, 688);            // 23-26 basic
II(22, 188, 98); II(169, 380, 248); II(516, 686, 595); II(686, 848, 760);           // 27-30 light
III(22, 151, 85); III(154, 343, 238); III(341, 558, 412); row(400, 568, 555)(552, 686, 615);       // 31-34 medium
IV(22, 138, 85); IV(140, 267, 220); IV(402, 564, 472); IV(570, 724, 632);           // 35-38 heavy
V(117, 298, 175); V(293, 405, 345, [[398, 895, 406, 945]]); V(388, 522, 460); V(612, 742, 665); V(733, 848, 788); // 39-43 beam, kneel, dash, claw, claw end
VI(14, 132, 75); VI(215, 322, 270); VI(325, 426, 375); VI(425, 536, 482); VI(741, 848, 800); // 44-48 ultimate

const CW = 320, CH = 210, COLS = 7, AX = 150, AY = 182, ROWS = Math.ceil(frames.length / COLS);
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
png(sheet, CW * COLS, CH * ROWS, out + '/knight-sheet-3.png');

// 104x96 head portrait from the main concept
const b = scale(cut([413, 982, 479, 1043], 446, 1043), 104 / 66);
png(b.a, b.w, b.h, out + '/knight-bust-3.png');

// preview on a dark ground, to check the edges by eye
const dark = Buffer.from(sheet);
for (let i = 0; i < dark.length; i += 4) { const t = dark[i + 3] / 255; dark[i] = dark[i] * t + 30 * (1 - t); dark[i + 1] = dark[i + 1] * t + 45 * (1 - t); dark[i + 2] = dark[i + 2] * t + 60 * (1 - t); dark[i + 3] = 255; }
png(dark, CW * COLS, CH * ROWS, require('os').tmpdir() + '/knight-preview.png');
console.log(frames.length, 'frames', CW * COLS, 'x', CH * ROWS, fs.statSync(out + '/knight-sheet-3.png').size, 'bytes; bust', b.w, b.h);
