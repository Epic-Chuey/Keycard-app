// Cuts the Pale Revenant sheet (Revenant/revenant-3.jpg, dark flat backdrop) into PACKS.revenant, recolouring it.
// Kaelen's portraits are the same close-ups left in their own colours (PACKS.kaelen).
// Usage, from the game folder: node "Sprite Sheets/cut-revenant.js" [previewDir]
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const preview = process.argv[2], W = 1248, H = 832;
const img = execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(__dirname, 'Revenant', 'revenant-3.jpg'), '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1e8 });
const px = (x, y, c) => img[(y * W + x) * 4 + c], lum = (x, y) => (px(x, y, 0) + px(x, y, 1) + px(x, y, 2)) / 3;
// figures: left, top, right, bottom on the sheet (read by eye)
const BOX = {
  i0: [248, 8, 436, 194], i1: [442, 8, 634, 194], i2: [642, 8, 832, 194], i3: [846, 8, 1038, 194],
  m0: [68, 222, 260, 349], m1: [258, 210, 444, 349], m2: [472, 199, 638, 349], m3: [646, 208, 838, 349], m4: [856, 199, 1018, 349], m5: [1032, 234, 1216, 349],
  a0: [95, 357, 252, 506], a1: [260, 353, 445, 506], a2: [450, 353, 648, 506], a3: [648, 353, 848, 506], a4: [852, 353, 1032, 506], a5: [1018, 353, 1218, 506],
  k: [250, 692, 462, 822],
};
const GRAIN = +process.env.GRAIN || 7, STEP = +process.env.STEP || 5;
function figure(name) {
  const [x0, y0, x1, y1] = BOX[name], w = x1 - x0, h = y1 - y0;
  // backdrop: grey, smooth, and reachable from the edge of the box without crossing an outline
  const smooth = (x, y) => { let m = 0; const l = lum(x, y); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) m = Math.max(m, Math.abs(lum(Math.min(W - 1, Math.max(0, x + dx)), Math.min(H - 1, Math.max(0, y + dy))) - l)); return m <= GRAIN; };
  const grey = (x, y) => { const r = px(x, y, 0), g = px(x, y, 1), b = px(x, y, 2), l = (r + g + b) / 3; return Math.max(r, g, b) - Math.min(r, g, b) < 14 && l > 16 && l < 96; };
  const bg = new Uint8Array(w * h), q = [];
  const seed = i => { if (!bg[i]) { bg[i] = 1; q.push(i); } };
  for (let i = 0; i < w * h; i++) if ((i % w === 0 || i % w === w - 1 || i < w || i >= w * (h - 1)) && grey(x0 + i % w, y0 + (i / w | 0))) seed(i);
  for (let k = 0; k < q.length; k++) { const c = q[k], x = c % w, y = c / w | 0; for (const j of [x ? c - 1 : -1, x < w - 1 ? c + 1 : -1, c - w, c + w]) if (j >= 0 && j < w * h && !bg[j]) { const X = x0 + j % w, Y = y0 + (j / w | 0); if (grey(X, Y) && smooth(X, Y) && Math.abs(lum(X, Y) - lum(x0 + x, y0 + y)) <= STEP) seed(j); } }
  // pockets of backdrop closed in by the legs, an arm or the cloak: the lit floor behind him is paler than his clothes
  { const seen = new Uint8Array(w * h), open = i => { const X = x0 + i % w, Y = y0 + (i / w | 0); return !bg[i] && grey(X, Y) && smooth(X, Y) && lum(X, Y) > 33; };
    for (let i = 0; i < w * h; i++) if (!seen[i] && open(i)) { const c = [i]; seen[i] = 1; for (let k = 0; k < c.length; k++) { const j0 = c[k], x = j0 % w; for (const j of [x ? j0 - 1 : -1, x < w - 1 ? j0 + 1 : -1, j0 - w, j0 + w]) if (j >= 0 && j < w * h && !seen[j] && open(j)) { seen[j] = 1; c.push(j); } } if (c.length >= 40) c.forEach(j => bg[j] = 1); } }
  // the sheet's own lettering behind the kneeling figure
  if (name === 'k') for (let y = 0; y < 768 - y0; y++) for (let x = 0; x < 292 - x0; x++) bg[y * w + x] = 1;
  // take the one-pixel fringe the smoothness test leaves behind
  for (let pass = 0; pass < 4; pass++) { const add = []; for (let i = 0; i < w * h; i++) if (!bg[i] && grey(x0 + i % w, y0 + (i / w | 0)) && lum(x0 + i % w, y0 + (i / w | 0)) > 30) { const x = i % w; let n = 0; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < w * h && bg[j]) n++; if (n >= (pass < 2 ? 1 : 2)) add.push(i); } add.forEach(i => bg[i] = 1); }
  // keep the figure and what belongs to it; drop loose specks and neighbours poking into the box
  { const seen = new Uint8Array(w * h), groups = []; for (let i = 0; i < w * h; i++) if (!bg[i] && !seen[i]) { const c = [i]; seen[i] = 1; for (let k = 0; k < c.length; k++) { const x = c[k] % w, y = c[k] / w | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const X = x + dx, Y = y + dy, j = Y * w + X; if (X >= 0 && X < w && Y >= 0 && Y < h && !bg[j] && !seen[j]) { seen[j] = 1; c.push(j); } } } groups.push(c); }
    const big = Math.max(...groups.map(g => g.length)); for (const g of groups) if (g.length < big * .04) g.forEach(j => bg[j] = 1); }
  // flipped left to right: the sheet faces left, heroes face right
  const out = Buffer.alloc(w * h * 4), legs = []; let gy = 0, top = h;
  for (let y = 0; y < h; y++) { let c = 0; for (let x = 0; x < w; x++) { if (bg[y * w + x]) continue; const o = (y * w + (w - 1 - x)) * 4; out[o] = px(x0 + x, y0 + y, 0); out[o + 1] = px(x0 + x, y0 + y, 1); out[o + 2] = px(x0 + x, y0 + y, 2); out[o + 3] = 255; c++; } if (c > 2) { gy = y; if (y < top) top = y; } }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; if (out[o + 3] !== 255) continue; let n = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || X >= w || Y < 0 || Y >= h || !out[(Y * w + X) * 4 + 3]) n++; } if (n) out[o + 3] = n > 1 ? 120 : 190; }
  // stand him by his boots, not by cloak or blade
  for (let y = gy - 14; y <= gy; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; if (out[o + 3] && out[o] + out[o + 1] + out[o + 2] < 170) legs.push(x); }
  legs.sort((a, b) => a - b);
  return { w, h, out, fx: legs.length ? legs[legs.length >> 1] : w >> 1, gy: gy + 1, top };
}

