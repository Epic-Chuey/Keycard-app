// Cuts the high-angle footman poses (Footman/footman-top-31.jpg, -33.jpg) into PACKS.top, used in arena fights.
// Usage, from the game folder: node "Sprite Sheets/cut-footman-top.js" [previewDir]
// The hero holds the shield on the left arm and the sword in the right hand: pictures painted the other way round are flipped.
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const dir = path.join(__dirname, 'Footman'), preview = process.argv[2], W = 1248, H = 832;
const sheet = {}, load = n => sheet[n] || (sheet[n] = execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(dir, `footman-top-${n}.jpg`), '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1e8 }));
// name: [sheet, box x0,y0,x1,y1, flip, size]; FLOOR is the row on each sheet where the painted ground starts
const FIG = {
  w1: [33, 55, 12, 278, 284, 1], w2: [33, 290, 10, 505, 284, 1], w3: [33, 522, 10, 725, 284, 1], w4: [33, 738, 10, 945, 286, 1], w5: [33, 965, 10, 1190, 284, 1],
  s1: [31, 220, 436, 424, 785, 0, .76], s2: [31, 384, 436, 615, 785, 1, .76], s3: [31, 632, 436, 800, 785, 1, .76], s4: [31, 778, 440, 1006, 785, 1, .76],
  cut: [34, 935, 20, 1245, 412, 0, .74], thru: [34, 615, 450, 935, 832, 0, .73],
  strike: [32, 584, 300, 912, 556, 0], wind: [32, 952, 316, 1215, 556, 0], raise: [33, 862, 518, 1135, 832, 0],
};
const ERASE = { raise: [[1000, 518, 1070, 545]], s2: [[384, 600, 432, 722]], s4: [[776, 440, 802, 652]] };
// legs, boots and whatever hangs beside them, traced by hand: [view x, view y, view row where tracing takes over, ...outlines at 4x]
const LEGS = {
  w1: [65, 160, 160, '30,155 222,155 190,192 150,208 90,200 45,170', '262,155 400,155 412,255 432,290 427,350 458,420 456,450 420,466 350,462 330,436 340,370 300,300 284,250 278,190', '340,215 420,155 590,155 602,185 576,246 524,262 562,330 556,362 500,366 445,332 430,290 398,246 360,236'],
  w2: [297, 160, 160, '30,155 215,155 186,192 120,207 60,187', '234,172 342,166 368,230 362,292 332,350 332,415 337,470 290,487 210,482 198,450 234,400 242,360 228,300 222,250 234,190', '355,215 420,155 520,155 462,226 380,236', '458,155 598,155 592,196 556,232 562,300 598,340 592,377 540,382 478,350 444,330 448,270 464,230'],
  w3: [522, 160, 160, '30,155 345,155 320,187 250,202 120,202 50,177', '325,155 442,155 468,230 446,300 432,350 442,400 472,450 466,482 400,498 340,472 334,420 346,370 318,300 323,220', '430,155 628,155 612,192 576,237 530,242 526,290 558,330 552,357 510,362 448,346 444,300 464,230'],
  w4: [745, 160, 160, '30,155 310,155 284,192 232,217 160,222 90,202', '320,155 492,155 487,260 472,300 476,340 492,380 542,420 548,466 500,487 420,488 398,456 388,420 364,380 358,330 353,280 353,240 318,200', '250,230 300,203 362,213 374,250 352,290 368,340 345,372 298,362 272,330 252,280', '470,155 632,155 562,252 500,302 474,290'],
  w5: [975, 160, 160, '30,155 252,155 210,192 120,207 60,182', '270,178 330,162 397,184 412,250 402,300 397,370 423,430 417,466 370,480 308,472 293,440 293,385 298,320 273,270 273,200', '408,190 460,155 622,155 602,192 566,217 522,227 512,270 553,320 552,347 500,358 440,337 408,300 403,250 408,230'],
  s1: [220, 655, 160, '100,155 342,155 337,220 292,300 232,352 195,400 202,450 192,502 160,517 70,517 18,480 23,430 38,370 53,300 88,230', '388,155 612,155 602,200 592,260 576,300 592,340 662,378 668,432 600,448 430,442 402,400 402,320 392,220', '360,155 800,155 790,172 720,184 600,180'],
  s2: [400, 655, 160, '90,155 252,155 272,232 232,262 217,330 182,400 182,470 140,503 60,483 8,432 0,380 8,300 50,308 90,262', '250,155 452,155 402,232 330,242 268,228', '180,155 622,155 602,192 522,222 430,262 330,242 268,230 228,252', '420,232 500,198 600,173 692,188 722,250 802,300 802,382 777,452 762,517 690,522 618,507 608,470 642,420 642,392 560,342 468,302 428,272', '598,155 652,155 640,185'],
  s3: [622, 655, 160, '38,230 110,203 152,240 162,300 130,322 58,292', '20,400 60,328 120,286 340,155 402,155 422,232 160,382 60,422 25,428', '148,155 562,155 582,200 622,198 692,228 682,342 662,382 652,452 600,478 520,462 448,452 438,400 468,380 468,300 430,300 360,322 300,312 240,302 188,302 168,250'],
  s4: [790, 655, 80, '0,75 0,178 60,170 215,110 300,75', '290,75 640,75 650,170 620,190 690,200 800,250 802,380 770,440 730,475 670,470 665,420 690,390 660,340 600,300 570,370 590,420 560,480 545,520 500,512 400,465 325,412 322,370 345,345 400,350 420,300 380,270 385,235 330,220 310,180 315,100', '640,75 800,75 800,105 700,160 650,165'],
  raise: [862, 660, 80, '320,75 640,75 640,120 700,160 740,200 800,75 740,75 620,75', '280,75 660,75 640,180 700,300 760,320 790,420 800,500 800,560 840,580 895,620 890,665 800,678 690,655 685,600 675,540 640,520 625,450 600,420 560,400 520,440 450,415 400,470 360,520 290,575 275,610 275,680 160,680 160,630 185,560 205,470 240,420 265,360 280,290 320,210', '640,75 1060,75 1060,250 1040,380 960,425 880,400 800,320 750,200 660,160'],
  cut: [935, 20, 0, '575,55 600,75 640,90 690,60 730,45 750,90 790,110 800,140 815,165 850,175 815,195 825,240 835,265 860,275 920,290 970,360 1000,420 995,465 1030,450 1080,420 1135,450 1175,520 1195,620 1195,720 1175,850 1130,960 1070,1050 1010,1080 950,1065 915,1010 900,960 860,985 880,1050 960,1100 975,1180 970,1250 955,1320 990,1370 1020,1420 1075,1465 1085,1525 1030,1555 950,1550 890,1500 870,1440 820,1410 790,1340 750,1280 735,1220 700,1150 660,1140 630,1190 590,1190 540,1170 520,1110 480,1100 440,1200 380,1250 340,1290 315,1330 310,1400 280,1435 220,1445 170,1420 150,1370 160,1270 190,1190 215,1110 260,1075 270,1030 210,1005 150,975 130,945 80,940 30,930 10,900 20,860 60,848 110,870 135,880 130,830 115,760 100,680 115,630 150,590 165,520 200,480 205,420 230,385 280,330 330,310 395,320 430,265 470,265 500,290 480,240 440,200 490,185 500,150 560,140 580,100'],
  thru: [615, 450, 0, '835,40 860,80 900,95 950,80 940,115 995,155 970,180 1000,230 1020,240 985,265 975,300 1010,320 1050,350 1080,420 1085,470 1125,480 1180,520 1200,570 1195,680 1170,790 1110,900 1040,990 970,1040 930,1050 940,1130 975,1180 1000,1210 1050,1250 1060,1310 1010,1340 940,1340 870,1300 810,1270 800,1210 790,1150 750,1100 730,1030 700,1000 670,990 630,1030 590,1030 545,995 520,990 470,980 420,1000 380,1045 300,1070 260,1090 230,1150 200,1210 150,1215 110,1185 90,1140 90,1100 115,1020 135,960 160,915 195,915 220,940 260,910 300,860 320,800 340,760 300,720 250,720 205,700 195,650 130,625 120,580 130,560 90,540 40,520 10,490 25,455 70,445 100,480 135,515 165,480 170,420 180,350 220,320 270,300 330,290 350,285 345,240 390,215 395,205 470,190 540,180 600,190 620,165 660,185 690,200 700,160 680,140 735,130 720,100 760,95 800,75'],
  strike: [590, 430, 80, '0,0 290,0 210,75 120,200 40,262 0,265 0,180', '480,0 960,0 970,120 1000,200 995,290 985,340 1050,415 1055,462 1000,480 900,465 845,430 838,370 815,300 800,230 730,225 690,215 640,200 600,250 540,285 480,270 440,240 420,270 390,297 345,290 328,230 340,120 370,72 440,90 500,30', '940,0 1160,0 1160,260 1100,265 1040,240 1000,200 965,100'],
  wind: [950, 430, 80, '290,0 440,0 480,80 440,120 400,110 350,80 300,40', '270,40 340,0 720,0 750,80 795,150 790,230 740,275 690,320 670,360 690,440 660,452 590,445 545,395 520,330 525,290 560,255 590,200 540,220 490,210 470,190 400,240 340,260 290,240 250,230 240,280 190,292 145,270 140,210 170,100 205,72 260,85', '770,0 1075,0 1070,160 1040,250 960,312 900,305 840,250 805,120'],
};
const KEEP = { raise: [850, 515, '420,345 480,305 600,235 700,170 800,95 900,62 1018,36 990,110 942,190 900,215 820,268 700,348 600,398 500,455 455,445 425,390'] };
const HOLES = { cut: [[1130, 150, 1185, 260], [995, 150, 1045, 250]], thru: [[685, 550, 740, 610]] };
const inside = (pts, x, y) => { let on = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [a, b] = pts[i], [c, d] = pts[j]; if ((b > y) !== (d > y) && x < (c - a) * (y - b) / (d - b) + a) on = !on; } return on; };
const FLOOR = { w: 232, s: 712, strike: 488, wind: 488, raise: 745, cut: 412, thru: 832 };
function figure(name) {
  const [n, x0, y0, x1, y1, flip, size = 1] = FIG[name], ground = (FLOOR[name] || FLOOR[name[0]]) - y0;
  const img = load(n), w = x1 - x0, h = y1 - y0, bg = new Uint8Array(w * h), q = [];
  const at = i => ((y0 + (i / w | 0)) * W + x0 + i % w) * 4, rgb = i => img.subarray(at(i), at(i) + 3);
  const lum = ([r, g, b]) => .3 * r + .59 * g + .11 * b;
  // paper, floor tiles and cast shadows are a pale or dull beige; the armour is far redder and its rims are neutral silver
  const floor = c => { const [r, g, b] = c, l = lum(c), warm = r - b; return (l > 140 && warm >= 12 && warm < 80 && r - g < 34) || (l > 72 && warm >= 14 && warm <= 50 && r - g <= 22 && g - b >= 6); };
  const low = i => (i / w | 0) >= ground || (name === 'raise' && y0 + (i / w | 0) < 558), diff = (i, j) => Math.abs(img[at(i)] - img[at(j)]) + Math.abs(img[at(i) + 1] - img[at(j) + 1]) + Math.abs(img[at(i) + 2] - img[at(j) + 2]);
  const near = j => { const x = j % w; return [x ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w < w * h ? j + w : -1]; };
  for (let i = 0; i < w * h; i++) if (i % w === 0 || i % w === w - 1 || i < w || i >= w * (h - 1)) { bg[i] = 1; q.push(i); }
  for (let k = 0; k < q.length; k++) for (const j of near(q[k])) if (j >= 0 && !bg[j] && floor(rgb(j)) && (low(j) || diff(j, q[k]) < 14)) { bg[j] = 1; q.push(j); }
  for (let i = 0; i < w * h; i++) { const c = rgb(i), [r, g, b] = c;
    if (lum(c) > 195 && r - b >= 8 && r - b <= 45 && r - g <= 20) bg[i] = 1; // paper seen between arm and body
    else if (low(i) && lum(c) > 66 && r - g <= 33 && r - b >= 11 && r - b <= 62) bg[i] = 1; } // tiles left round the boots, silver and steel excepted
  // thin grout lines left on the ground: wear them away, then grow the boots back
  const gone = () => { const r = []; for (let i = 0; i < w * h; i++) if (!bg[i] && (i / w | 0) >= ground && near(i).some(j => j < 0 || bg[j])) r.push(i); return r; };
  const worn = []; for (let pass = 0; pass < 2; pass++) { const r = gone(); r.forEach(i => bg[i] = 1); worn.push(r); }
  for (let pass = 1; pass >= 0; pass--) worn[pass].filter(i => near(i).some(j => j >= 0 && !bg[j])).forEach(i => bg[i] = 0);
  // close the nicks the removal leaves in the silver rims
  { let m = Uint8Array.from(bg, v => 1 - v);
    const grow = v => { const n = Uint8Array.from(m); for (let i = 0; i < w * h; i++) if (m[i] !== v) for (const j of near(i)) if (j >= 0 && m[j] === v) { n[i] = v; break; } m = n; };
    for (let k = 0; k < 4; k++) grow(1); for (let k = 0; k < 4; k++) grow(0);
    for (let i = 0; i < w * h; i++) if (m[i] && bg[i] && near(i).some(j => j >= 0)) bg[i] = 0; }
  // pieces of a neighbouring figure inside this box
  for (const [ex0, ey0, ex1, ey1] of ERASE[name] || []) for (let y = ey0; y < ey1; y++) for (let x = ex0; x < ex1; x++) if (x >= x0 && x < x1 && y >= y0 && y < y1) bg[(y - y0) * w + x - x0] = 1;
  if (LEGS[name]) { const [vx, vy, from, ...shapes] = LEGS[name], polys = shapes.map(t => t.split(' ').map(p => p.split(',').map(Number)));
    for (let i = 0; i < w * h; i++) { const X = (x0 + i % w + .5 - vx) * 4, Y = (y0 + (i / w | 0) + .5 - vy) * 4; if (Y < from) continue;
      const c = rgb(i), [r, g, b] = c, paper = lum(c) > 190 && r - b >= 8 && r - b <= 48 && r - g <= 22;
      bg[i] = !(paper && from) && polys.some(p => inside(p, X, Y)) ? 0 : 1; } }
  if (KEEP[name]) { const [vx, vy, ...shapes] = KEEP[name], polys = shapes.map(t => t.split(' ').map(p => p.split(',').map(Number)));
    for (let i = 0; i < w * h; i++) if (polys.some(p => inside(p, (x0 + i % w + .5 - vx) * 6, (y0 + (i / w | 0) + .5 - vy) * 6))) bg[i] = 0; }
  // background seen through a gap inside a traced outline: clear only the pale pixels there
  for (const [hx0, hy0, hx1, hy1] of HOLES[name] || []) for (let i = 0; i < w * h; i++) { const x = x0 + i % w, y = y0 + (i / w | 0), c = rgb(i); if (x >= hx0 && x < hx1 && y >= hy0 && y < hy1 && lum(c) > 165 && c[0] - c[2] < 55) bg[i] = 1; }
  // a traced outline runs a few pixels wide: peel the pale paper fringe off its edge (silver is neutral, so it stays)
  if (LEGS[name] && !LEGS[name][2]) for (let pass = 0; pass < 6; pass++) { const r = []; for (let i = 0; i < w * h; i++) { const c = rgb(i); if (!bg[i] && lum(c) > 130 && c[0] - c[2] >= 8 && c[0] - c[2] < 55 && c[0] - c[1] < 24 && near(i).some(j => j < 0 || bg[j])) r.push(i); } r.forEach(i => bg[i] = 1); }
  const lab = new Int32Array(w * h), sizes = [0];
  for (let i = 0; i < w * h; i++) if (!lab[i] && !bg[i]) { const id = sizes.length, c = [i]; lab[i] = id;
    for (let k = 0; k < c.length; k++) { const x = c[k] % w, y = c[k] / w | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy, j = Y * w + X; if (X >= 0 && X < w && Y >= 0 && Y < h && !lab[j] && !bg[j]) { lab[j] = id; c.push(j); } } }
    sizes.push(c.length); }
  const main = sizes.indexOf(Math.max(...sizes));
  const cut = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (lab[i] !== main) continue; const o = (y * w + (flip ? w - 1 - x : x)) * 4, s = at(i); img.copy(cut, o, s, s + 3); cut[o + 3] = 255; }
  const W2 = Math.round(w * size), H2 = Math.round(h * size);
  const out = size === 1 ? cut : execFileSync('ffmpeg', ['-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-i', '-', '-vf', `premultiply=inplace=1,scale=${W2}:${H2}:flags=lanczos,unpremultiply=inplace=1`, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { input: cut, maxBuffer: 1e8 });
  const solid = (x, y) => out[(y * W2 + x) * 4 + 3] > 180, count = y => { let n = 0; for (let x = 0; x < W2; x++) if (solid(x, y)) n++; return n; };
  let gy = H2 - 1, top = 0; while (gy > 0 && count(gy) < 4) gy--; while (top < H2 && !count(top)) top++;
  // pinned by the body, between the shoulders and the knees, so he does not slide as the legs move
  let sum = 0, m = 0; for (let y = top; y < top + (gy - top) * .6; y++) for (let x = 0; x < W2; x++) if (solid(x, y)) { sum += x; m++; }
  return { w: W2, h: H2, out, fx: Math.round(sum / m), gy: gy + 1, top };
}
const used = Object.keys(FIG), frames = used.map(figure);
const ax = Math.max(...frames.map(f => f.fx)) + 1, ay = Math.max(...frames.map(f => f.gy)) + 1;
const w = ax + Math.max(...frames.map(f => f.w - f.fx)) + 1, h = ay + Math.max(...frames.map(f => f.h - f.gy)) + 1, cols = 4, rows = Math.ceil(frames.length / cols);
const atlas = Buffer.alloc(w * cols * h * rows * 4);
frames.forEach((f, n) => { for (let y = 0; y < f.h; y++) { const Y = (n / cols | 0) * h + ay - f.gy + y; if (Y >= 0 && Y < h * rows) f.out.copy(atlas, (Y * w * cols + (n % cols) * w + ax - f.fx) * 4, y * f.w * 4, (y + 1) * f.w * 4); } });
const raw = ['-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w * cols}x${h * rows}`, '-i', '-'];
const webp = execFileSync('ffmpeg', [...raw, '-c:v', 'libwebp', '-q:v', '90', '-f', 'webp', '-'], { input: atlas, maxBuffer: 1e8 });
const id = k => used.indexOf(k), map = v => Array.isArray(v) ? v.map(map) : id(v);
// one set for facing right (side view) and one for facing left (front view), so the art is never mirrored in play
const set = (stand, walk, wind, strike, swing, back) => { const one = [stand], hit = [[wind], swing], again = [[back], swing.slice().reverse()];
  const a = { idle: one, stance: one, walk, run: walk, charge: strike, attack: hit, attack2: again, attack3: hit, skill: hit, leap: hit, dash: hit, spin: hit, ult: hit, hit: stand, down: one, win: wind, fidget: one, tired: one, block: one, rage: hit[0], drink: one };
  return Object.fromEntries(Object.entries(a).map(([k, v]) => [k, map(v)])); };
const out = `PACKS.top=${JSON.stringify({ img: 'data:image/webp;base64,' + webp.toString('base64'), w, h, cols, ax, ay, hgt: frames[0].gy - frames[0].top, smooth: 1, snap: 1, step: 7, bob: 2, anim: set('s1', ['s1', 's2', 's3', 's4'], 'raise', 's1', ['cut', 'thru', 'thru'], 'wind'), animL: set('w1', ['w1', 'w2', 'w3', 'w4', 'w5'], 'raise', 'strike', ['strike'], 'wind') })};`;
if (preview) fs.writeFileSync(path.join(preview, 'atlas-top.png'), execFileSync('ffmpeg', [...raw, '-f', 'lavfi', '-i', `color=0x406040:s=${w * cols}x${h * rows}`, '-filter_complex', '[1][0]overlay', '-frames:v', '1', '-f', 'image2pipe', '-c:v', 'png', '-'], { input: atlas, maxBuffer: 1e8 }));
const game = path.join(__dirname, '..', 'The Last Footman.html');
let s = fs.readFileSync(game, 'utf8');
const nl = s.includes('\r\n') ? '\r\n' : '\n', A = '// TOP SHEETS start', Z = '// TOP SHEETS end', block = A + nl + out + nl + Z;
if (s.includes(A)) s = s.slice(0, s.indexOf(A)) + block + s.slice(s.indexOf(Z) + Z.length);
else { const m = '// BRONZE SHEETS end', i = s.indexOf(m); if (i < 0) throw new Error('anchor'); s = s.slice(0, i + m.length) + nl + block + s.slice(i + m.length); }
fs.writeFileSync(game, s);
console.log(used.length, 'frames', w, h, 'kb', out.length >> 10);
