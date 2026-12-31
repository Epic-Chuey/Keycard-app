// Cuts the painted effect sheet (4 x 4 on black) into art/fx/overlays.jpg and prints where each mark is.
// Needs ffmpeg. Run: node "Sprite Sheets/cut-vfx.js"  then paste the printed line over OVBOX in the game.
const { execFileSync } = require('child_process');
const path = require('path');
const src = path.join(__dirname, 'VFX', 'overlays.jpg');
const out = path.join(__dirname, '..', 'art', 'fx', 'overlays.jpg');
const NAMES = ['slashA', 'slashB', 'slashC', 'slashD', 'glint', 'wave', 'rings', 'sparks', 'comet', 'blade', 'lance', 'shards', 'star', 'hit', 'dust', 'puff'];
const [W, H] = execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', src]).toString().trim().split(',').map(Number);
const px = execFileSync('ffmpeg', ['-v', 'error', '-i', src, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 26 });
// the jpeg leaves a faint haze on the black, which would show as a box once added to the scene
for (let i = 0; i < px.length; i++) px[i] = px[i] < 14 ? 0 : px[i];
const cw = W / 4, ch = H / 4, box = {};
NAMES.forEach((n, i) => {
  const cx = (i % 4) * cw, cy = Math.floor(i / 4) * ch;
  let l = W, t = H, r = 0, b = 0;
  for (let y = cy; y < cy + ch; y++) for (let x = cx; x < cx + cw; x++) {
    const p = (y * W + x) * 3;
    if (Math.max(px[p], px[p + 1], px[p + 2]) > 40) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
  }
  box[n] = [l, t, r - l + 1, b - t + 1];
});
execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', W + 'x' + H, '-i', '-', '-q:v', '3', out], { input: px });
console.log('const OVBOX=' + JSON.stringify(box) + ';');