// ---------- the Pale Revenant's colours: silver hair, ice-blue eyes, a midnight coat ----------
const HAIR = [[[78.3,33.3],[96.7,20],[121.7,20.7],[122.7,10],[131.7,2.7],[145,6.7],[152.7,16],[146.7,22],[138.3,20.7],[131,23.3],[129.3,32.7],[132.3,38],[143.3,35.3],[141.7,41.3],[132.7,42],[125,36],[121.7,44],[115,39.3],[100,42.7],[81.7,44]],[[91,35],[111,20],[141,20.7],[142.7,10],[151,2.7],[166,6.7],[173.7,16],[167.7,22],[158.3,20.7],[150.3,23.3],[149,32.7],[151.7,38],[162.7,35.3],[161,41.3],[151.7,42],[144.3,36],[141,44],[134.3,39.3],[117.7,42.7],[94.3,45]],[[93.7,35],[112,19.3],[142,20.7],[143.7,9.3],[152,2.7],[167,6.7],[172.7,16.7],[167,22],[158,20.7],[150,23.3],[148.7,32.7],[151.3,38],[162,35.3],[160.3,41.3],[151.3,42],[143.7,36],[140.3,44],[133.7,39.3],[117,42.7],[95.3,45]],[[78.3,36],[96.7,22],[122.7,21.7],[124,10.7],[132.7,4],[146.7,8],[154,17.3],[148.3,23.3],[140,21.3],[132.3,24],[130.7,33.3],[133.3,39.3],[144.7,36],[142.7,42.7],[134,43.3],[126.7,37.3],[123.3,45.3],[116,40.7],[100,44],[80,46]],[[111,65],[124.3,56.7],[159.3,56.7],[161,63.3],[167.7,57.3],[181,58.7],[181.7,71.7],[174.3,69.3],[167,72.7],[164.3,81.7],[167.7,86],[174.3,81.7],[171.7,87.3],[163.7,86],[160.3,78.3],[147.7,77.3],[134.3,79.3],[112.7,76.7]],[[88.7,45],[112,39.3],[165.3,39.3],[178.7,40],[196,45],[196,56.7],[188.7,50],[182.7,53.3],[182,62.7],[185.3,76.7],[178.7,76],[174.7,63.3],[165.3,60.7],[128.7,60],[90.3,55]],[[116.7,61.7],[126.7,52.7],[156.7,52.7],[168.3,51.7],[185,57.3],[185.3,68.3],[178.3,65],[170.7,68.3],[168.3,77.3],[175,80],[172.7,83.3],[165,81.3],[162.7,71.7],[146.7,68.3],[118.3,68.3]],[[121.7,72.7],[134.3,64],[166,65],[174.3,62.7],[189.3,64],[196,71.7],[194.3,80],[187,77.3],[179.3,80.7],[174.3,90],[181.7,92.7],[178.3,96.7],[170.3,94],[167.7,83.3],[151,81.7],[123.7,83.3]],[[118.7,81.7],[135.3,75],[163.7,76],[172,73.3],[187,75.3],[192.7,85],[187,89.3],[181.3,86],[173.7,89.3],[171.3,98.3],[178.7,100.7],[174.7,104],[167.3,101.3],[163.7,93.3],[142,95],[120.3,96.7]],[[88.3,80],[100,63.3],[126.7,63.3],[140,62.7],[144,71.7],[142.7,83.3],[135,78.3],[130,84],[128.3,95],[132.7,100],[129.3,106.7],[120,96.7],[113.3,86.7],[90,95]],[[64.3,61.7],[84.3,59.3],[117.7,60],[127.7,57.3],[142.7,63.3],[142.7,71.7],[134.3,67.3],[127,70.7],[126,80],[134.3,87.3],[129.3,90.7],[121,85],[117.7,78.3],[104.3,80],[66,81.7]],[[83.7,78.3],[98.7,65],[135.3,63.3],[148.7,61.7],[161.3,66.7],[160.3,74],[152,69.3],[144.7,72.7],[142.7,81.7],[151.3,88.3],[146,91.7],[138,86],[133.7,80],[115.3,86.7],[85.3,87.3]],[[70,71.7],[86.7,50],[110,41.7],[126.7,42.7],[131.7,50],[123.3,49.3],[116,52.7],[115,63.3],[120,68.3],[115,71.7],[108.3,65],[100,71.7],[71.7,83.3]],[[39.3,61.7],[61,45],[87.7,53.3],[99.3,48.3],[116,47.3],[124.3,56.7],[119.3,61.7],[112.7,59.3],[105,63.3],[103.7,71.7],[107.7,77.3],[116,71.7],[114.3,80],[104.3,80],[97.7,70],[76,68.3],[44.3,77.3]],[[55.3,61.7],[78.7,47.3],[102,56.7],[112,49.3],[127,50.7],[135.3,60],[130.3,66.7],[124.7,64],[117,67.3],[116,76],[120.3,80.7],[127,76.7],[124.7,83.3],[116,83.3],[109.3,74],[88.7,71.7],[57,76]],[[55,78.3],[66.7,40],[100,35],[126.7,37.3],[143.3,55],[145,65],[136,61.7],[126.7,65],[125,75],[130,80],[137.3,76],[135,83.3],[126,84],[119.3,75],[115,66.7],[96.7,71.7],[58.3,81.7]],[[124.3,40],[147.7,37.3],[161,46.7],[162.7,63.3],[176,66.7],[182.7,78.3],[180.3,87.3],[174.3,79.3],[166,80],[161.7,84],[164.3,92.7],[158.3,90.7],[152.7,75],[141,70],[126,56.7]]];
const EYES = [[137.7,24],[158.3,24.3],[159.3,24],[140,24],[173.7,71.3],[187.3,54],[175,68],[182.7,81.3],[178.7,90],[133.3,83.3],[133.7,71.3],[150.3,72.7],[124,52.3],[114.3,64.3],[125.3,68],[132.7,65.3],[167.7,84]];
const inside = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [d, e] = p[j]; if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const clamp = t => Math.max(0, Math.min(1, t));
function paint(r, g, b, hair) {
  const L = (r + g + b) / 3, skin = r - b > 28 && g > r * .55 && L > 55;
  if (skin) return [r * 1.02, g * 1.02, b * 1.07]; // a shade paler
  if (hair && L < 105) { const t = Math.pow(clamp((L - 4) / 62), .72); return t < .5 ? mix([34, 40, 62], [150, 164, 196], t * 2) : mix([150, 164, 196], [244, 248, 255], t * 2 - 1); }
  if (r > 30 && g < r * .62 && b < r * .8) return [r * .28, r * .8, Math.min(255, r * 1.35)]; // red lining to frost blue
  if (L < 80) return [L * .55 + 3, L * .82 + 7, L * 1.5 + 20];
  if (r - b < 38) return [L * .74 + 18, L * .95 + 22, Math.min(255, L * 1.08 + 48)]; // steel and sword light turn to ice
  return [r, g, b];
}
const put = (buf, o, c) => { buf[o] = Math.min(255, c[0]); buf[o + 1] = Math.min(255, c[1]); buf[o + 2] = Math.min(255, c[2]); };
function glowAt(buf, W2, H2, cx, cy, rad, core) {
  for (let y = Math.floor(cy - rad); y <= cy + rad; y++) for (let x = Math.floor(cx - rad); x <= cx + rad; x++) {
    if (x < 0 || y < 0 || x >= W2 || y >= H2) continue;
    const d = Math.hypot(x - cx, y - cy), o = (y * W2 + x) * 4; if (d > rad || !buf[o + 3]) continue;
    put(buf, o, mix([buf[o], buf[o + 1], buf[o + 2]], d <= core ? [225, 255, 255] : [40, 210, 255], d <= core ? .95 : .6 * (1 - d / rad)));
  }
}
function revenantFrame(atlas, AW, n, cw, ch, cols) {
  const ox = (n % cols) * cw, oy = (n / cols | 0) * ch, poly = HAIR[n];
  const edge = [];
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const o = ((oy + y) * AW + ox + x) * 4; if (!atlas[o + 3]) continue;
    put(atlas, o, paint(atlas[o], atlas[o + 1], atlas[o + 2], inside(poly, x + .5, y + .5)));
    if (x === 0 || y === 0 || x === cw - 1 || y === ch - 1 || !atlas[o - 1] || !atlas[o + 7] || !atlas[o - AW * 4 + 3] || !atlas[o + AW * 4 + 3]) edge.push([o, x]);
  }
  const [bx, by] = EYES[n];
  for (let y = Math.round(by + 2); y <= by + 8; y++) for (let x = Math.round(bx - 5); x <= bx + 2; x++) {
    const o = ((oy + y) * AW + ox + x) * 4, L = (atlas[o] + atlas[o + 1] + atlas[o + 2]) / 3;
    if (atlas[o + 3] && L < 80) put(atlas, o, mix([92, 102, 134], [214, 222, 240], clamp(L / 60)));
  }
  // a cold rim light down the silhouette
  for (const [o] of edge) put(atlas, o, mix([atlas[o], atlas[o + 1], atlas[o + 2]], [96, 196, 255], .55));
  glowAt(atlas, AW, atlas.length / 4 / AW, ox + bx, oy + by, 4.5, 1.1);
}
const list = s => s.split(' '), L = (a, b) => [list(a), list(b)];
const ANIM = { idle: list('i0 i1 i2 i3'), stance: list('i0 i1 i2 i3'), walk: list('m1 m2 m3 m2'), run: list('m0 m1 m2 m3'), charge: 'm3', hit: 'm5', down: list('m5 k'), win: list('a4 a5'),
  attack: L('a0', 'a2 a3'), attack2: L('a4', 'a2 a3'), attack3: L('a0 a1', 'a5 a3'), skill: L('a1', 'a2 a3'), leap: L('m2 m3', 'm4 m5'), dash: L('m1', 'm3'), spin: L('a2', 'a3'), ult: L('a1 a5', 'a2 a3'),
  fidget: list('i1 i2 i3'), tired: 'm5', block: list('a4 a5'), rage: list('a1 a5'), drink: 'i0' };
