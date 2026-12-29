// Cuts the two 6x4 hero sheets (already transparent) into one game sprite sheet plus a portrait.
// Usage, from this folder: node cut-hero.js blue|red [previewDir]
// Frames 0-23 come from sheet 001, 24-47 from sheet 002, both counted left to right, top to bottom.
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');

const W = 2720, H = 1530, VIEW = 2720 / 2576; // the numbers below were read off a 2576px wide view
const S = .41, CW = 300, CH = 220, COLS = 8, AX = 130, AY = 190;

// feet x of each frame and ground y of each row, in view pixels
const HEROES = {
  blue: {
    files: ['Footman/Footman Blue 001.png', 'Footman/Footman Blue 002.png'],
    out: 'Footman/footman-blue',
    cx: [[210, 630, 1075, 1495, 1920, 2360, 200, 630, 1050, 1500, 1945, 2370, 222, 600, 1025, 1455, 1885, 2320, 210, 625, 1040, 1450, 1910, 2370],
         [215, 630, 1070, 1505, 1920, 2350, 210, 620, 1065, 1505, 1930, 2355, 225, 625, 1055, 1500, 1855, 2360, 210, 640, 1050, 1500, 1930, 2360]],
    gy: [[343, 700, 1064, 1425], [338, 698, 1062, 1425]],
    // sheet 002 drew a wooden shield, sheet 001 a steel one: [frame on 002, x0, y0, x1, y1]
    shields: [[1, 522, 160, 620, 280], [2, 1085, 225, 1165, 305], [4, 1968, 155, 2045, 285], [6, 250, 525, 328, 652], [7, 690, 435, 785, 555], [8, 1125, 490, 1202, 615],
      [9, 1550, 480, 1640, 620], [12, 260, 880, 348, 1008], [13, 690, 872, 768, 992], [14, 1088, 882, 1142, 962], [18, 238, 1185, 338, 1305]],
    face: [150, 40, 275, 165], // head box on sheet 001
  },
  red: {
    files: ['Warrior/Warrior Red 001.png', 'Warrior/Warrior Red 002.png'],
    out: 'Warrior/warrior-red',
    cx: [[195, 620, 1050, 1475, 1915, 2350, 175, 610, 1040, 1510, 1930, 2355, 225, 600, 1020, 1460, 1885, 2300, 200, 620, 1010, 1470, 1920, 2360],
         [195, 615, 1045, 1505, 1900, 2360, 210, 620, 1050, 1510, 1930, 2360, 220, 600, 1040, 1490, 1850, 2370, 200, 630, 1050, 1490, 1930, 2360]],
    gy: [[343, 698, 1064, 1425], [340, 705, 1064, 1420]],
    shields: [],
    face: [150, 40, 290, 180],
  },
};

const name = process.argv[2], hero = HEROES[name], preview = process.argv[3];
if (!hero) throw new Error('say blue or red');
const load = f => execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1e8 });

// Every connected blob of paint goes to the grid cell holding its centre, so swings that reach
// past their cell stay with their own figure and neighbours poking in stay out.
function split(img) {
  const n = W * H, lab = new Int32Array(n), cellOf = [-1], q = [];
  const near = i => { const x = i % W; return [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W < n ? i + W : -1]; };
  for (let i = 0; i < n; i++) if (!lab[i] && img[i * 4 + 3] >= 90) {
    const id = cellOf.length; lab[i] = id; q.length = 0; q.push(i);
    let sx = 0, sy = 0;
    for (let h = 0; h < q.length; h++) {
      const j = q[h]; sx += j % W; sy += j / W | 0;
      for (const k of near(j)) if (k >= 0 && !lab[k] && img[k * 4 + 3] >= 90) { lab[k] = id; q.push(k); }
    }
    cellOf.push(q.length < 12 ? -1 : (sy / q.length / (H / 4) | 0) * 6 + (sx / q.length / (W / 6) | 0));
  }
  // grow back the soft edges and glows around each blob
  let edge = [];
  for (let i = 0; i < n; i++) if (lab[i]) edge.push(i);
  for (let step = 0; step < 6; step++) {
    const next = [];
    for (const j of edge) for (const k of near(j)) if (k >= 0 && !lab[k] && img[k * 4 + 3] >= 24) { lab[k] = lab[j]; next.push(k); }
    edge = next;
  }
  return { lab, cellOf };
}

