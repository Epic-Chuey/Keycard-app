// Mira Coalhand. Hammer always in her right hand, tongs in her left, in both directions.
const MIRA_SHEET = sheetOf(['forge_hammer', 'inspect_work', 'quench_steam', 'talking'], { forge_hammer: { fps: 9 }, quench_steam: { fps: 7 }, inspect_work: { fps: 5 } });
const MIRA_MOODS = ['deadpan', 'unimpressed', 'focused_craft', 'dry_amusement'];
const hammerItem = (g, x, y, a, d) => {
  const [tx, ty] = polar(x, y, a + .9, 13, d);
  limb(g, '#7a5230', [[x, y], [tx, ty]], 2.5);
  g.save(); g.translate(tx, ty); g.rotate(-(a + .9) * d); shape(g, '#7f858d', [[-6, -4], [6, -4], [6, 3], [-6, 3]], 1.4); g.restore();
};
const tongsItem = (g, x, y, a, d) => {
  const [tx, ty] = polar(x, y, a + .35, 15, d);
  limb(g, '#565b63', [[x - 1, y - 1], [tx, ty - 1]], 1.6); limb(g, '#565b63', [[x + 1, y + 1], [tx, ty + 2]], 1.6);
  limb(g, '#ff9a2e', [[tx, ty], polar(tx, ty, a + 1.1, 12, d)], 2.6);
};
const MIRA_LOOK = {
  skin: '#c4875f', arm: '#5a4138', hand: '#3b2a24', torso: '#6e5a4a', legs: '#3d332c', legsFar: '#312924', boots: '#241a13', belt: '#2c1c10',
  rItem: hammerItem, lItem: tongsItem,
  backHair: (g, x, y, d) => { limb(g, '#7b2f16', [[x - d * 7, y - 4], [x - d * 13, y + 8], [x - d * 11, y + 20]], 6); for (const [i, j] of [[-12, 8], [-13, 14], [-10, 19]]) disc(g, '#ffb14a', x + i * d, y + j, 1.1, 1.1, 0); },
  hair: (g, x, y, d) => { shape(g, '#8c3a1a', [[x - 11, y - 2], [x - 9, y - 11], [x + d * 2, y - 13], [x + 10, y - 9], [x + 10, y - 2], [x + d * 5, y - 7], [x - d * 3, y - 6]]); disc(g, '#ffb14a', x - d * 4, y - 10, 1, 1, 0); },
  face: (g, x, y, d) => { g.fillStyle = '#3b2a2466'; g.fillRect(x + d * 4 - 3, y + 1, 6, 1.6); },
  // the apron, scorched along its lower edge
  body: (g, { sx, shY, hipY, hx }) => {
    shape(g, '#7a4a26', [[sx - 6, shY + 2], [sx + 6, shY + 2], [hx + 10, hipY + 16], [hx - 10, hipY + 16]], 1.4);
    shape(g, '#2a1710', [[hx - 10, hipY + 16], [hx - 8, hipY + 11], [hx - 4, hipY + 15], [hx, hipY + 10], [hx + 5, hipY + 15], [hx + 9, hipY + 12], [hx + 10, hipY + 16]], .6);
  }
};
const MIRA_POSES = {
  // frame 4 is the blow
  forge_hammer: (u, f) => ({ lean: [.1, -.05, -.15, .1, .45, .4, .25, .15][f], rArm: [[1.2, 2.2], [1.9, 2.9], [2.4, 3.3], [1.8, 2.5], [.85, 1.35], [.85, 1.4], [.9, 1.7], [1.05, 2]][f], lArm: [.75, 1.35] }),
  inspect_work: u => ({ bob: wave(u) * .5, squint: true, nod: -1, lArm: [1.25, 2.5], rArm: [.15, .35] }),
  quench_steam: (u, f) => ({ lean: .5, rArm: [.3, .7], lArm: [.75 + .05 * wave(u), .55 - f % 2 * .08] }),
  talking: talkPose({ rArm: [.45, .25], lArm: [.35, .9] })
};
const HIT_FRAME = 4;

