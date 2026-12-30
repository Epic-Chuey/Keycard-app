// The Hooded Stranger. The iron box is held in the right fold of the cloak; the left sleeve hangs empty.
const STRANGER_SHEET = sheetOf(['idle_cloak', 'reveal_wares', 'handover_item', 'talking'], { idle_cloak: { fps: 5 }, reveal_wares: { fps: 9, loop: false }, handover_item: { fps: 8, loop: false }, talking: { fps: 4 } });
const STRANGER_MOODS = ['two_lights_neutral', 'two_lights_narrowed', 'two_lights_gleam'];
const boxItem = (g, x, y) => { shape(g, '#2c2c33', [[x - 7, y - 4], [x + 7, y - 4], [x + 7, y + 6], [x - 7, y + 6]], 1.4); g.fillStyle = '#7a7a86'; g.fillRect(x - 7, y - .5, 14, 1.6); disc(g, '#c9a15a', x, y, 1.6, 1.6, 0); };
const STRANGER_LOOK = {
  skin: '#14101c', hand: '#201a2a', arm: '#2a2236', torso: '#2a2236', sleeve: '#2a2236', shroud: true, hood: '#342a44', rItem: boxItem,
  // the empty left sleeve
  behind: (g, { sx, shY, d }) => shape(g, '#1f1929', [[sx + d * 6, shY], [sx + d * 14, shY + 6], [sx + d * 13, shY + 34], [sx + d * 8, shY + 30]], 1),
  body: (g, { sx, shY, d, P }) => {
    const o = P.open || 0;
    if (!o) return;
    shape(g, '#07050c', [[sx - 3, shY + 2], [sx + 3 + o * 8, shY + 40], [sx - 3 - o * 8, shY + 40]], .8);
    for (const [ox, oy, c] of [[-3, 22, '#7ef9ff'], [3, 30, '#ffae42'], [-1, 37, '#c58cff']]) disc(g, c, sx + ox * o * 2, shY + oy, 2 * o, 2 * o, 0);
  }
};
const STRANGER_POSES = {
  idle_cloak: u => ({ sway: u, rArm: [.35, 1.5] }),
  reveal_wares: (u, f) => ({ sway: u, open: Math.min(1, f / 4), rArm: [.3, 1.2] }),
  handover_item: (u, f) => ({ sway: u, lean: f > 1 && f < 7 ? .25 : 0, rArm: f < 2 ? [.6, 1.5] : f < 7 ? [1.45, 1.6] : [.6, 1.5] }),
  talking: (u, f) => ({ sway: u, nod: f % 4 < 2 ? 0 : 1.2, rArm: [.35, 1.5] })
};
// eye positions inside a frame, given separately for each way he faces
const EYES = { right: [[49.5, 33], [56, 33]], left: [[40, 33], [46.5, 33]] };
const CURIOS = [
  { id: 'ash', n: 'Ash-Moon Shard', price: 300, d: '+25% damage, −10% max health' },
  { id: 'vial', n: 'Unmarked Blood Vial', price: 220, d: '+8% lifesteal, −2 defence' },
  { id: 'key', n: 'Whispering Key', price: 260, d: '+4 speed, −15% max health' },
  { id: 'coin', n: "Gambler's Coin", price: 180, d: '+10% critical, −3 defence' },
  { id: 'thorn', n: 'Thorn Reliquary', price: 240, d: '+4 defence, −3 speed' }
];

