// Builds art/heroes/purple.webp from the four paintings in "Purple Knight/paintings".
// Each pose is traced as an outline on a zoomed crop, the backdrop left inside the outline is keyed out,
// and the glowing greatsword is painted into his fist where the painted pose has only the hilt.
// Atlas: 6 columns, every pose faces right (the game mirrors it). Needs ffmpeg.
// Run: node "Sprite Sheets/cut-purple.js" [preview.png]
const { execFileSync } = require('child_process');
const path = require('path');
const dir = path.join(__dirname, 'Purple Knight', 'paintings');
const FW = 520, FH = 420, AX = 230, AY = 375, COLS = 6, BODY = 250;

const paint = {};
const load = n => paint[n] || (paint[n] = execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(dir, n + '.jpg'), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 26 }));
const PW = 1248, PH = 832;

// outline: points on a crop of painting `img` taken at (ox,oy) and zoomed `z` times
const POSES = {
  hero: { img: 4, ox: 300, oy: 0, z: 2, key: 22, pts: `668,48 682,130 715,165 740,195 758,180 750,215 752,290 740,330 770,305 810,345 840,330 885,275 893,330 925,360 945,390 960,440 975,520 978,620 968,700 1030,700 1000,735 985,760 990,800 995,860 960,900 940,930 930,990 900,1010 880,1000 905,1060 925,1130 950,1230 960,1330 985,1420 1000,1500 985,1560 990,1600 930,1600 880,1570 865,1540 850,1590 880,1630 860,1655 800,1645 770,1600 750,1520 735,1420 715,1300 690,1200 660,1300 640,1420 600,1520 580,1664 540,1664 520,1570 500,1520 460,1520 420,1560 330,1590 220,1640 150,1610 130,1560 75,1545 90,1480 45,1440 70,1370 30,1310 55,1240 25,1180 80,1135 170,1050 240,960 290,850 330,730 300,690 300,650 345,600 380,540 400,480 430,450 480,320 500,380 520,390 560,350 620,330 610,300 600,240 598,190 612,215 625,190 650,150 662,100` },
  stand: { img: 4, ox: 848, oy: 60, z: 3, key: 17, mirror: 1, pts: `540,-30 558,9 582,3 576,30 582,78 565,100 600,95 640,80 645,110 665,140 660,180 675,230 680,280 690,320 680,350 665,362 650,350 640,300 628,290 610,330 620,380 620,420 640,470 630,500 640,540 660,590 662,612 610,615 605,580 590,540 565,480 545,420 530,450 520,500 500,545 500,585 440,590 408,585 412,570 450,550 455,500 450,460 435,440 450,390 450,330 455,290 425,295 395,290 382,275 385,250 405,240 428,244 450,225 470,180 465,150 440,145 460,110 500,100 510,72 504,27 525,6` },
  lungeA: { img: 4, ox: 848, oy: 60, z: 3, key: 17, mirror: 1, pts: `322,628 335,650 340,670 362,690 372,725 368,745 390,742 428,728 422,765 450,800 465,860 455,885 420,890 400,905 420,930 418,965 400,1000 425,1050 465,1105 520,1150 545,1172 480,1150 425,1140 457,1190 513,1277 505,1320 475,1347 447,1340 453,1283 400,1223 347,1173 320,1113 307,1177 290,1120 267,1107 237,1127 233,1157 213,1230 223,1275 180,1282 123,1268 130,1250 170,1230 165,1150 140,1100 140,1085 170,1065 210,1050 235,990 265,955 272,935 268,890 230,880 170,897 140,893 122,865 128,845 165,835 180,815 162,800 180,770 212,826 265,825 280,770 265,740 282,710 300,690 312,650` },
  lungeB: { img: 4, ox: 848, oy: 60, z: 3, key: 17, mirror: 1, pts: `928,643 937,680 958,690 977,672 970,720 985,750 1005,748 1032,745 1022,775 1058,810 1065,860 1050,880 1064,900 1040,930 1050,955 1030,990 1000,1000 1012,1050 990,1100 1030,1150 1058,1180 1010,1165 975,1150 1010,1200 1030,1250 1050,1300 1087,1325 1082,1348 1030,1367 998,1365 1015,1320 990,1260 960,1215 930,1180 920,1120 870,1090 830,1110 825,1150 845,1220 850,1262 800,1277 750,1272 750,1250 800,1235 795,1200 780,1150 743,1120 743,1085 775,1063 830,1048 850,990 880,950 885,915 870,900 830,890 770,902 733,900 726,875 735,853 765,850 780,820 768,800 782,770 805,842 800,850 850,855 865,820 870,800 890,780 880,750 885,720 905,690` },
  ready: { img: 3, ox: 820, oy: 240, z: 3, key: 22, mirror: 1, pts: `872,968 885,1010 915,1040 918,1085 940,1110 975,1135 1010,1150 1020,1185 1050,1215 1075,1240 1080,1280 1040,1300 1030,1330 1090,1360 1150,1390 1200,1410 1215,1440 1140,1440 1100,1450 1050,1430 1000,1440 1010,1530 990,1600 1000,1665 930,1672 920,1600 880,1520 860,1470 830,1520 800,1560 760,1620 700,1600 660,1610 600,1640 520,1660 430,1725 320,1748 300,1738 370,1660 450,1580 540,1480 600,1440 560,1420 500,1420 470,1400 450,1362 320,1372 200,1350 300,1328 400,1290 520,1250 620,1230 680,1180 710,1150 750,1135 790,1140 810,1120 800,1090 822,1050 845,1030 860,1000` },
  cast: { img: 3, ox: 820, oy: 240, z: 3, key: 16, mirror: 1, pts: `845,0 860,60 900,90 905,140 925,170 955,130 985,150 1010,200 1040,215 1060,250 1050,290 1070,300 1130,180 1165,170 1140,220 1095,300 1100,345 1060,360 1030,350 1020,380 1050,420 1040,460 1100,520 1180,580 1210,650 1180,700 1100,720 1150,780 1050,790 980,760 900,790 820,740 760,800 700,760 640,800 560,790 480,830 430,840 460,760 520,700 600,620 640,540 650,440 620,450 560,480 530,440 545,400 600,390 620,340 600,290 620,250 660,200 690,160 680,130 720,170 750,190 770,150 770,90 810,60 830,30` },
  leap: { img: 3, ox: 820, oy: 240, z: 3, key: 20, mirror: 0, pts: `185,275 200,330 225,340 235,390 230,420 300,450 330,500 340,560 420,570 455,558 455,592 420,602 370,600 330,610 300,590 290,650 300,700 300,760 270,800 290,860 320,900 320,950 340,990 320,1040 290,1052 280,1000 250,940 210,900 190,880 170,900 120,930 80,962 60,1010 30,1002 40,940 100,890 140,840 130,800 80,800 120,770 150,740 170,650 140,620 110,590 70,540 0,500 60,490 20,420 60,420 100,440 130,420 100,390 110,360 150,340 170,300` }
};

