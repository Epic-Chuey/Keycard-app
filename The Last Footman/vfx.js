// Celestial effects, kept apart from the character art. Drawn in code, added with light.
//   VFX.play('judgment', {x, y, scale, speed, alpha, rot, life, color, follow})
//   VFX.update(seconds); VFX.draw(ctx, 'under' | 'over'); VFX.clear()
// x, y is the spot on the ground. follow() may return {x, y} so an effect stays with its owner.
(function () {
  const GOLD = '#ffd45a', WHITE = '#fff6dc', TAU = Math.PI * 2;
  // a fixed pool: nothing is created while the game runs
  const pool = Array.from({ length: 48 }, () => ({ on: false }));
  const clamp = v => Math.max(0, Math.min(1, v));
  // the same scatter every frame for the same effect and index
  const rand = (e, i) => { const v = Math.sin(e.seed + i * 127.1) * 43758.5453; return v - Math.floor(v); };
  // fade in quickly, fade out over the last third
  const fade = u => clamp(u * 8) * clamp((1 - u) * 3);

  function glow(g, x, y, r, color, a) {
    if (r <= 0 || a <= 0) return;
    const v = g.createRadialGradient(x, y, 0, x, y, r);
    v.addColorStop(0, color); v.addColorStop(1, 'rgba(0,0,0,0)');
    g.globalAlpha = a; g.fillStyle = v; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function ringAt(g, r, width, color, a) {
    g.globalAlpha = a; g.strokeStyle = color; g.lineWidth = width;
    g.beginPath(); g.arc(0, 0, Math.max(0, r), 0, TAU); g.stroke();
  }

  // every painter works around (0,0) on the ground; u runs from 0 to 1
  const FX = {
    // a rune circle laid on the floor, turning
    circle: { layer: 'under', life: 1.4, paint(g, e, u) {
      const a = fade(u), r = 46 * (0.6 + 0.4 * clamp(u * 4));
      g.scale(1, 0.38);
      glow(g, 0, 0, r * 1.3, e.color, a * 0.35);
      ringAt(g, r, 2.5, e.color, a); ringAt(g, r * 0.72, 1.5, WHITE, a * 0.8);
      g.rotate(e.still ? 0 : e.t * 1.6);
      g.globalAlpha = a; g.strokeStyle = e.color; g.lineWidth = 1.5;
      for (let s = 0; s < 2; s++) { g.beginPath(); for (let i = 0; i <= 3; i++) { const q = i * TAU / 3 + s * Math.PI / 3; g[i ? 'lineTo' : 'moveTo'](Math.cos(q) * r * 0.72, Math.sin(q) * r * 0.72); } g.stroke(); }
      for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * TAU / 12); g.translate(r * 0.86, 0); g.beginPath(); g.moveTo(-3, -3); g.lineTo(3, 0); g.lineTo(-3, 3); if (i % 3 === 0) g.lineTo(0, -5); g.stroke(); g.restore(); }
    } },
    // light coming down from above
    pillar: { layer: 'over', life: 1.1, paint(g, e, u) {
      const a = fade(u), w = 34 * clamp(u * 5) * (1 - 0.5 * clamp((u - 0.6) * 2.5)), top = -320;
      const v = g.createLinearGradient(-w, 0, w, 0);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.3, e.color); v.addColorStop(0.5, WHITE); v.addColorStop(0.7, e.color); v.addColorStop(1, 'rgba(0,0,0,0)');
      g.globalAlpha = a * 0.55; g.fillStyle = v; g.fillRect(-w, top, w * 2, -top);
      g.scale(1, 0.38); glow(g, 0, 0, w * 2.2, e.color, a * 0.6);
    } },
    shockwave: { layer: 'under', life: 0.5, paint(g, e, u) {
      const k = 1 - (1 - u) * (1 - u), a = 1 - u;
      g.scale(1, 0.45);
      ringAt(g, 10 + 86 * k, 8 * a + 1, e.color, a); ringAt(g, 6 + 64 * k, 3 * a + 0.5, WHITE, a * 0.8);
    } },
    // a flash with rays, for a critical blow
    flare: { layer: 'over', life: 0.28, paint(g, e, u) {
      const a = 1 - u;
      glow(g, 0, 0, 30 + 26 * u, e.color, a);
      g.globalAlpha = a; g.strokeStyle = WHITE; g.lineCap = 'round';
      for (let i = 0; i < 8; i++) { const q = i * TAU / 8 + rand(e, i) * 0.4, r0 = 8 + 30 * u, r1 = r0 + (i % 2 ? 10 : 22) * a; g.lineWidth = i % 2 ? 1.5 : 3; g.beginPath(); g.moveTo(Math.cos(q) * r0, Math.sin(q) * r0); g.lineTo(Math.cos(q) * r1, Math.sin(q) * r1); g.stroke(); }
    } },
    // golden feathers drifting down
    feathers: { layer: 'over', life: 1.8, paint(g, e, u) {
      const a = fade(u), n = e.still ? 5 : 14;
      for (let i = 0; i < n; i++) {
        const x = (rand(e, i) - 0.5) * 90 + Math.sin(e.t * 2 + i) * 8, y = -110 + rand(e, i + 20) * 50 + u * (70 + rand(e, i + 40) * 40);
        g.save(); g.translate(x, y); g.rotate(Math.sin(e.t * 2.4 + i * 1.7) * 0.9);
        g.globalAlpha = a * 0.9; g.fillStyle = i % 3 ? e.color : WHITE;
        g.beginPath(); g.ellipse(0, 0, 2.2, 7, 0, 0, TAU); g.fill();
        g.strokeStyle = WHITE; g.lineWidth = 0.8; g.beginPath(); g.moveTo(0, -8); g.lineTo(0, 9); g.stroke(); g.restore();
      }
    } },
    // motes of light rising round someone
    motes: { layer: 'over', life: 1.2, paint(g, e, u) {
      const a = fade(u);
      g.fillStyle = e.color;
      for (let i = 0; i < 18; i++) {
        const k = (rand(e, i) + e.t * (0.5 + rand(e, i + 9) * 0.6)) % 1;
        g.globalAlpha = a * (1 - k); g.fillRect((rand(e, i + 3) - 0.5) * 48, -k * 76, 2.5, 2.5);
      }
    } },
    // a steady glow that hugs its owner
    aura: { layer: 'under', life: 1, paint(g, e, u) {
      const a = fade(u), p = e.still ? 0 : Math.sin(e.t * 9);
      g.save(); g.scale(0.7, 1); glow(g, 0, -34, 52 + 4 * p, e.color, a * 0.55); g.restore();
      g.scale(1, 0.38); ringAt(g, 24 + 2 * p, 2, e.color, a * 0.8);
    } },
  };

  // several effects that belong together: [effect, delay in seconds, overrides]
  const COMBO = {
    judgment: [['circle', 0, { scale: 1.8, life: 1.7 }], ['pillar', 0.18, { scale: 1.5 }], ['shockwave', 0.3, { scale: 1.6 }], ['feathers', 0.35]],
    ascend: [['circle', 0, { life: 1.8 }], ['pillar', 0.1], ['feathers', 0.2], ['motes', 0]],
    impact: [['shockwave', 0], ['flare', 0, { y: -30 }]],
    heal: [['motes', 0, { color: '#6fdc7a' }], ['circle', 0, { color: '#6fdc7a', scale: 0.7, life: 0.9 }]],
  };

  let seq = 0;
  function play(name, o) {
    o = o || {};
    if (COMBO[name]) {
      for (const [part, delay, over] of COMBO[name]) {
        const c = Object.assign({}, o, over);
        c.scale = (o.scale || 1) * ((over && over.scale) || 1);
        c.y = (o.y || 0) + ((over && over.y) || 0) * (o.scale || 1);
        c.delay = delay;
        play(part, c);
      }
      return;
    }
    const d = FX[name];
    if (!d) return;
    // when the pool is full the oldest makes way
    const e = pool.find(p => !p.on) || pool.reduce((a, b) => (b.id < a.id ? b : a));
    e.on = true; e.id = ++seq; e.d = d; e.t = -(o.delay || 0); e.seed = seq * 17.3;
    e.x = o.x || 0; e.y = o.y || 0; e.scale = o.scale || 1; e.rot = o.rot || 0;
    e.speed = o.speed || 1; e.alpha = o.alpha === undefined ? 1 : o.alpha;
    e.life = o.life || d.life; e.color = o.color || GOLD; e.follow = o.follow || null; e.still = VFX.still;
    return e;
  }
  function update(dt) {
    for (const e of pool) if (e.on) { e.t += dt * e.speed; if (e.t >= e.life) e.on = false; }
  }
  function draw(g, layer) {
    for (const e of pool) {
      if (!e.on || e.t < 0 || e.d.layer !== layer) continue;
      const at = e.follow && e.follow();
      g.save(); g.globalCompositeOperation = 'lighter';
      g.translate(at ? at.x : e.x, at ? at.y : e.y); g.rotate(e.rot); g.scale(e.scale, e.scale);
      // a painter sets its own alpha, so the effect's opacity is applied through a filter only when asked for
      if (e.alpha < 1) g.filter = 'opacity(' + e.alpha + ')';
      e.d.paint(g, e, e.t / e.life);
      g.restore();
    }
  }
  const VFX = { play, update, draw, still: false, clear() { for (const e of pool) e.on = false; }, names: Object.keys(FX).concat(Object.keys(COMBO)), active: () => pool.filter(p => p.on).length };
  window.VFX = VFX;
})();
