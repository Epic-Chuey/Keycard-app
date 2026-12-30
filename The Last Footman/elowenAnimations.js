// Sister Elowen. Censer always in her right hand; her left raises a finger to her lips.
const ELOWEN_SHEET = sheetOf(['idle_serene', 'hush_warning', 'chant_blessing', 'talking'], { idle_serene: { fps: 4 }, hush_warning: { fps: 12, loop: false }, chant_blessing: { fps: 6 }, talking: { fps: 4 } });
const ELOWEN_MOODS = ['serene_whisper', 'hushed_reproach', 'solemn_vigil', 'crypt_warning'];
const censerItem = (g, x, y, a, d) => {
  const sw = Math.sin((censerItem.u || 0) * 6.283) * 4;
  g.strokeStyle = '#b89a50'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + sw - 3, y + 13); g.moveTo(x, y); g.lineTo(x + sw + 3, y + 13); g.stroke();
  disc(g, '#8a7436', x + sw, y + 16, 5, 4.5); disc(g, '#7dffe0', x + sw, y + 15, 2.2, 2, 0);
};
const ELOWEN_LOOK = {
  skin: '#e6d2c0', torso: '#b9c2c6', sleeve: '#a9b3b8', robe: true, hem: '#4f7a62', belt: '#6a7a80', brow: '#8a7a70', hood: '#8d9aa3',
  rItem: censerItem,
  hair: (g, x, y, d) => shape(g, '#dfe6e8', [[x - 10, y - 4], [x - 8, y - 12], [x + 8, y - 12], [x + 10, y - 4], [x + d * 2, y - 8]], 1),
  // the veil falls over the shoulder away from the way she faces
  front: (g, { headX: x, headY: y, d }) => { g.save(); g.globalAlpha = .5; shape(g, '#e8f2f4', [[x - d * 7, y - 12], [x - d * 13, y], [x - d * 14, y + 18], [x - d * 6, y + 14], [x - d * 4, y - 6]], .8); g.restore(); }
};
const ELOWEN_POSES = {
  idle_serene: u => { censerItem.u = u; return { bob: wave(u) * .6, rArm: [.6, 1.25], lArm: [.5, 2.4] }; },
  hush_warning: (u, f) => { censerItem.u = 0; return { lean: f < 2 ? 0 : .2, rArm: [.6, 1.25], lArm: f === 0 ? [.4, 1.4] : f === 1 ? [.6, 2.4] : [.75, 3.05] }; },
  chant_blessing: u => { censerItem.u = u * .5; return { nod: 4, squint: true, bob: wave(u) * .5, rArm: [1.35, 2.0], lArm: [.8, 2.5] }; },
  talking: (u, f) => { censerItem.u = u; return { mouth: f % 2 ? .35 : 0, rArm: [.6, 1.25], lArm: [.4, 1.2] }; }
};

class SisterElowen extends BaseNPC {
  constructor(at) {
    super({ id: 'elowen', name: 'Sister Elowen', title: 'Keeper of the Sunken Crypt', bio: 'Keeper of the Sunken Crypt. Speaks softly because the dead there are light sleepers.',
      sheet: ELOWEN_SHEET, look: ELOWEN_LOOK, poses: ELOWEN_POSES, defaultAnim: 'idle_serene', moods: ELOWEN_MOODS, portraitPose: { rArm: [.2, .4], lArm: [.75, 3.05] }, ...at });
    this.noiseRadius = 150; this.ripples = []; this.agit = null; this.flare = 0;
  }
  available() { return isOpen(AREAS.find(a => a.id === 'chapel')); }
  get cryptAgitation() { return this.agit ?? (this.agit = npcState().elowen.cryptAgitation); }
  set cryptAgitation(v) { this.agit = Math.max(0, Math.min(100, v)); npcState().elowen.cryptAgitation = Math.round(this.agit); }
  observePlayer(player, events, dt) {
    this.flare = Math.max(0, this.flare - dt);
    for (const r of this.ripples) r.t += dt;
    this.ripples = this.ripples.filter(r => r.t < .9);
    const loud = events.filter(e => ['player:attack', 'player:dash', 'player:explosion'].includes(e.type));
    const close = Math.hypot(player.x - this.x, (player.y - this.y) * 1.8) < this.noiseRadius;
    if (close && loud.length) {
      this.cryptAgitation += loud.reduce((a, e) => a + (e.type === 'player:explosion' ? 25 : 9), 0);
      this.ripples.push({ x: player.x, y: player.y, t: 0 });
      this.say('Hush... stone carries sound downward. Do not wake them.', 'hush_warning', 'hush', 7);
    } else if (!player.moving || player.slow) {
      this.cryptAgitation -= dt * 6;
      if (close && this.near(player)) this.say('Quiet steps. The sleepers appreciate the courtesy.', 'idle_serene', 'quiet', 30);
    } else this.cryptAgitation -= dt * 1.5;
  }
  dialog(yard) {
    return {
      whisper: true, mood: this.mood || 'serene_whisper', line: this.line || 'Softly, traveler. What do you need?',
      lines: [`Crypt unrest: ${Math.round(this.cryptAgitation)} / 100`],
      options: [
        { key: '1', label: 'Vigil of the Quiet Grave', run: () => this.bless() },
        { key: '2', label: 'The Sunken Crypt', run: () => this.tell('solemn_vigil', 'They are not angry, traveler—only exhausted. Keep your steel sheathed near the stairs, and they will let you pass.') },
        { key: '3', label: 'Bow and leave', run: () => { this.say('Walk softly.', 'chant_blessing', 'now'); yard.close(true); } }
      ]
    };
  }
  bless() {
    if (this.cryptAgitation >= 100) return this.tell('crypt_warning', 'They are stirring. I will not call light down on that. Be still a while.');
    npcState().boosts.ward = 1; save(); this.flare = 2;
    this.tell('serene_whisper', 'The Vigil goes with you on your next hunt. In the crypt you will be harder to hurt, and you will mend as you strike.');
    this.play('chant_blessing', 2.5);
  }
  tell(mood, line) { this.mood = mood; this.line = line; this.play('talking', 4); }
  farewell() { return 'Walk softly.'; }
  overlay(g) {
    g.save();
    for (const r of this.ripples) { g.strokeStyle = '#8fe8d8'; g.globalAlpha = .5 * (1 - r.t / .9); g.lineWidth = 1; g.beginPath(); g.ellipse(r.x, r.y, 8 + r.t * 50, 3 + r.t * 16, 0, 0, 7); g.stroke(); }
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1;
    const lx = this.x + (this.facing === 'right' ? 6 : -6), ly = this.y - 30, rad = 30 + Math.sin(this.t * 2) * 3 + this.flare * 30;
    const q = g.createRadialGradient(lx, ly, 1, lx, ly, rad); q.addColorStop(0, '#4fe0c066'); q.addColorStop(1, '#0000'); g.fillStyle = q; g.fillRect(lx - rad, ly - rad, rad * 2, rad * 2);
    g.fillStyle = '#9fffe8'; for (let i = 0; i < 6; i++) { const u = (this.t * .18 + i / 6) % 1; g.globalAlpha = .7 * (1 - u); g.fillRect(this.x + Math.sin(i * 7 + this.t) * 20, this.y - 4 - u * 40, 1.4, 1.4); }
    g.restore();
  }
}