// height of the standing body in each painting, in source pixels (head to sole), so every pose comes out one size
const TALL = { hero: 800, stand: 193, lungeA: 193, lungeB: 193, ready: 232, cast: 250, leap: 250 };
const FOOT = { // anchor between the feet, in crop coordinates
  hero: [690, 1645], stand: [525, 598], lungeA: [300, 1270], lungeB: [905, 1310], ready: [800, 1640], cast: [800, 790], leap: [200, 1040] };

const inside = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const segDist = (poly, x, y) => { let d = 1e9; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [ax, ay] = poly[j], [bx, by] = poly[i], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(x - ax - dx * t, y - ay - dy * t)); } return d; };

// a cut-out: straight-alpha RGBA at source resolution, plus where its crop's origin lies
function cut(name) {
  const p = POSES[name], src = load(p.img);
  const poly = p.pts.split(' ').map(s => { const [x, y] = s.split(',').map(Number); return [p.ox + x / p.z, p.oy + y / p.z]; });
  const xs = poly.map(q => q[0]), ys = poly.map(q => q[1]);
  const x0 = Math.max(0, Math.floor(Math.min(...xs)) - 8), x1 = Math.min(PW, Math.ceil(Math.max(...xs)) + 8);
  const y0 = Math.max(0, Math.floor(Math.min(...ys)) - 8), y1 = Math.min(PH, Math.ceil(Math.max(...ys)) + 8);
  const w = x1 - x0, h = y1 - y0, img = Buffer.alloc(w * h * 4), dist = new Float32Array(w * h), inn = new Uint8Array(w * h);
  const rgb = (x, y) => { const o = (y * PW + x) * 3; return [src[o], src[o + 1], src[o + 2]]; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x; inn[i] = inside(poly, x0 + x + .5, y0 + y + .5); dist[i] = segDist(poly, x0 + x + .5, y0 + y + .5);
  }
  // near the outline, whatever matches the backdrop just outside it is backdrop
  const band = p.z === 2 ? 6 : 2.6, reach = band + 6;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, c = rgb(x0 + x, y0 + y);
    let a = inn[i] ? Math.min(1, .5 + dist[i]) : Math.max(0, .5 - dist[i]);
    if (a > 0 && dist[i] < band) {
      let best = 1e9;
      for (let dy = -reach; dy <= reach; dy += 2) for (let dx = -reach; dx <= reach; dx += 2) {
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const n = ny * w + nx; if (inn[n] || dist[n] < 1.5) continue;
        const b = rgb(x0 + nx, y0 + ny); best = Math.min(best, Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]));
      }
      // backdrop is the lighter violet; armour and its gold trim stay
      a *= Math.max(0, Math.min(1, (best - p.key * .6) / (p.key * .8)));
    }
    img.set([c[0], c[1], c[2], Math.round(a * 255)], i * 4);
  }
  // drop crumbs: keep what hangs together with the main body
  const seen = new Int32Array(w * h), sizes = [0];
  for (let i = 0; i < w * h; i++) {
    if (seen[i] || img[i * 4 + 3] < 90) continue;
    const id = sizes.length, q = [i]; seen[i] = id;
    for (let k = 0; k < q.length; k++) { const j = q[k], x = j % w; for (const n of [x ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w]) if (n >= 0 && n < w * h && !seen[n] && img[n * 4 + 3] >= 90) { seen[n] = id; q.push(n); } }
    sizes.push(q.length);
  }
  const big = Math.max(...sizes);
  for (let i = 0; i < w * h; i++) if (seen[i] && sizes[seen[i]] < big * .03) img[i * 4 + 3] = 0;
  return { img, w, h, x0, y0, p };
}

