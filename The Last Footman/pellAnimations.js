// Pell. Lantern always in his right hand, coin pouch on his left hip.
const PELL_SHEET = sheetOf(['idle_grin', 'wave_pitch', 'rummage_crate', 'talking'], { idle_grin: { fps: 6 }, wave_pitch: { fps: 10 } });
const PELL_MOODS = ['bright_grin', 'sales_pitch', 'unbothered_laugh', 'road_weary_smile'];
const lanternItem = (g, x, y) => {
  limb(g, '#4a3a20', [[x, y], [x, y + 5]], 1.4);
  shape(g, '#5a4a28', [[x - 4.5, y + 5], [x + 4.5, y + 5], [x + 4, y + 15], [x - 4, y + 15]], 1.2);
  disc(g, '#ffd66b', x, y + 10, 2.6, 3.6, 0);
  g.strokeStyle = INK; g.lineWidth = .8; g.beginPath(); g.moveTo(x - 1, y + 5); g.lineTo(x + 2, y + 10); g.lineTo(x, y + 15); g.stroke();
};
const PELL_LOOK = {
  grin: true, skin: '#d99c70', torso: '#4f7d5a', cloakBack: '#3d5a46', legs: '#6a5138', legsFar: '#574330', boots: '#3a2a1c', brow: '#4a2c14',
  rItem: lanternItem,
  hair: (g, x, y, d) => {
    shape(g, '#6a3d1c', [[x - 10, y - 1], [x - 9, y - 9], [x + 9, y - 9], [x + 10, y - 1], [x, y - 6]]);
    // the crooked hat
    g.save(); g.translate(x, y - 9); g.rotate(-d * .22); shape(g, '#7a5a34', [[-13, 0], [13, -1], [8, -4], [5, -12], [-7, -11], [-8, -3]]); g.fillStyle = '#b98a3e'; g.fillRect(-7.5, -5, 14, 2); g.restore();
  },
  body: (g, { sx, shY, hipY, hx, d, P }) => {
    shape(g, '#a8763c', [[sx - 4, shY + 4], [sx + 5, shY + 3], [sx + 4, shY + 12], [sx - 5, shY + 11]], .8);
    // the pouch sits on his left hip: in front when he faces left, half hidden behind when he faces right
    const near = d < 0; disc(g, '#8a5a2c', hx + 9 * (near ? 1 : 1), hipY + 4, near ? 6 : 4, near ? 7 : 5.5); disc(g, '#d8b45a', hx + 9, hipY + 3, 1.4, 1.4, 0);
  }
};
const PELL_POSES = {
  idle_grin: u => ({ bob: wave(u), sway: u, lean: wave(u) * .04, rArm: [.35, .6], lArm: [.55, 1.4 + .25 * wave(u * 2)] }),
  wave_pitch: (u, f) => ({ bob: f % 2, lean: .1, mouth: .6, rArm: [.4, .7], lArm: [2.2 + .25 * wave(u * 2), 2.7 + .5 * wave(u * 2)] }),
  rummage_crate: (u, f) => ({ lean: f < 6 ? .65 : .15, sit: f < 6 ? .35 : 0, rArm: [.35, .6], lArm: f < 6 ? [1.0 + .2 * wave(u * 3), .8 + .4 * wave(u * 3)] : [1.6, 2.4] }),
  talking: talkPose({ rArm: [.4, .65], lArm: [.8, 1.9] })
};