class HoodedStranger extends BaseNPC {
  constructor(at) {
    super({ id: 'stranger', name: 'The Hooded Stranger', title: 'Curios', bio: 'Look, buy, do not ask where from. Nobody has seen the face, only the two lights.',
      sheet: STRANGER_SHEET, look: STRANGER_LOOK, poses: STRANGER_POSES, defaultAnim: 'idle_cloak', moods: STRANGER_MOODS, portraitPose: { rArm: [.3, 1.4] }, ...at });
    this.narrow = 0; this.wisps = []; this.was = false; this.target = { x: this.x - 50, y: this.y };
  }
  available() { return unlocked('cart'); }
  get curiosBoughtCount() { return npcState().stranger.bought; }
  // three on offer, changing with the hour
  wares() { const h = Math.floor(Date.now() / 36e5); return [0, 1, 2].map(i => CURIOS[(h + i * 2) % CURIOS.length]); }
  observePlayer(player, events, dt) {
    this.target = player; this.narrow = Math.max(0, this.narrow - dt);
    const near = this.near(player);
    if (near && !this.was) { this.say('Look. Buy. No questions.', 'reveal_wares', 'greet', 30); }
    this.was = near;
    for (const e of events) if (e.type === 'player:attack' && this.inReach(player)) {
      this.narrow = 3;
      for (let i = 0; i < 14; i++) this.wisps.push({ x: this.x + (Math.random() - .5) * 26, y: this.y - Math.random() * 55, vx: (Math.random() - .5) * 30, life: 1 });
      this.say('Wrong target. Keep your coin or walk.', 'talking', 'hit', 6);
    }
    for (const w of this.wisps) { w.life -= dt; w.x += w.vx * dt; w.y -= 16 * dt; }
    this.wisps = this.wisps.filter(w => w.life > 0);
  }
  overlay(g) {
    const k = NPC_SC, lit = this.anim === 'talking' ? 1 + .5 * Math.sin(this.t * 9) : 1;
    const dx = Math.max(-1.2, Math.min(1.2, (this.target.x - this.x) / 60)), dy = Math.max(-1, Math.min(1, (this.target.y - this.y) / 40));
    const tall = this.narrow ? .45 : 1;
    g.save();
    for (const w of this.wisps) { g.fillStyle = '#5a4a80'; g.globalAlpha = w.life * .5; g.beginPath(); g.arc(w.x, w.y, 3 + (1 - w.life) * 5, 0, 7); g.fill(); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'lighter';
    const col = this.narrow ? '#ffae42' : '#7ef9ff';
    for (const [ex, ey] of EYES[this.facing]) {
      const x = this.x + (ex - FW / 2) * k + dx, y = this.y - (FEET - ey) * k + dy;
      g.fillStyle = col; g.globalAlpha = .28 * lit; g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fill();
      g.globalAlpha = 1; g.fillRect(x - .9, y - 1 * tall, 1.8, 2 * tall);
    }
    g.restore();
  }
  dialog(yard) {
    const n = npcState().stranger;
    return {
      dark: true, mood: this.narrow ? 'two_lights_narrowed' : this.mood || 'two_lights_neutral', line: this.line || 'Look. Buy.',
      lines: this.view === 'wares' ? this.wares().map(c => `${c.n}: ${c.d}`) : n.active ? ['Carried: ' + CURIOS.find(c => c.id === n.active).n] : null,
      options: this.view === 'wares'
        ? [...this.wares().map((c, i) => ({ key: String(i + 1), label: n.active === c.id ? c.n + ' (carried)' : n.curiosOwned.includes(c.id) ? 'Carry ' + c.n : `${c.n} · ${c.price}g`, off: !n.curiosOwned.includes(c.id) && S.gold < c.price, run: () => this.trade(c) })), { key: '4', label: 'Back', run: () => { this.view = null; this.line = null; } }]
        : [
          { key: '1', label: 'Unmarked curios', run: () => { this.view = 'wares'; this.line = 'One at a time. Each takes something.'; this.mood = 'two_lights_gleam'; this.play('reveal_wares', 2); } },
          { key: '2', label: 'Where did you get these?', run: () => { this.narrow = 3; this.line = Math.random() < .5 ? 'Rule two.' : 'Do not ask.'; this.play('talking', 1.4); } },
          { key: '3', label: 'Step back', run: () => { this.say('Nothing was bought. Nobody was here.', 'idle_cloak', 'now'); yard.close(true); } }
        ]
    };
  }
  trade(c) {
    const n = npcState().stranger;
    if (n.active === c.id) return;
    if (!n.curiosOwned.includes(c.id)) {
      if (S.gold < c.price) return;
      S.gold -= c.price; n.curiosOwned.push(c.id); n.bought++;
      npcEvents.emit('shop:purchase', { from: 'the Stranger', what: c.n, gold: c.price });
    }
    n.active = c.id; save();
    this.mood = 'two_lights_gleam'; this.line = 'Yours. Do not thank me.'; this.play('handover_item', 1.2);
  }
  onClose() { this.view = null; this.line = null; this.mood = null; }
  farewell() { return 'Nothing was bought. Nobody was here.'; }
}