const cuts = {}; for (const k in POSES) cuts[k] = cut(k);

// ---------- painting into a frame ----------
const over = (F, x, y, r, g, b, a) => {
  if (x < 0 || y < 0 || x >= FW || y >= FH || a <= 0) return;
  const o = (y * FW + x) * 4, da = F[o + 3] / 255, oa = a + da * (1 - a);
  F[o] = (r * a + F[o] * da * (1 - a)) / oa; F[o + 1] = (g * a + F[o + 1] * da * (1 - a)) / oa; F[o + 2] = (b * a + F[o + 2] * da * (1 - a)) / oa; F[o + 3] = oa * 255;
};
// where a crop point lands in the frame
const place = (name, cx, cy) => {
  const c = cuts[name], p = c.p, s = BODY / TALL[name], f = FOOT[name], m = p.mirror ? -1 : 1;
  return [AX + (cx - f[0]) / p.z * s * m, AY + (cy - f[1]) / p.z * s];
};
// stamp a pose. o: rot (radians, about the feet), sx, sy, dy, warp(x,y)->[x,y] in frame space (inverse), only(x,y)
function stamp(F, name, o = {}) {
  const c = cuts[name], p = c.p, s = BODY / TALL[name], f = FOOT[name];
  const fx = p.ox + f[0] / p.z - c.x0, fy = p.oy + f[1] / p.z - c.y0, m = p.mirror ? -1 : 1;
  const cos = Math.cos(o.rot || 0), sin = Math.sin(o.rot || 0);
  const get = (u, v, k) => (u < 0 || v < 0 || u >= c.w || v >= c.h) ? 0 : c.img[(v * c.w + u) * 4 + k];
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    if (o.only && !o.only(x, y)) continue;
    let r = 0, g = 0, b = 0, a = 0;
    for (const [ox, oy] of [[.25, .25], [.75, .25], [.25, .75], [.75, .75]]) {
      let px = x + ox - AX - (o.dx || 0), py = y + oy - AY - (o.dy || 0);
      if (o.rot) [px, py] = [px * cos + py * sin, -px * sin + py * cos];
      px /= o.sx || 1; py /= o.sy || 1;
      if (o.warp) [px, py] = o.warp(px, py);
      const u = fx + px * m / s - .5, v = fy + py / s - .5, u0 = Math.floor(u), v0 = Math.floor(v), du = u - u0, dv = v - v0;
      for (const [i, j, k] of [[0, 0, (1 - du) * (1 - dv)], [1, 0, du * (1 - dv)], [0, 1, (1 - du) * dv], [1, 1, du * dv]]) {
        const al = get(u0 + i, v0 + j, 3) / 255 * k / 4;
        a += al; r += get(u0 + i, v0 + j, 0) * al; g += get(u0 + i, v0 + j, 1) * al; b += get(u0 + i, v0 + j, 2) * al;
      }
    }
    if (a > .004) over(F, x, y, r / a, g / a, b / a, a);
  }
}