class PellMerchant extends BaseNPC {
  constructor(at) {
    super({ id: 'pell', name: 'Pell', title: 'Merchant', bio: 'Fair prices for a long road. His cart went off the plank bridge; his smile did not.',
      sheet: PELL_SHEET, look: PELL_LOOK, poses: PELL_POSES, defaultAnim: 'idle_grin', moods: PELL_MOODS, portraitPose: { rArm: [.3, .5], lArm: [.2, .4] }, ...at });
    this.tab = 'weapons';
  }
  available() { return unlocked('shop'); }
  get goldSpentWithPell() { return npcState().pell.goldSpent; }
  observePlayer(player, events) {
    if (!this.near(player)) return;
    if (player.hp < player.maxHp * .35) this.say('Looks like you met a plank bridge of your own! Potions are dry and corked tight!', 'wave_pitch', 'hurt', 25);
    for (const e of events) {
      if (e.type === 'player:attack') this.say('Testing the balance? Wait till you see the steel I pulled out of the river!', 'idle_grin', 'swing', 20);
      if (e.type === 'player:dash' && !this.inReach(player)) this.say('Weapons, tonics, iron ingots—fair prices for a long road!', 'wave_pitch', 'dash', 15);
    }
  }
  dialog() { return { shop: true, mood: this.mood || 'bright_grin', line: this.line || 'Friend! Still dry! Mostly!' }; }
  sold() { this.mood = 'sales_pitch'; this.line = 'Still dry! Mostly!'; this.play('rummage_crate', 1); }
  bridge() { this.mood = 'unbothered_laugh'; this.line = "Thirty-foot drop into cold mud, snapped axle, lost half my turnips—and didn't chip a single tooth!"; this.play('talking', 4); }
  farewell() { return 'Safe roads, friend! Mind the planks!'; }
  props() { return [{ y: this.cart.y, draw: (g, t) => drawCart(g, this.cart.x, this.cart.y, t) }]; }
}

// the half-wrecked cart: a patched wobbling wheel, weapon racks, roped crates, lanterns and river mud
function drawCart(g, x, y, t) {
  g.save(); g.fillStyle = '#0007'; g.beginPath(); g.ellipse(x, y, 48, 7, 0, 0, 7); g.fill();
  g.translate(x, y - 14); g.rotate(-.05);
  shape(g, '#7a5230', [[-40, -26], [42, -26], [36, 0], [-36, 0]], 1.6);
  g.strokeStyle = '#4a2f1c'; g.lineWidth = 1; for (const k of [-18, -9]) { g.beginPath(); g.moveTo(-39, k); g.lineTo(39, k); g.stroke(); }
  g.fillStyle = '#4a3a22aa'; g.fillRect(-34, -7, 68, 7); for (const k of [-28, -11, 6, 22]) { g.beginPath(); g.arc(k, -7, 4, 0, 7); g.fill(); }
  // crates lashed with rope, potions poking out
  for (const [cx, w] of [[-30, 22], [-4, 18]]) {
    shape(g, '#8c6438', [[cx, -44], [cx + w, -44], [cx + w, -26], [cx, -26]], 1.2);
    g.strokeStyle = '#d9c08a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(cx, -44); g.lineTo(cx + w, -26); g.moveTo(cx + w, -44); g.lineTo(cx, -26); g.stroke();
  }
  for (const [px, c] of [[-26, '#d8463a'], [-19, '#3aa0d8'], [-12, '#e08a2a']]) { disc(g, c, px, -47, 3, 3.6, 1); g.fillStyle = '#c9b48a'; g.fillRect(px - 1, -53, 2, 3); }
  // weapon rack strapped to the side
  for (const [bx, a] of [[20, -.15], [27, .05], [34, .25]]) { g.save(); g.translate(bx, -22); g.rotate(a); limb(g, '#aab2bd', [[0, -4], [0, -38]], 2.6); limb(g, '#6a4526', [[0, -4], [0, 6]], 3); limb(g, '#d8b45a', [[-4, -4], [4, -4]], 2); g.restore(); }
  // swaying lanterns
  for (const [lx, ph] of [[-41, 0], [42, 2]]) { const s = Math.sin(t * 2 + ph) * 3; limb(g, '#4a2f1c', [[lx, -26], [lx, -52]], 2.5); lanternItem(g, lx + s, -52); }
  g.restore();
  // wheels: the near-left one is patched with planks and wobbles
  for (const [wx, wob] of [[-24, Math.sin(t * 3.1) * .09], [26, 0]]) {
    g.save(); g.translate(x + wx, y - 11); g.rotate(wob); disc(g, '#5a3a20', 0, 0, 12, 12, 2); disc(g, '#2a1a10', 0, 0, 8.5, 8.5, 0);
    g.strokeStyle = '#8c6438'; g.lineWidth = 2; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(i) * 9, Math.sin(i) * 9); g.stroke(); }
    if (wob) { shape(g, '#b08a52', [[-11, -3], [10, 4], [9, 8], [-12, 1]], .8); }
    disc(g, '#c9a15a', 0, 0, 2.6, 2.6, .8); g.restore();
  }
}