class MiraCoalhand extends BaseNPC {
  constructor(at) {
    super({ id: 'mira', name: 'Mira Coalhand', title: 'Smith', bio: 'Her forge survived the sack because it was already on fire. Nothing has startled her since.',
      sheet: MIRA_SHEET, look: MIRA_LOOK, poses: MIRA_POSES, defaultAnim: 'forge_hammer', moods: MIRA_MOODS, animMood: { inspect_work: 'focused_craft', quench_steam: 'focused_craft', talking: 'deadpan' },
      portraitPose: { rArm: [.2, .3], lArm: [.1, .2] }, observationRadius: 180, ...at });
    this.sparkParticles = []; this.swings = []; this.temper = null; this.lastHit = -1;
  }
  available() { return unlocked('forge'); }
  get weaponsTemperedCount() { return npcState().mira.weaponsTemperedCount; }
  restAnim(player) { return this.inReach(player) ? 'talking' : 'forge_hammer'; }
  observePlayer(player, events, dt, world) {
    const now = this.t;
    if (this.near(player) && !this.temper) for (const e of events) {
      if (e.type === 'player:explosion' || e.type === 'player:fire_vfx') this.say('Good heat. Terrible aim. Keep it off the bellows.', 'inspect_work', 'boom', 10);
      if (e.type === 'player:attack') { this.swings = [...this.swings.filter(s => now - s < 4), now]; if (this.swings.length >= 4 && this.say('Edge sounds dull. Bring it over before you chip the tang.', 'inspect_work', 'edge', 18)) this.swings = []; }
    }
    if (Math.hypot(player.x - this.forge.x, (player.y - this.forge.y) * 1.8) < 42) this.say('Careful with the coals—actually, never mind. Worse has burned here.', 'forge_hammer', 'coals', 25);
    if (this.temper) this.stepTemper(dt, player, world);
    // sparks fly only on the frame where the hammer lands
    const f = this.frameNow();
    if (this.anim === 'forge_hammer' && f === HIT_FRAME && this.lastHit !== f) this.sparks(14);
    this.lastHit = f;
    if (this.anim === 'quench_steam' && Math.random() < dt * 30) this.sparkParticles.push({ x: this.trough.x + (Math.random() - .5) * 16, y: this.trough.y - 14, vx: (Math.random() - .5) * 8, vy: -22 - Math.random() * 14, life: 1.2, steam: 1 });
    if (Math.random() < dt * 7) this.sparkParticles.push({ x: this.forge.x + (Math.random() - .5) * 18, y: this.forge.y - 24, vx: (Math.random() - .5) * 10, vy: -18 - Math.random() * 18, life: 1, ember: 1 });
    for (const p of this.sparkParticles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; if (!p.steam && !p.ember) p.vy += 190 * dt; }
    this.sparkParticles = this.sparkParticles.filter(p => p.life > 0).slice(-90);
  }
  sparks(n) {
    const x = this.anvil.x, y = this.anvil.y - 19;
    for (let i = 0; i < n; i++) { const a = -Math.PI * Math.random(), v = 40 + Math.random() * 70; this.sparkParticles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: .25 + Math.random() * .3 }); }
  }
  props() {
    return [
      { y: this.anvil.y, draw: g => drawAnvil(g, this.anvil.x, this.anvil.y) },
      { y: this.forge.y, draw: (g, t) => drawForge(g, this.forge.x, this.forge.y, t) },
      { y: this.trough.y, draw: g => drawTrough(g, this.trough.x, this.trough.y) }
    ];
  }
  // embers, sparks and steam, added over the scene
  overlay(g) {
    g.save();
    for (const p of this.sparkParticles) {
      if (p.steam) { g.fillStyle = '#dfe6ee'; g.globalAlpha = Math.min(.35, p.life * .3); g.beginPath(); g.arc(p.x, p.y, 3 + (1.2 - p.life) * 5, 0, 7); g.fill(); continue; }
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, p.life * 3); g.fillStyle = p.ember ? '#ff7a1e' : '#ffd66b'; g.fillRect(p.x, p.y, 1.6, 1.6); g.globalCompositeOperation = 'source-over';
    }
    g.restore();
  }
  startTemper(yard) {
    if (this.temper) return;
    this.temper = { t: 0, cues: [.8, 1.6, 2.4], hit: [false, false, false] };
    this.tell('focused_craft', 'Hold it steady. Strike with me on the sparks, if you have the wrist for it.');
    yard.close(false);
  }
  // the hero's swing during tempering, on a spark cue, counts
  onAttack() {
    const T = this.temper; if (!T) return;
    T.cues.forEach((c, i) => { if (!T.hit[i] && Math.abs(T.t - c) < .28) { T.hit[i] = true; this.sparks(20); this.say('Good.', null, 'now', 0); } });
  }
  stepTemper(dt, player, world) {
    const T = this.temper, was = T.t;
    T.t += dt;
    if (T.t < 2.4) { this.anim = 'forge_hammer'; this.animDur = 9; } else { this.anim = 'quench_steam'; this.animDur = 9; }
    for (const c of T.cues) if (was < c && T.t >= c) { this.sparks(28); world.cue?.(this.x + (this.anvil.x - this.x) * this.zoom, this.y + (this.anvil.y - 36 - this.y) * this.zoom); }
    if (T.t < 3.2) return;
    const all = T.hit.every(Boolean), n = npcState();
    const level = Math.max(n.mira.temperLevel, all ? 8 : 5);
    n.mira.temperLevel = level; n.mira.weaponsTemperedCount++; save();
    this.temper = null; this.animDur = 0; this.anim = 'forge_hammer';
    this.say(`Coalhand's Temper: +${level}% critical.` + (level === 8 ? ' Clean rhythm.' : ''), 'talking', 'now', 0);
    npcEvents.emit('forge:tempered', { level });
  }
  dialog(yard) {
    return {
      mood: this.mood || 'deadpan', line: this.line || 'Talk if you like. The iron does not wait, so neither do I.',
      options: [
        { key: '1', label: 'Temper my edge', run: () => this.startTemper(yard) },
        { key: '2', label: 'The sack and your forge', run: () => this.tell('dry_amusement', "Raiders brought torches to burn my shop down. Joke's on them—the furnace was already at twelve hundred degrees. Saved me kindling.") },
        { key: '3', label: 'Nod and step back', run: () => { this.say('Try not to break it.', 'forge_hammer', 'now'); yard.close(true); } }
      ]
    };
  }
  tell(mood, line) { this.mood = mood; this.line = line; this.say(line, 'talking', 'now', 0); }
  farewell() { return "Door's open. Try not to catch fire on the way out."; }
}