// the greatsword of the paintings: white-hot core, violet edge and lightning, gold winged guard
function sword(F, hx, hy, deg, len = 165) {
  const t = deg * Math.PI / 180, ux = Math.cos(t), uy = Math.sin(t);
  const G = [222, 180, 98], Gd = [112, 80, 44];
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    const dx = x + .5 - hx, dy = y + .5 - hy, u = dx * ux + dy * uy, v = -dx * uy + dy * ux, av = Math.abs(v);
    const s = u - 20, L = len - 20;   // along the blade
    // glow around the blade
    const half = s < 0 || s > L ? 0 : 9 * Math.min(1, (L - s) / 34) * (1 - s / L * .12);
    const gd = Math.hypot(Math.max(0, -s, s - L), Math.max(0, av - half));
    if (gd < 20) over(F, x, y, 168, 64, 255, .55 * Math.pow(1 - gd / 20, 2));
    for (const [freq, ph, amp] of [[.11, 0, 11], [.17, 2.1, 9]]) {   // two forks of lightning
      if (s > 6 && s < L - 8) { const lv = Math.sin(s * freq + ph) * amp + Math.sin(s * freq * 3.1 + ph) * 3; const d = Math.abs(v - lv); if (d < 2) over(F, x, y, 214, 150, 255, .75 * (1 - d / 2)); }
    }
    if (half > 0) {
      const edge = half - av;
      if (edge > -.5) {
        const k = av / half, col = k < .32 ? [255, 246, 255] : k < .68 ? mix([236, 196, 255], [176, 96, 246], (k - .32) / .36) : mix([150, 70, 228], [214, 170, 255], (k - .68) / .32);
        over(F, x, y, ...col, Math.min(1, edge + .5));
      }
    }
    // guard, with wings swept toward the blade
    const gu = u - 20 - (av / 30) ** 2 * 10, gw = av < 30 ? 6.5 * (1 - av / 42) : 0;
    if (gw && Math.abs(gu) < gw + 1) { const c = Math.abs(gu) > gw - 1.6 ? Gd : mix(G, Gd, av / 34); over(F, x, y, ...c, Math.min(1, gw + 1 - Math.abs(gu))); }
    if (Math.hypot(u - 20, v) < 4.6) over(F, x, y, ...(Math.hypot(u - 20, v) < 2.4 ? [206, 120, 255] : G), 1);
    // grip and pommel
    if (u < 15 && u > -15 && av < 4.2) over(F, x, y, ...(((u + 30) % 6) < 2 ? G : [66, 30, 92]), Math.min(1, 4.7 - av));
    const pm = Math.abs(u + 19) / 7 + av / 6; if (pm < 1.15) over(F, x, y, ...(pm > .72 ? Gd : G), Math.min(1, (1.15 - pm) * 5));
  }
}