function steel(img, [x0, y0, x1, y1]) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  for (let y = y0 * VIEW | 0; y < y1 * VIEW; y++) for (let x = x0 * VIEW | 0; x < x1 * VIEW; x++) {
    if (((x / VIEW - cx) / (x1 - x0) * 2) ** 2 + ((y / VIEW - cy) / (y1 - y0) * 2) ** 2 > 1) continue;
    const k = (y * W + x) * 4, [r, g, b] = [img[k], img[k + 1], img[k + 2]];
    if (r < g + 12 || g < b - 4 || r > 215) continue; // only the browns: leaves the boss, the rim and the outline
    const l = .3 * r + .59 * g + .11 * b;
    img[k] = l * .98; img[k + 1] = Math.min(255, l * 1.03); img[k + 2] = Math.min(255, l * 1.12);
  }
}

const sheet = new Uint8Array(CW * COLS * CH * 6 * 4);
const clipped = [];
hero.files.forEach((file, s) => {
  const img = load(file);
  if (s === 1) for (const [, ...box] of hero.shields) steel(img, box);
  const { lab, cellOf } = split(img);
  for (let f = 0; f < 24; f++) {
    const fx = hero.cx[s][f] * VIEW, gy = hero.gy[s][f / 6 | 0] * VIEW, at = s * 24 + f;
    const ox = (at % COLS) * CW, oy = (at / COLS | 0) * CH;
    let lost = 0;
    // area average, weighted by alpha, straight from the source into the cell
    for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
      const u0 = fx + (x - AX) / S, v0 = gy + (y - AY) / S;
      let r = 0, g = 0, b = 0, al = 0, c = 0;
      for (let v = Math.floor(v0); v < v0 + 1 / S; v++) for (let u = Math.floor(u0); u < u0 + 1 / S; u++) {
        c++;
        if (u < 0 || v < 0 || u >= W || v >= H) continue;
        const i = v * W + u; if (!lab[i] || cellOf[lab[i]] !== f) continue;
        const a = img[i * 4 + 3]; r += img[i * 4] * a; g += img[i * 4 + 1] * a; b += img[i * 4 + 2] * a; al += a;
      }
      if (al) { sheet.set([r / al, g / al, b / al, al / c], ((oy + y) * CW * COLS + ox + x) * 4); if (al / c > 128 && (!x || !y || x === CW - 1 || y === CH - 1)) lost++; }
    }
    if (lost) clipped.push(at);
  }
});

const png = (buf, w, h, args, file) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', w + 'x' + h, '-i', '-', ...args, file], { input: Buffer.from(buf) });
png(sheet, CW * COLS, CH * 6, ['-c:v', 'libwebp', '-quality', '88'], hero.out + '-sheet.webp');

const [x0, y0, x1, y1] = hero.face.map(v => Math.round(v * VIEW));
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', hero.files[0], '-filter_complex',
  `color=c=0x241c38:s=${x1 - x0}x${y1 - y0}[bg];[0:v]crop=${x1 - x0}:${y1 - y0}:${x0}:${y0}[h];[bg][h]overlay,scale=104:96:force_original_aspect_ratio=increase,crop=104:96`,
  '-frames:v', '1', '-q:v', '3', hero.out + '-bust.jpg']);

if (preview) { // on a dark ground, to check the edges by eye
  const dark = Buffer.from(sheet);
  for (let i = 0; i < dark.length; i += 4) { const t = dark[i + 3] / 255; dark[i] = dark[i] * t + 30 * (1 - t); dark[i + 1] = dark[i + 1] * t + 45 * (1 - t); dark[i + 2] = dark[i + 2] * t + 60 * (1 - t); dark[i + 3] = 255; }
  png(dark, CW * COLS, CH * 6, ['-frames:v', '1'], path.join(preview, name + '-preview.png'));
}
console.log(name, CW * COLS + 'x' + CH * 6, fs.statSync(hero.out + '-sheet.webp').size, 'bytes; frames touching a cell edge:', clipped.join(' ') || 'none');