function drawAnvil(g, x, y) {
  g.save(); g.fillStyle = '#0007'; g.beginPath(); g.ellipse(x, y, 15, 4, 0, 0, 7); g.fill();
  shape(g, '#5a3a20', [[x - 8, y - 9], [x + 8, y - 9], [x + 9, y], [x - 9, y]], 1);
  shape(g, '#4b5058', [[x - 13, y - 18], [x + 9, y - 18], [x + 17, y - 15], [x + 6, y - 13], [x + 4, y - 9], [x - 6, y - 9], [x - 7, y - 13]], 1.2);
  g.fillStyle = '#9aa1ab'; g.fillRect(x - 12, y - 18, 21, 1.2); g.restore();
}
function drawForge(g, x, y, t) {
  g.save(); g.fillStyle = '#0007'; g.beginPath(); g.ellipse(x, y, 30, 6, 0, 0, 7); g.fill();
  shape(g, '#5c5259', [[x - 24, y], [x - 24, y - 24], [x + 24, y - 24], [x + 24, y]], 1.4);
  shape(g, '#433b42', [[x - 16, y - 24], [x - 8, y - 70], [x + 8, y - 70], [x + 16, y - 24]], 1.4);
  disc(g, '#1a0c08', x, y - 24, 16, 6);
  const f = .5 + .5 * Math.sin(t * 9) * Math.sin(t * 5.3);
  g.globalCompositeOperation = 'lighter';
  for (const [r, c] of [[46 + f * 6, '#ff6a1433'], [18 + f * 4, '#ffb03a88']]) { const q = g.createRadialGradient(x, y - 26, 1, x, y - 26, r); q.addColorStop(0, c); q.addColorStop(1, '#0000'); g.fillStyle = q; g.fillRect(x - r, y - 26 - r, r * 2, r * 2); }
  g.fillStyle = '#ffd66b'; for (let i = -2; i <= 2; i++) g.fillRect(x + i * 5, y - 27 - Math.abs(Math.sin(t * 7 + i * 2)) * 5, 2, 3);
  g.restore();
}
function drawTrough(g, x, y) {
  g.save(); shape(g, '#5a3a20', [[x - 14, y - 12], [x + 14, y - 12], [x + 11, y], [x - 11, y]], 1.2); disc(g, '#3c6e86', x, y - 12, 12, 3, 1); g.restore();
}