// the long torn cape of the paintings, hung behind the poses that were painted without it.
// (x,y) is between his shoulders, `trail` how far the hem streams back, `lift` how high it flies
function cape(F, x, y, trail, lift, phase = 0) {
  const low = AY - 8 - lift, pts = [[x + 22, y], [x - 26, y - 4], [x - 46 - trail * .25, y + 52], [x - 58 - trail * .62, y + 116 - lift * .4]];
  // the torn hem, from the trailing corner back under him
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const u = i / n, hx = x - 62 - trail + (68 + trail) * u, tooth = i % 2 ? 0 : 17 + 7 * Math.sin(i * 2.3 + phase);
    pts.push([hx + Math.sin(i + phase) * 4, low - (1 - u) * lift * .7 + tooth - 14]);
  }
  pts.push([x + 16, y + 70]);
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, k)));
  for (let py = 0; py < FH; py++) for (let px = 0; px < FW; px++) {
    const cx = px + .5, cy = py + .5, d = segDist(pts, cx, cy), a = inside(pts, cx, cy) ? Math.min(1, .5 + d) : Math.max(0, .5 - d);
    if (!a) continue;
    const down = (cy - y) / Math.max(1, low - y), fold = Math.sin((cx - x) * .13 + down * (3 + trail * .03) * ((x - cx) / 40) + phase);
    let col = mix([34, 10, 56], [60, 20, 96], down * .7 + fold * .35);
    if (fold > .86) col = mix(col, [112, 50, 164], (fold - .86) * 6);
    if (d < 2.2 && a > .5) col = mix(col, [142, 66, 196], .7);   // the lit edge
    over(F, px, py, ...col, a);
  }
}

// a figure holding the sword: `fist` in its crop coordinates. The fist is stamped again over the grip.
function armed(F, name, fist, deg, o = {}, len) {
  const [hx0, hy0] = place(name, ...fist);
  const cos = Math.cos(o.rot || 0), sin = Math.sin(o.rot || 0);
  const px = (hx0 - AX) * (o.sx || 1), py = (hy0 - AY) * (o.sy || 1);
  const hx = AX + px * cos - py * sin + (o.dx || 0), hy = AY + px * sin + py * cos + (o.dy || 0);
  stamp(F, name, o);
  sword(F, hx, hy, deg, len);
  stamp(F, name, { ...o, only: (x, y) => Math.hypot(x - hx, y - hy) < 12 });
}

const FIST = { stand: [405, 262], lungeA: [150, 865], lungeB: [752, 878], leap: [435, 578] };
// walk: each leg below the hip swings and lifts; the body rises as the feet pass
const stride = (near, far, liftN, liftF) => (x, y) => {
  const hip = -105; if (y < hip) return [x, y];
  const t = (y - hip) / -hip, side = x >= 0, w = Math.min(1, Math.abs(x) / 12);
  return [x - (side ? near : far) * t * w, y + (side ? liftN : liftF) * t * w];
};

const frames = [];
const F = draw => { const f = Buffer.alloc(FW * FH * 4); draw(f); frames.push(f); };
// 0 idle, 1 idle breathing, 2 ready
F(f => stamp(f, 'hero'));
F(f => stamp(f, 'hero', { sy: 1.012, sx: .997 }));
F(f => stamp(f, 'ready'));
// 3-6 walk
for (const [n, far, ln, lf, bob] of [[20, -18, 0, 9, 0], [6, -4, 0, 17, -5], [-18, 20, 9, 0, 0], [-4, 6, 17, 0, -5]])
  F(f => { cape(f, AX - 8, AY - 192 + bob, 44 + bob * 2, 12 - bob, n * .25); armed(f, 'stand', FIST.stand, 38, { warp: stride(n, far, ln, lf), dy: bob }, 140); });
