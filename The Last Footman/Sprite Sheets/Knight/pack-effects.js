// Usage: node pack-effects.js .   -> knight-fx.jpg, knight-fx.json, icon-*.jpg
const { execFileSync } = require('child_process'), fs = require('fs'), dir = process.argv[2];
const load = f => execFileSync('ffmpeg', ['-v', 'error', '-i', dir + '/' + f, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1e8 });
const A = load('Knight VFX.jpg'), B = load('Knight VFX Strips.jpg'), W = 1344;
const list = { arc: [A, 55, 45, 335, 182], ring: [A, 345, 45, 662, 182], thrust: [A, 710, 40, 985, 196], crack: [A, 1010, 45, 1318, 187], beam: [A, 360, 245, 662, 366], rune: [A, 700, 232, 975, 368], pillar: [A, 992, 215, 1340, 560], claw: [A, 210, 601, 452, 752], lion: [A, 895, 580, 1212, 752],
  burst: [B, 270, 48, 432, 228], dome: [B, 450, 60, 660, 228], nova: [B, 920, 68, 1082, 222], dust: [B, 1112, 62, 1300, 222], lionFade: [B, 800, 312, 1062, 500], embers: [B, 1112, 320, 1288, 492], ghost: [B, 80, 560, 305, 742], flare: [B, 888, 540, 1064, 742] };
const AW = 1024, boxes = {}; let x = 0, y = 0, h = 0;
for (const [k, [, x0, y0, x1, y1]] of Object.entries(list)) { const w = x1 - x0, hh = y1 - y0; if (x + w > AW) { x = 0; y += h; h = 0; } boxes[k] = [x, y, w, hh]; x += w; h = Math.max(h, hh); }
const AH = y + h, out = Buffer.alloc(AW * AH * 3);
for (const [k, [img, x0, y0]] of Object.entries(list)) { const [bx, by, w, hh] = boxes[k];
  for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) { const s = ((y0 + j) * W + x0 + i) * 3, t = ((by + j) * AW + bx + i) * 3;
    // crush the near-black noise, and feather the box edge so no rectangle ever shows
    const edge = Math.min(1, Math.min(i, w - 1 - i, j, hh - 1 - j) / 8);
    for (let c = 0; c < 3; c++) out[t + c] = Math.max(0, img[s + c] - 14) * 255 / 241 * edge; } }
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', AW + 'x' + AH, '-i', '-', '-q:v', '4', dir + '/knight-fx.jpg'], { input: out });
fs.writeFileSync(dir + '/knight-fx.json', JSON.stringify(boxes));
const icon = (name, crop, size) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', dir + '/Knight HUD.jpg', '-vf', 'crop=' + crop + ',scale=' + size + ':flags=lanczos', '-q:v', '4', dir + '/' + name + '.jpg']);
icon('icon-attack', '180:180:52:290', '72:72'); icon('icon-strike', '180:180:476:290', '72:72'); icon('icon-super', '180:180:1112:290', '72:72'); icon('icon-potion', '78:78:1017:612', '56:56');
icon('knight-portrait', '182:168:150:66', '104:96');
console.log(AW + 'x' + AH, fs.statSync(dir + '/knight-fx.jpg').size);
