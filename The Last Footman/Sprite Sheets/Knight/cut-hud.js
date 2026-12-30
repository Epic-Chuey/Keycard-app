// Cuts the HUD design sheet into the pieces the game draws.
// Usage (from this folder): node cut-hud.js "Knight HUD.jpg" ../../art/hud
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const src = process.argv[2], out = process.argv[3];
const W = 1344, H = 756;
const rgb = execFileSync('ffmpeg', ['-v', 'error', '-i', src, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1e8 });
fs.mkdirSync(out, { recursive: true });

const make = (w, h) => ({ w, h, d: Buffer.alloc(w * h * 3, 255) });
// copy a source rectangle onto a picture
function paste(p, sx, sy, w, h, dx, dy) {
  for (let y = 0; y < h; y++) rgb.copy(p.d, ((dy + y) * p.w + dx) * 3, ((sy + y) * W + sx) * 3, ((sy + y) * W + sx + w) * 3);
}
const crop = (x0, y0, x1, y1) => { const p = make(x1 - x0, y1 - y0); paste(p, x0, y0, p.w, p.h, 0, 0); return p; };
// wipe painted lettering: each row takes the colour found at column `from`
function blank(p, x0, y0, x1, y1, from, skip) {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (!skip || !skip(x, y)) p.d.copy(p.d, (y * p.w + x) * 3, (y * p.w + from) * 3, (y * p.w + from) * 3 + 3);
}

// make the white paper transparent, then save
function save(name, p, hole, pockets) {
  const { w, h, d } = p, n = w * h;
  const paper = i => { const r = d[i * 3], g = d[i * 3 + 1], b = d[i * 3 + 2]; return .3 * r + .59 * g + .11 * b > 234 && Math.max(r, g, b) - Math.min(r, g, b) < 24; };
  const near = i => { const x = i % w, y = i / w | 0, a = []; if (x) a.push(i - 1); if (x < w - 1) a.push(i + 1); if (y) a.push(i - w); if (y < h - 1) a.push(i + w); return a; };
  const bg = new Uint8Array(n), seen = new Uint8Array(n);
  for (let i = 0; i < n; i++) if (!seen[i] && paper(i)) {
    const q = [i], part = []; seen[i] = 1; let edge = false;
    while (q.length) { const j = q.pop(), x = j % w, y = j / w | 0; part.push(j); if (!x || !y || x === w - 1 || y === h - 1) edge = true; near(j).forEach(k => { if (!seen[k] && paper(k)) { seen[k] = 1; q.push(k); } }); }
    // outside paper, and paper shut in between parts; small glints on gems stay
    if (edge || pockets && part.length > 60) part.forEach(j => bg[j] = 1);
  }
  const a = Buffer.alloc(n * 4);
  for (let i = 0; i < n; i++) if (!bg[i] && !(hole && hole(i % w, i / w | 0))) {
    const l = .3 * d[i * 3] + .59 * d[i * 3 + 1] + .11 * d[i * 3 + 2], rim = near(i).some(k => bg[k]);
    d.copy(a, i * 4, i * 3, i * 3 + 3); a[i * 4 + 3] = rim && l > 170 ? 110 : 255;
  }
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', w + 'x' + h, '-i', '-', path.join(out, name + '.png')], { input: a });
  console.log(name, w + 'x' + h);
}

// ---- the portrait frame: ring and bar starts as painted, bars shortened and emptied ----
const X0 = 88, Y0 = 20, JOIN = 400, END = 724;
const f = make(END - X0, 268 - Y0);
paste(f, X0, Y0, JOIN - X0, f.h, 0, 0);
// [band top, band bottom, a column of empty trough, end cap x0, x1, where the cap ends]
for (const [y0, y1, trough, c0, c1, end] of [[68, 134, 1100, 1140, 1268, 720], [134, 182, 905, 944, 1004, 664], [182, 232, 868, 880, 948, 636]]) {
  for (let x = JOIN; x < end - (c1 - c0); x++) paste(f, trough, y0, 1, y1 - y0, x - X0, y0 - Y0);
  paste(f, c0, y0, c1 - c0, y1 - y0, end - (c1 - c0) - X0, y0 - Y0);
}
// empty the painted fill between the ring and the join
for (const [y0, y1, x0, trough] of [[95, 121, 348, 1100], [143, 169, 348, 905], [193, 218, 360, 868]])
  for (let y = y0; y < y1; y++) for (let x = x0; x < JOIN; x++) rgb.copy(f.d, ((y - Y0) * f.w + x - X0) * 3, (y * W + trough) * 3, (y * W + trough) * 3 + 3);
blank(f, 103 - X0, 69 - Y0, 142 - X0, 93 - Y0, 101 - X0);
// the portrait window, keeping the lion's head and the bottom gem
save('frame', f, (x, y) => { const X = x + X0, Y = y + Y0; return Math.hypot(X - 223, Y - 150) < 86 && Math.hypot((X - 229) / 31, (Y - 52) / 29) > 1 && Math.abs(X - 224) / 25 + Math.abs(Y - 244) / 27 > 1; }, true);

// ---- skill icons ----
[['attack', 50], ['strike', 262], ['finisher', 474], ['burst', 686], ['dash', 898], ['lion', 1110]].forEach(([n, x]) => save(n, crop(x, 287, x + 186, 473)));

// ---- Super medallion ----
save('super', crop(88, 488, 624, 752));

// ---- combo badge and its ribbon ----
const c = crop(720, 540, 1000, 672);
blank(c, 35, 88, 240, 121, 33);
blank(c, 35, 76, 104, 88, 33);
blank(c, 180, 76, 240, 88, 33);
save('combo', c);
const r = crop(782, 667, 934, 704);
blank(r, 17, 7, 135, 27, 14);
save('ribbon', r);

// ---- round buttons ----
[['potion', 1058], ['shield', 1154], ['run', 1251]].forEach(([n, x]) => save(n, crop(x - 47, 594, x + 47, 692)));

// ---- the Knight's face, full size, for the frame's window ----
save('face-knight', crop(137, 64, 309, 236));