// 7-10 the big swing: wound back, overhead, through, low
F(f => { cape(f, AX - 6 + -9, AY - 184, 23, 7, 2.1); armed(f, 'lungeA', FIST.lungeA, -128, { rot: -.05 }); });
F(f => { cape(f, AX - 6 + 0, AY - 184, 36, 14, 1.2); armed(f, 'lungeA', FIST.lungeA, -74); });
F(f => { cape(f, AX - 6 + 21, AY - 184, 75, 26, 0.1); armed(f, 'lungeA', FIST.lungeA, -8, { rot: .08, dx: 6 }); });
F(f => { cape(f, AX - 6 + 37, AY - 184, 102, 35, 0.5); armed(f, 'lungeA', FIST.lungeA, 30, { rot: .14, dx: 10 }); });
// 11-14 drawn back, thrust, rising cut, low sweep
F(f => { cape(f, AX - 6 + -17, AY - 184, 20, 6, 2.8); armed(f, 'lungeB', FIST.lungeB, 168, { rot: -.06, dx: -6 }); });
F(f => { cape(f, AX - 6 + 31, AY - 184, 98, 29, 0.0); armed(f, 'lungeB', FIST.lungeB, 0, { rot: .1, dx: 12 }, 175); });
F(f => { cape(f, AX - 6 + 0, AY - 184, 36, 14, 0.9); armed(f, 'lungeB', FIST.lungeB, -56); });
F(f => { cape(f, AX - 6 + 15, AY - 184, 64, 23, 0.3); armed(f, 'lungeB', FIST.lungeB, 18, { rot: .06, dx: 4 }); });
// 15 block: the blade upright before him
F(f => { cape(f, AX - 18, AY - 190, 24, 6, 1); armed(f, 'stand', FIST.stand, -97, { rot: -.05 }, 170); });
// 16 cast, 17 in the air
F(f => stamp(f, 'cast'));
F(f => { cape(f, AX - 4, AY - 212, 70, 78, 3); armed(f, 'leap', FIST.leap, 22, { dy: -18 }, 150); });
// 18 struck, 19 spent, 20 fallen
F(f => { cape(f, AX - 40, AY - 186, 4, 4, 2); armed(f, 'stand', FIST.stand, 62, { rot: -.17, dx: -12 }, 140); });
F(f => stamp(f, 'ready', { sy: .9, rot: .08 }));
F(f => stamp(f, 'stand', { rot: -1.52, dx: 95, dy: -34, sx: .96 }));

const rows = Math.ceil(frames.length / COLS), atlas = Buffer.alloc(FW * COLS * FH * rows * 4);
frames.forEach((f, i) => { for (let y = 0; y < FH; y++) f.copy(atlas, ((Math.floor(i / COLS) * FH + y) * FW * COLS + (i % COLS) * FW) * 4, y * FW * 4, (y + 1) * FW * 4); });
// anything touching a frame's side means a blade or cape was cut off
frames.forEach((f, i) => { let n = 0; for (let y = 0; y < FH; y++) for (const x of [0, FW - 1]) n += f[(y * FW + x) * 4 + 3] > 120; for (let x = 0; x < FW; x++) n += f[x * 4 + 3] > 120; if (n) console.log('frame', i, 'clips', n); });
const out = path.join(__dirname, '..', 'art', 'heroes', 'purple.webp');
const ff = args => execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', (FW * COLS) + 'x' + (FH * rows), '-i', '-', ...args], { input: atlas });
ff(['-frames:v', '1', '-c:v', 'libwebp', '-quality', '90', '-pix_fmt', 'yuva420p', out]);
if (process.argv[2]) ff(['-vf', 'split[a][b];[a]drawbox=c=0x2a3a2a:t=fill[bg];[bg][b]overlay', '-frames:v', '1', process.argv[2]]);
console.log(JSON.stringify({ w: FW, h: FH, cols: COLS, ax: AX, ay: AY, frames: frames.length, bytes: require('fs').statSync(out).size }));