const used = [...new Set(Object.values(ANIM).flat(2))], frames = used.map(figure);
const ax = Math.max(...frames.map(f => f.fx)) + 1, ay = Math.max(...frames.map(f => f.gy)) + 1;
const w = ax + Math.max(...frames.map(f => f.w - f.fx)) + 1, h = ay + Math.max(...frames.map(f => f.h - f.gy)) + 1, cols = 5, rows = Math.ceil(frames.length / cols);
const atlas = Buffer.alloc(w * cols * h * rows * 4);
frames.forEach((f, n) => { for (let y = 0; y < f.h; y++) { const Y = (n / cols | 0) * h + ay - f.gy + y; if (Y >= (n / cols | 0) * h && Y < ((n / cols | 0) + 1) * h) f.out.copy(atlas, (Y * w * cols + (n % cols) * w + ax - f.fx) * 4, y * f.w * 4, (y + 1) * f.w * 4); } });
frames.forEach((f, n) => revenantFrame(atlas, w * cols, n, w, h, cols));
const png = (b, x, y) => execFileSync('ffmpeg', ['-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${x}x${y}`, '-i', '-', '-f', 'image2pipe', '-c:v', 'png', '-'], { input: b, maxBuffer: 1e8 });
if (preview) fs.writeFileSync(path.join(preview, 'atlas-revenant.png'), execFileSync('ffmpeg', ['-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w * cols}x${h * rows}`, '-i', '-', '-f', 'lavfi', '-i', `color=0x60a060:s=${w * cols}x${h * rows}`, '-filter_complex', '[1][0]overlay', '-frames:v', '1', '-f', 'image2pipe', '-c:v', 'png', '-'], { input: atlas, maxBuffer: 1e8 }));
console.log(used.length, 'frames', w, h, w * cols, h * rows);

// The close-ups twice over: as painted (Kaelen) and recoloured (the Revenant), who also gets silver brows and beard,
// lit eyes and a scar down through one of them.
const HEADS = [{"hair":[[75,15],[110,0],[180,0],[202.5,35],[208,65],[208,135],[195,150],[185,145],[180,125],[186,100],[184,65],[177.5,47.5],[165,35],[150,37.5],[140,45],[131,65],[107.5,85],[100,100],[95,87.5],[82.5,62.5],[74,75],[75,100],[85,115],[80,130],[55,140],[30,150],[0,160],[0,125],[30,110],[55,75]],"beard":[[95,97.5],[107.5,115],[122.5,120],[135,116],[165,120],[172.5,112.5],[167.5,145],[152.5,159],[130,157.5],[112.5,145],[97.5,125]],"eyes":[[131,83],[167.5,87]],"mouth":[142.5,131]},{"hair":[[52,5],[82,0],[152,0],[179.5,22.5],[192,55],[207,125],[207,165],[187,160],[172,130],[164.5,95],[167,75],[149.5,70],[142,95],[132,105],[129.5,65],[112,45],[87,30],[64.5,40],[52,70],[44.5,100],[52,140],[37,150],[32,115],[27,75],[32,40]],"beard":[[52,87.5],[64.5,120],[79.5,122.5],[104.5,125],[117,112.5],[137,95],[137,130],[122,152.5],[97,162.5],[74.5,155],[62,135]],"eyes":[[56,88],[98,90]],"mouth":[82,134]},{"hair":[[64,20],[84,0],[159,0],[184,20],[196.5,50],[208,100],[208,165],[191.5,150],[184,115],[191.5,85],[179,72.5],[169,95],[159,107.5],[151.5,65],[134,40],[109,30],[89,40],[76.5,70],[71.5,100],[76.5,130],[61.5,150],[54,110],[54,65]],"beard":[[79,90],[89,120],[104,122.5],[129,125],[144,112.5],[166.5,97.5],[166.5,125],[149,150],[124,162.5],[101.5,155],[86.5,135]],"eyes":[[81.5,88],[123,89]],"mouth":[106.5,134]},{"hair":[[66,30],[91,2.5],[126,0],[208,0],[208,60],[191,70],[181,100],[171,90],[176,60],[158.5,47.5],[138.5,35],[116,35],[96,42.5],[86,65],[76,95],[86,125],[73.5,130],[66,90],[62,55]],"beard":[[91,87.5],[101,117.5],[116,120],[146,117.5],[161,102.5],[178.5,92.5],[176,130],[153.5,150],[128.5,152.5],[108.5,142.5],[96,120]],"eyes":[[96,83.5],[136,80]],"mouth":[123.5,127.5]}];
const oval = (x, y, [cx, cy], rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;
// the backdrop is the smooth grey reached from the top and sides, so hair highlights are never taken for it
function backdrop(buf, W2, H2) {
  const bg = new Uint8Array(W2 * H2), todo = [];
  const grey = i => { const r = buf[i * 4], g = buf[i * 4 + 1], b = buf[i * 4 + 2], L = (r + g + b) / 3; return L > 30 && L < 115 && b - r < 14 && Math.abs(r - g) < 9; };
  const add = (i, from) => { if (bg[i] || !grey(i)) return; if (from >= 0) for (let c = 0; c < 3; c++) if (Math.abs(buf[i * 4 + c] - buf[from * 4 + c]) > 5) return; bg[i] = 1; todo.push(i); };
  for (let x = 0; x < W2; x++) add(x, -1);
  for (let y = 0; y < H2; y++) { add(y * W2, -1); add(y * W2 + W2 - 1, -1); }
  while (todo.length) { const i = todo.pop(), x = i % W2; if (x) add(i - 1, i); if (x < W2 - 1) add(i + 1, i); if (i >= W2) add(i - W2, i); if (i < W2 * (H2 - 1)) add(i + W2, i); }
  return bg;
}
function paleFace(buf, W2, H2, h) {
  const bg = backdrop(buf, W2, H2), mask = new Float32Array(W2 * H2), skinAt = new Uint8Array(W2 * H2);
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    const i = y * W2 + x, r = buf[i * 4], g = buf[i * 4 + 1], b = buf[i * 4 + 2], L = (r + g + b) / 3, beard = inside(h.beard, x, y);
    skinAt[i] = r - b > 14 && r > 52 && (!beard || L > 82) ? 1 : 0;
    if (!bg[i] && !skinAt[i] && L < 150 && (beard || inside(h.hair, x, y)) && !h.eyes.some(e => oval(x, y, e, 14, 6)) && !oval(x, y, h.mouth, 17, 4)) mask[i] = 1;
  }
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    const i = y * W2 + x, o = i * 4, r = buf[o], g = buf[o + 1], b = buf[o + 2], L = (r + g + b) / 3;
    if (bg[i]) { const d = clamp(1 - Math.hypot(x - 104, y - 70) / 150); put(buf, o, mix([6, 9, 24], [44, 112, 182], d * d * 1.3 * clamp(L / 80))); continue; }
    // feathered, so the edge of the silver never shows as a line
    let t = 0, n = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const u = x + dx, v = y + dy; if (u >= 0 && v >= 0 && u < W2 && v < H2) { t += mask[v * W2 + u]; n++; } }
    t = skinAt[i] ? 0 : clamp(t / n * 1.5) * (mask[i] ? 1 : .5);
    const own = skinAt[i] ? [r * 1.02, g * 1.03, b * 1.1] : paint(r, g, b, false);
    put(buf, o, t ? mix(own, paint(Math.min(r, L), L, Math.max(b, L), true), t) : own);
  }
  // an old scar: thin, a little crooked, broken where it crosses the eye
  const [ex, ey] = h.eyes[1], cut = [[ex + 6, ey - 16], [ex + 3, ey - 10], [ex + 3, ey - 6], [ex - 1, ey + 7], [ex - 1, ey + 12], [ex - 5, ey + 19]];
  for (let k = 0; k < cut.length - 1; k++) for (let t = 0; t <= 1; t += .1) {
    const x = cut[k][0] + (cut[k + 1][0] - cut[k][0]) * t, y = cut[k][1] + (cut[k + 1][1] - cut[k][1]) * t, end = clamp(Math.min(k + t, cut.length - 1 - k - t));
    if (Math.abs(y - ey) < 4) continue;
    for (const [dx, c, al] of [[0, [224, 160, 156], .55], [1, [96, 40, 52], .4]]) {
      const o = (Math.round(y) * W2 + Math.round(x + dx)) * 4;
      put(buf, o, mix([buf[o], buf[o + 1], buf[o + 2]], c, al * (.3 + .7 * end)));
    }
  }
  for (const [x, y] of h.eyes) glowAt(buf, W2, H2, x, y, 8, 1.8);
  return buf;
}
const jpeg = raw => 'data:image/jpeg;base64,' + execFileSync('ffmpeg', ['-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', '208x192', '-i', 'pipe:0', '-q:v', '3', '-f', 'image2pipe', '-c:v', 'mjpeg', '-'], { input: raw, maxBuffer: 1e8 }).toString('base64');
const crop = (file, x, y, w, h) => execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(__dirname, 'Revenant', file), '-vf', `crop=${w}:${h}:${x}:${y},hflip,scale=208:192:flags=lanczos`, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1e8 });
const crops = { calm: crop('revenant-3.jpg', 505, 683, 117, 108), focus: crop('revenant-2.jpg', 364, 622, 124, 114), resolve: crop('revenant-2.jpg', 520, 622, 124, 114), vigil: crop('revenant-2.jpg', 674, 622, 124, 114) };
const own = Object.fromEntries(Object.entries(crops).map(([k, v]) => [k, jpeg(v)]));
const faces = Object.fromEntries(Object.entries(crops).map(([k, v], i) => [k, jpeg(paleFace(Buffer.from(v), 208, 192, HEADS[i]))]));

const stand = frames[0], at = k => used.indexOf(k), map = v => Array.isArray(v) ? v.map(map) : at(v);
const anim = Object.fromEntries(Object.entries(ANIM).map(([k, v]) => [k, map(v)]));
const out = `PACKS.revenant=${JSON.stringify({ img: 'data:image/png;base64,' + png(atlas, w * cols, h * rows).toString('base64'), w, h, cols, ax, ay, hgt: stand.gy - stand.top, smooth: 1, snap: 1, thrust: 1, step: 9, tumble: 1, anim, bust: faces.calm, faces })};\nPACKS.kaelen=${JSON.stringify({ bust: own.calm, faces: own })};`;
const game = path.join(__dirname, '..', 'The Last Footman.html');
let s = fs.readFileSync(game, 'utf8');
const nl = s.includes('\r\n') ? '\r\n' : '\n', A = '// REVENANT SHEET start', Z = '// REVENANT SHEET end', block = A + nl + out + nl + Z;
if (s.includes(A)) s = s.slice(0, s.indexOf(A)) + block + s.slice(s.indexOf(Z) + Z.length);
else { const m = '// HUNTER SHEET end', i = s.indexOf(m); if (i < 0) throw new Error('anchor'); s = s.slice(0, i + m.length) + nl + block + s.slice(i + m.length); }
fs.writeFileSync(game, s);
console.log('hgt', stand.gy - stand.top, 'kb', out.length >> 10);
