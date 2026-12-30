// The town plaza: the training yard, the townspeople's street and the square in front of it, seen at an angle.
// Its own animation loop, which keeps running while panels are open.
const yard = (() => {
  const W = 1520, VH = 340, H = 440, TOP = 184, BOT = 424, HSC_Y = .5;
  const FOUNT = { x: 760, y: 322, rx: 78, ry: 38 }, BOARD = { x: 968, y: 292 };
  // walking onto a door's mat opens the screen behind it
  const DOORS = [
    { id: 'forge', n: 'Forge', x: 540, y: 192, wood: '#5c2a22' },
    { id: 'shop', n: "Pell's Shop", x: 752, y: 192, wood: '#2f5238' },
    { id: 'bounty', n: 'Notice Board', x: BOARD.x, y: BOARD.y + 14, board: true },
    { id: 'cart', n: 'Hooded Cart', x: 1396, y: 196, cart: true }
  ];
  const PLACE_LIST = [['shop', '🛒 Shop'], ['forge', '⚒️ Forge'], ['bounty', '📜 Bounties'], ['cart', '🔮 Cart'], ['talk', '💬 Stories']];
  let camY = 0, lastDoor = null, armed = false;
  const KEYS = { left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'], slow: ['KeyC'] };
  let root, cv, g, hud, shopEl, promptEl, barEl, raf = 0, last = 0, now = 0, k = 2, VW = 480, camX = 0, bg = null, built = false, debug = false;
  let held = new Set(), focus = null, sig = '', drill = null, floaters = [], cues = [], ghosts = [], people = {}, goal = null;
  const P = {};
  const post = { x: 316, y: 190, shake: 0, post: true };

  // ---------- the townspeople and their places ----------
  function build() {
    const at = (C, x, y, more) => npcManager.register(new C({ x, y, ...more }));
    people.brannoc = at(SergeantBrannoc, 262, 200, { facing: 'right' });
    people.osric = at(OldOsric, 112, 232, { facing: 'right', collide: 12 });
    people.vexley = at(CaptainVexley, 408, 236, { facing: 'left' });
    people.mira = at(MiraCoalhand, 628, 198, { facing: 'right', anvil: { x: 656, y: 200 }, forge: { x: 694, y: 188 }, trough: { x: 598, y: 192 } });
    people.pell = at(PellMerchant, 852, 228, { facing: 'left', collide: 0, cart: { x: 912, y: 216 } });
    people.quill = at(QuillScribe, 1080, 198, { facing: 'right', lectern: { x: 1104, y: 201 } });
    people.elowen = at(SisterElowen, 1292, 214, { facing: 'left' });
    people.stranger = at(HoodedStranger, 1446, 232, { facing: 'left', collide: 0 });
    npcEvents.on('forge:tempered', () => { people.brannoc.edgeRemark = people.osric.edgeRemark = true; });
    built = true;
  }

  // ---------- page ----------
  function dom() {
    const st = document.createElement('style');
    st.textContent = `#toast{z-index:50}
#yard{position:fixed;inset:0;z-index:40;background:#140d12;display:flex;flex-direction:column;color:#f3e7cf;touch-action:none;user-select:none;-webkit-user-select:none}
#yard[hidden],#yard [hidden]{display:none!important}
#yard button{min-height:36px;margin:0;width:auto;font-size:13px}
#yard .ytop{display:flex;align-items:center;gap:8px;padding:6px 10px;border-bottom:2px solid #3a2a22}
#yard .ytop b{flex:1;text-align:center;white-space:nowrap;font-size:14px}
#yard .yplaces{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;padding:6px 8px;border-bottom:2px solid #3a2a22}
#yard .yview{flex:1;position:relative;min-height:0;display:flex;flex-direction:column;justify-content:center;align-items:center;overflow:hidden}
#yard canvas.yc{display:block;cursor:pointer}
#yard .yprompt{position:absolute;left:50%;transform:translateX(-50%);top:8px;background:#1c1210e8;border:1px solid #a8824a;border-radius:999px;padding:4px 14px;font-size:13px;white-space:nowrap}
#yard .yhud{position:absolute;left:8px;right:8px;bottom:8px;max-width:720px;margin:0 auto;background:#241813f2;border:2px solid #a8824a;border-radius:10px;padding:8px;display:grid;grid-template-columns:auto 1fr;gap:6px 10px;box-shadow:0 8px 24px #000a}
#yard .yhud canvas{width:104px;height:104px;background:#3a2a22;border:2px solid #6a4a2a;border-radius:8px}
#yard .yhud.dark{background:#0e0a14f4;border-color:#5a4a86}
#yard .yhud.whisper{background:#14201ff2;border-color:#4f8a7a;font-style:italic}
#yard .yhud p{margin:2px 0;font-size:14px;line-height:1.35;text-align:left}
#yard .yhud small{color:#cbb58c}
#yard .yopts{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:6px}
#yard .yopts button{flex:1 1 150px}
#yard .yshop{position:absolute;top:8px;right:8px;bottom:8px;width:min(330px,46%);background:#241813f5;border:2px solid #a8824a;border-radius:10px;display:flex;flex-direction:column;padding:8px;gap:6px;box-shadow:0 8px 24px #000a}
#yard .yshop .row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
#yard .yshop .row button{flex:1}
#yard .yshop button.on{background:#a8824a;color:#1c1210}
#yard .yshop ul{list-style:none;margin:0;padding:0;overflow:auto;flex:1;touch-action:pan-y}
#yard .yshop li{display:grid;grid-template-columns:1fr auto;gap:2px 8px;padding:6px 0;border-bottom:1px solid #4a3426;text-align:left;font-size:13px}
#yard .yshop li small{color:#cbb58c}
#yard .ypad{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;padding:6px 8px calc(6px + env(safe-area-inset-bottom))}
#yard .ypad button{flex:1 0 74px;max-width:130px;min-height:42px}
#yard .ypad small{display:block;font-size:10px;opacity:.6}
@media (hover:none){#yard .ypad small{display:none}}
@media (max-width:640px){#yard .yview:has(.yshop:not([hidden])){justify-content:flex-start}#yard .yshop{left:8px;top:auto;width:auto}#yard .yhud canvas{width:68px;height:68px}#yard .yhud p{font-size:13px}}`;
    document.head.appendChild(st);
    root = document.createElement('div'); root.id = 'yard'; root.hidden = true;
    root.setAttribute('aria-label', 'Town plaza');
    root.innerHTML = `<div class="ytop"><button data-y="leave">◀ Town</button><b>Town Plaza</b><span class="ygold"></span><button data-y="places">☰ Places</button></div>
<div class="yplaces" hidden>${PLACE_LIST.map(([id, n]) => `<button data-y="go:${id}">${n}</button>`).join('')}</div>
<div class="yview"><canvas class="yc"></canvas><div class="yprompt" hidden></div><div class="yshop" hidden></div><div class="yhud" hidden role="dialog"></div></div>
<div class="ypad">${[['jump', 'Jump', 'Space'], ['dash', 'Dash', 'Shift'], ['attack', 'Attack', 'J'], ['heavy', 'Slam', 'K'], ['parry', 'Parry', 'L'], ['talk', 'Talk', 'E'], ['bag', 'Bag', 'Q']].map(([a, n, key]) => `<button data-y="${a}">${n}<small>${key}</small></button>`).join('')}</div>`;
    document.body.appendChild(root);
    cv = root.querySelector('canvas.yc'); g = cv.getContext('2d');
    hud = root.querySelector('.yhud'); shopEl = root.querySelector('.yshop'); promptEl = root.querySelector('.yprompt'); barEl = root.querySelector('.ygold');
    root.addEventListener('click', e => {
      e.stopPropagation();
      const b = e.target.closest('[data-y]'); if (b && !b.disabled) press(b.dataset.y);
    });
    cv.addEventListener('pointerdown', e => { if (e.button) return; cv.setPointerCapture(e.pointerId); point(e, true); });
    cv.addEventListener('pointermove', e => { if (e.buttons & 1) point(e, false); });
    addEventListener('resize', () => { if (!root.hidden) size(); });
    addEventListener('keydown', key, true);
    addEventListener('keyup', e => held.delete(e.code), true);
    addEventListener('blur', () => held.clear());
  }
  function size() {
    const view = root.querySelector('.yview'), w = view.clientWidth, narrow = w <= 640, h = Math.min(view.clientHeight, w * (narrow ? 1.25 : 1.1)), dpr = Math.min(2, devicePixelRatio || 1);
    VW = Math.min(W, VH * w / Math.max(1, h));
    const cssW = VW * h / VH;
    cv.style.width = cssW + 'px'; cv.style.height = h + 'px';
    cv.width = Math.round(cssW * dpr); cv.height = Math.round(h * dpr);
    k = cv.height / VH; bg = bake(Math.min(3, k));
    // on a phone the street sits at the top and the shop takes the room under it
    shopEl.style.height = narrow ? Math.max(230, view.clientHeight - h) + 'px' : '';
  }

  // ---------- input ----------
  function key(e) {
    if (root.hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Tab' || (e.code === 'Enter' && e.target.tagName === 'BUTTON')) return;
    e.preventDefault(); e.stopPropagation();
    if (Object.values(KEYS).some(l => l.includes(e.code))) { held.add(e.code); goal = null; return; }
    if (e.repeat) return;
    if (e.code === 'F2') { debug = !debug; return; }
    if (e.code === 'Escape') return focus ? (focus.say(focus.farewell(), null, 'now'), close()) : leave();
    const num = /^(Digit|Numpad)([1-4])$/.exec(e.code);
    if (num) return choose(num[2]);
    const act = { Space: 'jump', ShiftLeft: 'dash', ShiftRight: 'dash', KeyJ: 'attack', KeyK: 'heavy', KeyL: 'parry', KeyE: 'talk', KeyQ: 'bag' }[e.code];
    if (act) press(act);
  }
  function choose(n) {
    if (!focus) return;
    const d = focus.dialog(api);
    if (d.shop) { const tab = PELL_TABS[n - 1]; if (tab) focus.tab = tab[0]; return; }
    const o = d.options.find(o => o.key === n);
    if (o && !o.off) o.run();
  }
  function press(a) {
    wake();
    if (a === 'leave') return leave();
    if (a === 'places') { const bar = root.querySelector('.yplaces'); bar.hidden = !bar.hidden; return size(); }
    if (a.startsWith('go:')) return enter(a.slice(3));
    if (a === 'attack') return swing('attack');
    if (a === 'heavy') return swing('heavy');
    if (a === 'jump') { if (!P.z && !P.vz) { P.vz = 150; sfx('ready'); } return; }
    if (a === 'dash') return dash();
    if (a === 'parry') { if (!P.act) { P.act = { k: 'parry', t: 0, dur: .45 }; P.parried = now; npcEvents.emit('player:parry'); } return; }
    if (a === 'talk') { const n = npcManager.getClosestInteractable(P), d = doorNear(34); if (d && (!n || Math.hypot(d.x - P.x, d.y - P.y) < n.dist(P))) return enter(d.id); if (n) talk(n); else toast('Nobody is close enough to talk to.'); return; }
    if (a === 'bag') {
      const id = ['salve', 'draught', 'whet'].find(i => npcState().pell.items[i] && !npcState().boosts[i]);
      if (id && pellUse(id)) { float(P.x, P.y - 76, [...PELL_POTIONS, ...PELL_MATERIALS].find(i => i.id === id).n + ' ready', '#8fe8a8'); sfx('ready'); }
      else toast('Nothing to use. Pell sells draughts, salves and whetstones.');
      return;
    }
    if (a.startsWith('opt:')) return choose(a.slice(4));
    if (a.startsWith('tab:')) { focus.tab = a.slice(4); return; }
    if (a.startsWith('buy:')) {
      const text = pellBuy(a.slice(4));
      if (text) { float(P.x, P.y - 76, text, '#ffd66b'); focus.sold(); sfx('clang'); }
      return;
    }
    if (a.startsWith('wear:')) { const i = S.inv.find(i => i.id === a.slice(5)); if (i) { equip(i.id, i.p); S.hp = Math.min(S.hp, stats().max); save(); sfx('clang'); } return; }
    if (a === 'bridge') return focus.bridge();
    if (a === 'shut') { focus.say(focus.farewell(), 'wave_pitch', 'now'); close(); }
  }
  function point(e, first) {
    const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.height * VH + camX, y = (e.clientY - r.top) / r.height * VH + camY;
    const hit = first && npcManager.list().find(n => Math.abs(x - n.x) < 18 && y > n.y - 72 && y < n.y + 6);
    if (hit) {
      if (hit.inReach(P)) return talk(hit);
      goal = { x: hit.x + (P.x < hit.x ? -36 : 36), y: hit.y + 6, talk: hit };
    } else {
      // a tap on a door walks there and goes in
      const d = DOORS.find(d => Math.abs(x - d.x) < 28 && y > d.y - 70 && y < d.y + 12);
      goal = d ? { x: d.x, y: d.y + 2, door: d } : clear(x, Math.max(TOP, Math.min(BOT, y)));
    }
  }

  // the fountain and the board: where his feet cannot go, and so where no walk may end
  const SOLID = [[FOUNT.x, FOUNT.y, FOUNT.rx + 14, FOUNT.ry + 9], [BOARD.x, BOARD.y - 6, 34, 9]];
  function clear(x, y) {
    for (const [cx, cy, rx, ry] of SOLID) {
      const nx = (x - cx) / rx, ny = (y - cy) / ry, d = Math.hypot(nx, ny);
      if (d < 1.04) { x = cx + (d ? nx / d : 0) * rx * 1.04; y = cy + (d ? ny / d : 1) * ry * 1.04; }
    }
    return { x, y };
  }

  // ---------- the hero's moves ----------
  function swing(kind) {
    if (P.act && !(P.act.k === 'dash' && P.act.t > .1) && !(P.act.k === 'attack' && P.act.t > P.act.dur - .12)) return;
    const quick = npcState().osric.lessonUnlocked ? .9 : 1;
    P.chain = now - P.lastSwing < 1 ? P.chain + 1 : 1; P.lastSwing = now;
    P.act = kind === 'heavy' ? { k: 'heavy', t: 0, at: .36, dur: .75 * quick } : { k: 'attack', t: 0, at: .28, dur: .62 * quick };
    goal = null; npcEvents.emit('player:attack'); people.mira.onAttack(); sfx('slash');
  }
  function dash() {
    if (P.dashCool > 0 || (P.act && P.act.k !== 'parry' && P.act.t < P.act.dur * .6)) return;
    let dx = (down('right') ? 1 : 0) - (down('left') ? 1 : 0), dy = (down('down') ? 1 : 0) - (down('up') ? 1 : 0);
    if (!dx && !dy) dx = P.face;
    P.act = { k: 'dash', t: 0, dur: .24, dx, dy }; P.dashCool = .45; goal = null;
    P.dashes = now - P.lastDash < 2.5 ? P.dashes + 1 : 1; P.lastDash = now; P.dashed = now;
    npcEvents.emit('player:dash'); sfx('slash');
  }
  // the moment a blow lands
  function land(act) {
    const heavy = act.k === 'heavy', s = stats();
    const targets = [post, ...(drill ? drill.dummies : [])].filter(d => {
      const dx = (d.x - P.x) * P.face, dy = Math.abs(d.y - P.y);
      return heavy ? Math.hypot(d.x - P.x, dy * 1.8) < 66 : dx > -8 && dx < 56 && dy < 24;
    });
    if (heavy) { cues.push({ x: P.x + P.face * 22, y: P.y, t: 0, ring: 1 }); npcEvents.emit('player:explosion'); sfx('clang'); }
    if (!targets.length) { P.misses++; P.chain = 0; npcEvents.emit('player:miss'); return; }
    P.misses = 0;
    for (const d of targets) {
      const crit = Math.random() * 100 < s.crit;
      let dmg = rnd(s.lo, s.hi) * (crit ? 2 : 1) * (heavy ? 1.6 : 1);
      // North-Gate Breach: the first blow after a dash or a parry
      if (npcState().vexley.maneuverUnlocked && now - Math.max(P.dashed, P.parried) < 1.2) { dmg *= 1.2; P.dashed = P.parried = -9; }
      d.shake = .3; float(d.x, d.y - 62, Math.round(dmg) + (crit ? '!' : ''), crit ? '#ffd45a' : '#fff');
      if (!d.post && drill) drill.hits++;
    }
    npcEvents.emit('player:hit');
    if (P.chain >= 3) { npcEvents.emit('player:combo'); P.chain = 0; }
  }
  const down = dir => KEYS[dir].some(c => held.has(c));

  function step(dt) {
    P.dashCool -= dt; P.flash = Math.max(0, P.flash - dt); post.shake = Math.max(0, post.shake - dt);
    let dx = (down('right') ? 1 : 0) - (down('left') ? 1 : 0), dy = (down('down') ? 1 : 0) - (down('up') ? 1 : 0);
    if (!dx && !dy && goal) {
      const gx = goal.x - P.x, gy = goal.y - P.y, d = Math.hypot(gx, gy);
      if (d < 4) { const t = goal.talk, door = goal.door; goal = null; if (t && t.inReach(P)) talk(t); if (door) armed = true; }
      else { dx = gx / d; dy = gy / d; }
    }
    const len = Math.hypot(dx, dy) || 1, slow = down('slow');
    const speed = (slow ? 42 : 108) * (P.act && P.act.k !== 'dash' && !P.z ? .15 : 1);
    P.moving = !!(dx || dy); P.slow = slow;
    if (P.moving && !(P.act && P.act.k !== 'dash')) { if (Math.abs(dx) > .15) P.face = Math.sign(dx); P.walk += dt * (slow ? .55 : 1); }
    if (P.act && P.act.k === 'dash') { P.x += P.act.dx * 300 * dt; P.y += P.act.dy * 160 * dt; ghosts.push({ x: P.x, y: P.y, z: P.z, face: P.face, life: .22 }); }
    else if (P.moving) { P.x += dx / len * speed * dt; P.y += dy / len * speed * .7 * dt; }
    if (P.vz || P.z) { P.z += P.vz * dt; P.vz -= 430 * dt; if (P.z <= 0) { P.z = P.vz = 0; cues.push({ x: P.x, y: P.y, t: 0, dust: 1 }); } }
    if (P.act) {
      const a = P.act, was = a.t; a.t += dt;
      if (a.at && was < a.at && a.t >= a.at) land(a);
      if (a.t >= a.dur) P.act = null;
    }
    // townsfolk only nudge: you can always push through
    for (const n of npcManager.list()) {
      const ox = P.x - n.x, oy = (P.y - n.y) * 1.8, d = Math.hypot(ox, oy);
      if (n.collide && d < n.collide && !P.z) { const push = (n.collide - d) * Math.min(1, dt * 8); P.x += (ox / (d || 1)) * push; P.y += (oy / (d || 1)) * push / 1.8; }
    }
    // the fountain and the board stand solid; walking into one slides him round it
    for (const [cx, cy, rx, ry] of SOLID) {
      const nx = (P.x - cx) / rx, ny = (P.y - cy) / ry, d = Math.hypot(nx, ny);
      if (d >= 1) continue;
      P.x = cx + nx / (d || 1) * rx; P.y = cy + (d ? ny / d : 1) * ry;
      if (goal) { // he picks a side once and keeps to it, or he would dither in front of the basin
        const turn = goal.turn || (goal.turn = -ny * (goal.x - P.x) + nx * (goal.y - P.y) >= 0 ? 1 : -1); P.x += -ny * turn * 160 * dt; P.y += nx * turn * 90 * dt; }
    }
    P.x = Math.max(24, Math.min(W - 24, P.x)); P.y = Math.max(TOP, Math.min(BOT, P.y));
    P.busy = !!(focus || drill);
    const s = stats(); P.maxHp = s.max; P.hp = Math.min(S.hp, s.max);
    if (drill) stepDrill(dt);
    npcManager.focus = focus;
    npcManager.updateAll(dt, P, { busy: !!drill, cue: (x, y) => cues.push({ x, y, t: 0, spark: 1 }) });
    if (focus && (!focus.inReach(P) || !focus.available())) { focus.say(focus.farewell(), null, 'now'); close(); }
    for (const f of floaters) { f.t += dt; f.y -= 22 * dt; }
    floaters = floaters.filter(f => f.t < 1.1);
    for (const c of cues) c.t += dt;
    cues = cues.filter(c => c.t < .6);
    for (const h of ghosts) h.life -= dt;
    ghosts = ghosts.filter(h => h.life > 0);
    camX += (Math.max(0, Math.min(W - VW, P.x - VW / 2)) - camX) * Math.min(1, dt * 7);
    camY += (aimY() - camY) * Math.min(1, dt * 7);
    const d = doorNear(14);
    if (!doorNear(30)) armed = true;
    else if (d && armed && !drill && !focus) enter(d.id);
  }
  // while someone is talking the hero is lifted clear of the panel
  const aimY = () => Math.max(0, Math.min(H - VH, P.y - VH * (focus ? .5 : .72)));

  // ---------- the doors ----------
  const doorNear = r => DOORS.find(d => Math.hypot(P.x - d.x, (P.y - d.y) * 1.6) < r);
  const shut = id => UNLOCK[id] && !unlocked(id);
  function enter(id) {
    armed = false; goal = null; held.clear();
    if (shut(id)) return toast(UNLOCK[id].why);
    lastDoor = DOORS.find(d => d.id === id) || null;
    leave(); tab = 'town'; act('open:' + id);
  }
  // how many things wait behind a door
  function waiting(id) {
    if (shut(id)) return 0;
    if (id === 'forge') return RECIPES.filter(r => !MATS[r[0]] && !owned(r[0]) && makeable(r) > 0).length;
    if (id === 'bounty') return QUESTS.filter(q => questOpen(q) && hunted(q) >= q.need).length;
    return 0;
  }
  function marker(x, y, text, col) {
    y += Math.sin(now * 4) * 2;
    disc(g, col, x, y, 7, 7, 1.4); g.fillStyle = '#2a1a10'; g.font = 'bold 10px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText(text, x, y + 3.5);
  }
  function drawDoor(d) {
    const locked = shut(d.id), near = Math.hypot(P.x - d.x, (P.y - d.y) * 1.6) < 46, x = d.x, b = d.board ? d.y - 14 : 184;
    g.fillStyle = near && !locked ? '#ffd66b55' : '#00000030'; g.beginPath(); g.ellipse(x, d.y, 22, 6, 0, 0, 7); g.fill();
    let top = b - 58;
    if (d.board) {
      g.fillStyle = '#0006'; g.beginPath(); g.ellipse(x, b, 34, 5, 0, 0, 7); g.fill();
      g.fillStyle = '#4a321f'; g.fillRect(x - 28, b - 44, 5, 44); g.fillRect(x + 23, b - 44, 5, 44);
      g.fillStyle = '#6a4a2a'; g.fillRect(x - 32, b - 50, 64, 32); g.fillStyle = '#3a2618'; g.fillRect(x - 35, b - 54, 70, 5);
      for (const [px, py, w, h] of [[-27, -46, 14, 20], [-9, -44, 17, 14], [12, -47, 15, 22], [-6, -28, 12, 8]]) { g.fillStyle = '#e8d8b0'; g.fillRect(x + px, b + py, w, h); g.fillStyle = '#6a4a3a'; for (let i = 3; i < h - 2; i += 4) g.fillRect(x + px + 2, b + py + i, w - 4, 1); g.fillStyle = '#a8322a'; g.fillRect(x + px + w / 2 - 1, b + py - 1, 2, 2); }
      top = b - 58;
    } else if (d.cart) {
      g.fillStyle = '#0007'; g.beginPath(); g.ellipse(x, b + 2, 36, 5, 0, 0, 7); g.fill();
      g.fillStyle = '#2a1f30'; g.beginPath(); g.moveTo(x - 30, b - 24); g.quadraticCurveTo(x - 26, b - 56, x, b - 56); g.quadraticCurveTo(x + 26, b - 56, x + 30, b - 24); g.fill();
      g.fillStyle = '#4a3424'; g.fillRect(x - 32, b - 26, 64, 15);
      g.fillStyle = '#120c18'; g.beginPath(); g.moveTo(x - 11, b - 26); g.quadraticCurveTo(x, b - 54, x + 11, b - 26); g.fill();
      for (const wx of [-21, 21]) { disc(g, '#3a2618', x + wx, b - 8, 9); disc(g, '#8a6a42', x + wx, b - 8, 2.5); }
      const glow = g.createRadialGradient(x + 36, b - 36, 1, x + 36, b - 36, 22); glow.addColorStop(0, '#7affb088'); glow.addColorStop(1, '#0000'); g.fillStyle = glow; g.fillRect(x + 14, b - 58, 44, 44);
      disc(g, '#b8ffd0', x + 36, b - 36 + Math.sin(now * 2) * 1.5, 3, 4);
    } else {
      g.fillStyle = '#6a5c66'; g.beginPath(); g.moveTo(x - 19, b); g.lineTo(x - 19, b - 34); g.quadraticCurveTo(x, b - 62, x + 19, b - 34); g.lineTo(x + 19, b); g.fill();
      g.fillStyle = locked ? '#3a3236' : d.wood; g.beginPath(); g.moveTo(x - 14, b); g.lineTo(x - 14, b - 32); g.quadraticCurveTo(x, b - 53, x + 14, b - 32); g.lineTo(x + 14, b); g.fill();
      g.fillStyle = '#0005'; for (const o of [-7, 0, 7]) g.fillRect(x + o, b - 36, 1, 36);
      disc(g, '#d8b45a', x + 8, b - 18, 1.8);
      top = b - 64;
    }
    const label = locked ? '🔒 ' + d.n : d.n;
    g.font = 'bold 8px system-ui,sans-serif'; g.textAlign = 'center';
    const w = g.measureText(label).width + 10;
    g.fillStyle = '#241813ee'; g.strokeStyle = near ? '#ffd66b' : '#a8824a'; g.lineWidth = 1; g.beginPath(); g.roundRect(x - w / 2, top - 11, w, 13, 4); g.fill(); g.stroke();
    g.fillStyle = locked ? '#b8a890' : '#f3e7cf'; g.fillText(label, x, top - 1.5);
    const n = waiting(d.id); if (n) marker(x + w / 2 + 8, top - 5, n > 9 ? '9+' : String(n), '#ffd66b');
  }

  // ---------- the fountain: a round green stone basin, four ball-topped posts, a live jet ----------
  function drawFountain() {
    const { x, y, rx, ry } = FOUNT, wall = 15;
    const oval = (cx, cy, a, b, col, stroke) => { g.fillStyle = col; g.beginPath(); g.ellipse(cx, cy, a, b, 0, 0, 7); g.fill(); if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.2; g.stroke(); } };
    const post = a => { const px = x + Math.cos(a) * (rx - 4), py = y - wall + Math.sin(a) * (ry - 3); g.fillStyle = '#5d8a70'; g.fillRect(px - 4, py - 18, 8, 22); g.fillStyle = '#ffffff22'; g.fillRect(px - 3, py - 18, 2, 22); g.fillStyle = '#44684f'; g.fillRect(px - 5.5, py - 20, 11, 3.5); disc(g, '#79ab8a', px, py - 25, 5.5, 5.5, 1.2); disc(g, '#b8dcc4', px - 1.8, py - 27, 1.4, 1.4, 0); };
    oval(x, y + 3, rx + 8, ry + 6, '#00000055');
    g.fillStyle = '#4f7a62'; g.beginPath(); g.ellipse(x, y - wall, rx, ry, 0, 0, Math.PI); g.lineTo(x - rx, y); g.ellipse(x, y, rx, ry, 0, Math.PI, 0, true); g.lineTo(x + rx, y - wall); g.fill();
    g.strokeStyle = '#2c4638'; g.lineWidth = 1;
    for (let i = 1; i < 12; i++) { const a = i / 12 * Math.PI, px = x + Math.cos(a) * rx, py = Math.sin(a) * ry; g.beginPath(); g.moveTo(px, y - wall + py); g.lineTo(px, y + py); g.stroke(); }
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI); g.stroke();
    post(Math.PI * 1.25); post(Math.PI * 1.75);
    oval(x, y - wall, rx, ry, '#7fae8f', '#2c4638');
    oval(x, y - wall + 1, rx - 9, ry - 6, '#2f6f86', '#2c4638');
    for (let i = 0; i < 3; i++) { const u = (now * .55 + i / 3) % 1; g.strokeStyle = 'rgba(190,235,255,' + (.55 * (1 - u)) + ')'; g.lineWidth = .8; g.beginPath(); g.ellipse(x, y - wall + 2, 8 + u * (rx - 20), 3 + u * (ry - 11), 0, 0, 7); g.stroke(); }
    // the stem and bowl
    g.fillStyle = '#5d8a70'; g.fillRect(x - 6, y - wall - 28, 12, 30); oval(x, y - wall + 2, 11, 4, '#44684f');
    oval(x, y - wall - 28, 19, 7, '#7fae8f', '#2c4638'); oval(x, y - wall - 29, 14, 4.5, '#3f86a0');
    const top = y - wall - 30;
    g.lineCap = 'round';
    g.strokeStyle = '#cdefff99'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, top); g.lineTo(x, top - 22 - Math.sin(now * 9) * 2); g.stroke();
    for (let i = 0; i < 64; i++) {
      const u = (now * .95 + (i * 37 % 64) / 64) % 1, a = i * 2.4, reach = 18 + (i % 5) * 5, px = x + Math.cos(a) * u * reach, fall = Math.sin(a) * u * reach * .42;
      const py = top - 22 + fall - Math.sin(u * Math.PI) * 14 + u * u * 38;
      g.fillStyle = i % 4 ? '#bfe6ffcc' : '#ffffffdd'; g.fillRect(px - .9, py - .9, 1.8, 2.4);
      if (u > .88) { g.strokeStyle = 'rgba(220,245,255,' + (1 - u) * 6 + ')'; g.lineWidth = .8; g.beginPath(); g.ellipse(px, top + 17 + fall, (u - .86) * 40, (u - .86) * 14, 0, 0, 7); g.stroke(); }
    }
    post(Math.PI * .25); post(Math.PI * .75);
  }

  // ---------- the sparring drill ----------
  function startDrill(npc) {
    close();
    drill = { t: 15, hits: 0, dodges: 0, npc, dummies: [[152, 210], [346, 232], [372, 194]].map(([x, y], i) => ({ x, y, shake: 0, wait: 1.2 + i * 1.3, swing: 0 })) };
    npc.say('Eight clean hits, two dodges. Move!', 'drill_bark', 'now', 0);
  }
  function stepDrill(dt) {
    drill.t -= dt;
    for (const d of drill.dummies) {
      d.shake = Math.max(0, d.shake - dt);
      if (!d.swing) {
        if ((d.wait -= dt) > 0) continue;
        const near = Math.hypot(P.x - d.x, (P.y - d.y) * 1.8) < 70;
        if (near) { d.swing = .001; d.side = Math.sign(P.x - d.x) || 1; }
        continue;
      }
      const was = d.swing; d.swing += dt;
      if (was < .8 && d.swing >= .8) {
        const safe = P.z > 14 || (P.act && (P.act.k === 'dash' || P.act.k === 'parry')) || Math.hypot(P.x - d.x, (P.y - d.y) * 1.8) > 50;
        if (safe) { drill.dodges++; float(P.x, P.y - 78, P.act && P.act.k === 'parry' ? 'Parry!' : 'Dodge!', '#8fd8ff'); if (P.act && P.act.k === 'parry') sfx('clang'); }
        else { P.flash = .3; float(P.x, P.y - 78, 'Hit!', '#ff7a6a'); }
      }
      if (d.swing > 1.15) { d.swing = 0; d.wait = 2 + Math.random() * 1.5; }
    }
    if (drill.t <= 0) { const d = drill; drill = null; d.npc.drillDone(d.hits >= 8 && d.dodges >= 2); if (d.hits >= 8 && d.dodges >= 2) { npcEvents.emit('drill:passed'); sfx('win'); } }
  }

  // ---------- panels ----------
  function talk(n) {
    if (drill) return;
    if (focus && focus !== n) close();
    focus = n; sig = ''; goal = null;
    P.face = n.x >= P.x ? 1 : -1;
  }
  function close() {
    if (focus) { focus.mood = focus.line = null; focus.onClose?.(); }
    focus = null; sig = ''; hud.hidden = shopEl.hidden = true;
  }
  function panels() {
    const near = !focus && !drill && npcManager.getClosestInteractable(P);
    const prompt = drill ? `Drill ${Math.ceil(drill.t)}s · hits ${drill.hits}/8 · dodges ${drill.dodges}/2` : near ? `E · Talk to ${near.name}` : '';
    if (promptEl.textContent !== prompt) promptEl.textContent = prompt;
    promptEl.hidden = !prompt;
    const bar = `🪙 ${S.gold} · 🧪 ${S.potions}`;
    if (barEl.textContent !== bar) barEl.textContent = bar;
    if (!focus) return;
    const d = focus.dialog(api);
    const state = d.shop
      ? [focus.tab, d.line, d.mood, S.gold, S.potions, S.mats.scrap, JSON.stringify(npcState().pell.items), JSON.stringify(S.eq), lvl()].join()
      : JSON.stringify([d.line, d.mood, d.lines, d.options.map(o => [o.label, o.off])]);
    if (state === sig) return;
    const scroll = shopEl.querySelector('ul')?.scrollTop || 0;
    sig = state;
    const who = `<div><b>${focus.name}</b> <small>${focus.title}</small><p>“${d.line}”</p></div>`;
    if (d.shop) {
      hud.hidden = true; shopEl.hidden = false;
      const list = PELL_TABS.find(t => t[0] === focus.tab)[2];
      shopEl.innerHTML = `<div class="row" style="flex-wrap:nowrap;align-items:flex-start"><canvas width="112" height="112" style="width:56px;height:56px"></canvas>${who}</div>
<div class="row"><button data-y="bridge">The Plank Bridge</button><button data-y="shut">Close</button></div>
<div class="row">${PELL_TABS.map(([id, n], i) => `<button data-y="tab:${id}" class="${id === focus.tab ? 'on' : ''}">${i + 1} ${n}</button>`).join('')}</div>
<ul>${list.map(shopRow).join('')}</ul>`;
      shopEl.querySelector('ul').scrollTop = scroll;
      focus.portrait(shopEl.querySelector('canvas'), d.mood);
      return;
    }
    shopEl.hidden = true; hud.hidden = false;
    hud.className = 'yhud' + (d.dark ? ' dark' : d.whisper ? ' whisper' : '');
    hud.innerHTML = `<canvas width="208" height="208"></canvas>${who.replace('</p></div>', `</p>${(d.lines || []).map(l => `<small>${l}</small><br>`).join('')}</div>`)}
<div class="yopts">${d.options.map(o => `<button data-y="opt:${o.key}" ${o.off ? 'disabled' : ''}>${o.key}. ${o.label}</button>`).join('')}</div>`;
    focus.portrait(hud.querySelector('canvas'), d.mood);
  }
  function shopRow(i) {
    const weapon = i.v !== undefined, have = pellHeld(i.id), worn = Object.values(S.eq).some(e => e.id === i.id);
    const info = weapon ? `Damage +${i.v} · speed ${i.spd > 0 ? '+' : ''}${i.spd} · level ${i.lv}` : i.d;
    const btn = weapon && worn ? '<button disabled>Equipped</button>'
      : weapon && have ? `<button data-y="wear:${i.id}">Equip</button>`
        : `<button data-y="buy:${i.id}" ${S.gold < i.price || (i.lv && lvl() < i.lv) ? 'disabled' : ''}>${i.price}g</button>`;
    return `<li><span><b>${i.n}</b>${!weapon && have ? ` ×${have}` : ''}<br><small>${info}</small></span>${btn}</li>`;
  }

  // ---------- drawing ----------
  const float = (x, y, text, col) => floaters.push({ x, y, text, col, t: 0 });
  function heroPose(t, z, act) {
    const look = packOf(S.cls), A = look && pimg[look][1].anim;
    let p;
    if (act && (act.k === 'attack' || act.k === 'heavy')) {
      p = pose(t, { k: act.k, t: act.t * (act.k === 'heavy' ? .6 / act.dur : .6 / act.dur) });
      if (A) p.sf = [act.k === 'heavy' && A.skill ? 'skill' : 'attack', act.t, act.at, act.dur];
    } else if (act && act.k === 'parry') {
      p = { ...R_BASE, a: 1.5, e: 1.9, w: 3.9, lean: -.08, lf: .6, lb: -.6, kf: .6 };
      if (A) p.sf = ['attack', .05, .28, .62];
    } else if (act && act.k === 'dash') {
      p = { ...R_gait('run', now * 20), lean: .5 };
      if (A && A.run) p.sf = ['run', P.walk * 2];
    } else if (z > 1) {
      p = { ...R_BASE, lf: .8, kf: 1.2, lb: -.3, kb: 1, lean: .12, w: 3.3 };
      if (A && A.leap) p.sf = ['leap', Math.max(0, (150 - P.vz) / 700), .2, .5];
    } else if (P.moving) {
      p = R_gait(P.slow ? 'walk' : 'run', P.walk * (P.slow ? 9 : 14));
      if (A) p.sf = P.slow && A.walk ? ['walk', P.walk] : A.run ? ['run', P.walk] : undefined;
    } else {
      p = pose(t);
      if (A && A.stance) p.sf = ['stance', t];
    }
    return p;
  }
  function drawHero() {
    for (const h of ghosts) hero(g, { x: h.x, y: h.y - h.z, sc: HSC_Y }, heroPose(now, h.z, { k: 'dash' }), now, { face: -h.face, alpha: h.life * 1.6 });
    g.fillStyle = '#0007'; g.beginPath(); g.ellipse(P.x, P.y, 18 - P.z * .08, 4.5 - P.z * .02, 0, 0, 7); g.fill();
    g.save(); if (P.flash) g.filter = 'brightness(2.2)';
    hero(g, { x: P.x, y: P.y - P.z, sc: HSC_Y }, heroPose(now, P.z, P.act), now, { face: -P.face });
    g.restore();
  }
  function drawDummy(d) {
    const wob = d.shake ? Math.sin(d.shake * 60) * d.shake * .5 : 0, sw = d.swing || 0;
    g.fillStyle = '#0007'; g.beginPath(); g.ellipse(d.x, d.y, 14, 4, 0, 0, 7); g.fill();
    g.save(); g.translate(d.x, d.y); g.rotate(wob);
    limb(g, '#6a4526', [[0, 0], [0, -46]], 5);
    shape(g, '#c9a15a', [[-10, -44], [10, -44], [8, -18], [-8, -18]], 1.4);
    g.strokeStyle = '#8a6a32'; g.lineWidth = 1; for (let i = -6; i <= 6; i += 4) { g.beginPath(); g.moveTo(i, -42); g.lineTo(i * .8, -20); g.stroke(); }
    disc(g, '#d8b878', 0, -52, 8, 8.5); disc(g, '#a8322a', 0, -31, 4.5, 4.5, 1);
    if (!d.post) {
      // the arm winds back, then comes round at you
      const u = sw < .8 ? Math.min(1, sw / .6) * -1 : Math.min(1, (sw - .8) / .12), a = sw ? (u < 0 ? -.2 - 1.9 * -u : -2.1 + 3.4 * u) : .3, s = d.side || 1;
      limb(g, '#7a5230', [[0, -38], [Math.cos(a) * 24 * s, -38 + Math.sin(a) * 24]], 4);
      disc(g, '#8a8f98', Math.cos(a) * 26 * s, -38 + Math.sin(a) * 26, 4.5);
    } else limb(g, '#7a5230', [[-18, -36], [18, -36]], 4);
    g.restore();
    if (sw && sw < .8) { g.fillStyle = '#ffd45a'; g.font = 'bold 14px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('!', d.x, d.y - 66); }
  }
  function bubble(n) {
    const b = n.bubble; if (!b) return;
    g.font = `${n.id === 'elowen' ? 'italic ' : ''}8px system-ui,sans-serif`;
    const lines = [''];
    for (const word of b.text.split(' ')) {
      const test = (lines[lines.length - 1] + ' ' + word).trim();
      if (g.measureText(test).width > 128 && lines[lines.length - 1]) lines.push(word); else lines[lines.length - 1] = test;
    }
    const w = Math.max(...lines.map(l => g.measureText(l).width)) + 12, h = lines.length * 10 + 7;
    const x = Math.max(camX + 4, Math.min(camX + VW - w - 4, n.x - w / 2)), y = Math.max(camY + 4, n.y - (n.height || 70) - 12 - h);
    g.globalAlpha = Math.min(1, b.age * 6, (b.life - b.age) * 3);
    const dark = n.id === 'stranger';
    g.fillStyle = dark ? '#140f1ef2' : '#f7ecd2f2'; g.strokeStyle = dark ? '#7a68b0' : '#5a3a20'; g.lineWidth = 1;
    g.beginPath(); g.roundRect(x, y, w, h, 5); g.fill(); g.stroke();
    const tip = Math.max(x + 8, Math.min(x + w - 8, n.x));
    g.beginPath(); g.moveTo(tip - 4, y + h); g.lineTo(tip, y + h + 5); g.lineTo(tip + 4, y + h); g.fill();
    g.fillStyle = dark ? '#d8f6ff' : '#2a1a10'; g.textAlign = 'center';
    lines.forEach((l, i) => g.fillText(l, x + w / 2, y + 11 + i * 10));
    g.globalAlpha = 1;
  }
  function draw() {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    g.setTransform(k, 0, 0, k, -Math.round(camX * k), -Math.round(camY * k));
    g.imageSmoothingEnabled = true;
    g.drawImage(bg, 0, 0, W, H);
    torches();
    const things = [
      ...npcManager.drawables(),
      ...DOORS.map(d => ({ y: d.board ? d.y - 14 : 184, draw: () => drawDoor(d) })),
      { y: FOUNT.y, draw: drawFountain },
      { y: P.y, draw: drawHero },
      { y: post.y, draw: () => drawDummy(post) },
      ...(drill ? drill.dummies.map(d => ({ y: d.y, draw: () => drawDummy(d) })) : [])
    ].sort((a, b) => a.y - b.y);
    for (const t of things) t.draw(g, now);
    for (const c of cues) {
      const u = c.t / .6;
      g.globalAlpha = 1 - u;
      if (c.spark) { g.strokeStyle = '#ffe08a'; g.lineWidth = 2; g.beginPath(); g.arc(c.x, c.y, 4 + u * 14, 0, 7); g.stroke(); }
      else { g.strokeStyle = c.ring ? '#ffb45a' : '#d8c8a8'; g.lineWidth = c.ring ? 3 : 1.5; g.beginPath(); g.ellipse(c.x, c.y, 8 + u * (c.ring ? 58 : 20), 3 + u * (c.ring ? 18 : 6), 0, 0, 7); g.stroke(); }
    }
    g.globalAlpha = 1;
    for (const n of npcManager.list()) {
      if (n.bubble) bubble(n);
      else { g.font = '7px system-ui,sans-serif'; g.textAlign = 'center'; if (n.near(P)) { g.lineWidth = 2; g.strokeStyle = '#000b'; g.strokeText(n.name, n.x, n.y + 11); g.fillStyle = '#f3e7cf'; g.fillText(n.name, n.x, n.y + 11); } }
    }
    // Osric has a lesson to offer, or one ready to be handed in
    const q = S.cls === 'Footman' && npcState().hunts11 >= 10 && !people.osric.bubble && superQuest();
    if (q && (!q.accepted || q.ready)) marker(people.osric.x, people.osric.y - 84, q.accepted ? '?' : '!', '#ffd66b');
    for (const f of floaters) { g.font = 'bold 11px system-ui,sans-serif'; g.textAlign = 'center'; g.globalAlpha = Math.min(1, (1.1 - f.t) * 3); g.lineWidth = 2.5; g.strokeStyle = '#000c'; g.strokeText(f.text, f.x, f.y); g.fillStyle = f.col; g.fillText(f.text, f.x, f.y); }
    g.globalAlpha = 1;
    if (debug) for (const n of npcManager.list()) {
      g.lineWidth = .6;
      for (const [r, c] of [[n.observationRadius, '#4af'], [n.interactRadius, '#fa4']]) { g.strokeStyle = c; g.beginPath(); g.ellipse(n.x, n.y, r, r / 1.8, 0, 0, 7); g.stroke(); }
      g.fillStyle = '#fff'; g.font = '7px monospace'; g.fillText(`${n.anim}_${n.facing}`, n.x, n.y + 19);
    }
  }

  // ---------- the street itself, painted once per size ----------
  const TORCHES = [48, 196, 470, 566, 776, 980, 1180, 1356];
  function bake(s) {
    const c = document.createElement('canvas'); c.width = Math.round(W * s); c.height = Math.round(H * s);
    const b = c.getContext('2d'); b.scale(s, s);
    let seed = 7; const rr = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const box = (col, x, y, w, h) => { b.fillStyle = col; b.fillRect(x, y, w, h); };
    const poly = (col, pts) => { b.fillStyle = col; b.beginPath(); pts.forEach((p, i) => i ? b.lineTo(...p) : b.moveTo(...p)); b.closePath(); b.fill(); };
    const sky = b.createLinearGradient(0, 0, 0, 150); sky.addColorStop(0, '#161432'); sky.addColorStop(.6, '#4a2c4e'); sky.addColorStop(1, '#c2684a');
    box(sky, 0, 0, W, 160);
    for (let i = 0; i < 260; i++) box(`rgba(255,240,220,${rr() * .7})`, rr() * W, rr() * 80, 1, 1);
    b.fillStyle = '#e8d8c8'; b.beginPath(); b.arc(1010, 36, 15, 0, 7); b.fill(); b.fillStyle = '#b8a4a888'; for (const [x, y, r] of [[1005, 31, 4], [1017, 40, 3], [1008, 44, 2]]) { b.beginPath(); b.arc(x, y, r, 0, 7); b.fill(); }
    for (const [col, base, amp] of [['#3a2547', 112, 46], ['#2a1c38', 128, 30]]) { const pts = [[0, 160]]; for (let x = 0; x <= W + 60; x += 60) pts.push([x, base - rr() * amp]); pts.push([W, 160]); poly(col, pts); }
    // roofs behind the wall
    for (let x = 20; x < W - 60; x += 72 + rr() * 30) {
      const w = 48 + rr() * 26, h = 26 + rr() * 22, y = 140 - h;
      box('#3b2b33', x, y, w, h); poly(rr() < .5 ? '#5a2e2a' : '#2f3550', [[x - 6, y], [x + w / 2, y - 18 - rr() * 10], [x + w + 6, y]]);
      for (let i = 0; i < 2; i++) box(rr() < .65 ? '#ffc96a' : '#1c1420', x + 9 + i * (w - 24), y + 9, 6, 8);
    }
    // stone wall
    box('#554854', 0, 132, W, 48);
    for (let row = 0; row < 5; row++) for (let x = -(row % 2) * 14; x < W; x += 28) { box(`hsl(${300 + rr() * 30},9%,${27 + rr() * 9}%)`, x + 1, 133 + row * 9.4, 26, 8.4); box('#ffffff12', x + 1, 133 + row * 9.4, 26, 1); }
    for (let x = 0; x < W; x += 22) box('#554854', x, 124, 13, 9);
    // ground: sand in the yard, cobbles in the market, moss by the crypt, bare earth at the far end
    const zones = [[0, 500, '#8a6a45', '#a3835a'], [500, 1180, '#5f5560', '#7b707a'], [1180, 1370, '#43534a', '#5a6c5c'], [1370, W, '#3a2e34', '#4e3f44']];
    for (const [x0, x1, col, hi] of zones) {
      box(col, x0, 180, x1 - x0, H - 180);
      if (x0 >= 500 && x0 < 1370) for (let y = 182, r = 0; y < H; y += 6 + r * .5, r++) for (let x = x0 - (r % 2) * 9; x < x1; x += 17) box(rr() < .5 ? hi + '99' : '#0000001c', Math.max(x0, x + 1), y, Math.min(15, x1 - x), 5 + r * .4);
      else for (let i = 0; i < (x1 - x0) * 2; i++) box(rr() < .5 ? hi : '#00000030', x0 + rr() * (x1 - x0), 182 + rr() * (H - 184), 1 + rr() * 2, 1);
    }
    for (const x of [500, 1180, 1370]) { const q = b.createLinearGradient(x - 24, 0, x + 24, 0); q.addColorStop(0, '#0000'); q.addColorStop(.5, '#0004'); q.addColorStop(1, '#0000'); box(q, x - 24, 180, 48, H - 180); }
    const shade = b.createLinearGradient(0, 178, 0, 196); shade.addColorStop(0, '#000a'); shade.addColorStop(1, '#0000'); box(shade, 0, 178, W, 18);
    // the square: rings of paving round the fountain, barrels and tubs along the near edge
    for (let i = 5; i > 0; i--) { b.fillStyle = i % 2 ? '#8d828c' : '#6d626c'; b.beginPath(); b.ellipse(FOUNT.x, FOUNT.y, FOUNT.rx + i * 17, FOUNT.ry + i * 9, 0, 0, 7); b.fill(); }
    b.strokeStyle = '#00000040'; b.lineWidth = 1;
    for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; b.beginPath(); b.moveTo(FOUNT.x + Math.cos(a) * FOUNT.rx, FOUNT.y + Math.sin(a) * FOUNT.ry); b.lineTo(FOUNT.x + Math.cos(a) * (FOUNT.rx + 85), FOUNT.y + Math.sin(a) * (FOUNT.ry + 45)); b.stroke(); }
    for (let x = 90; x < W - 60; x += 150 + rr() * 90) {
      const y = 428 + rr() * 8;
      b.fillStyle = '#0006'; b.beginPath(); b.ellipse(x, y, 15, 4, 0, 0, 7); b.fill();
      if (rr() < .5) { box('#6a4526', x - 11, y - 22, 22, 22); box('#3a2618', x - 12, y - 18, 24, 3); box('#3a2618', x - 12, y - 7, 24, 3); }
      else { box('#6a5c66', x - 12, y - 12, 24, 12); for (let i = 0; i < 16; i++) box(['#4f8a4a', '#6aa45a', '#c8584a', '#e0b84a'][i % 4], x - 12 + rr() * 22, y - 22 + rr() * 11, 4, 4); }
    }
    // training yard: fence, weapon rack, straw targets
    for (let x = 14; x < 470; x += 34) box('#4a321f', x, 158, 6, 24);
    box('#5c3f27', 10, 163, 464, 4); box('#5c3f27', 10, 173, 464, 4);
    box('#4a321f', 340, 148, 46, 4); box('#4a321f', 342, 148, 4, 34); box('#4a321f', 380, 148, 4, 34);
    for (let i = 0; i < 4; i++) { box('#aeb6c2', 350 + i * 8, 140, 2.6, 30); box('#6a4526', 350 + i * 8, 168, 2.6, 9); box('#d8b45a', 348 + i * 8, 167, 7, 2); }
    for (const [x, y] of [[60, 160], [438, 156]]) for (const [r, col] of [[14, '#d8c08a'], [10, '#a8322a'], [6, '#d8c08a'], [2.6, '#a8322a']]) { b.fillStyle = col; b.beginPath(); b.arc(x, y, r, 0, 7); b.fill(); }
    // banners
    for (const [x, col] of [[132, '#8a2a2a'], [300, '#8a2a2a'], [500, '#a86a22'], [1180, '#2f6a58']]) { box('#2a1a14', x - 9, 122, 18, 3); poly(col, [[x - 8, 125], [x + 8, 125], [x + 8, 158], [x, 150], [x - 8, 158]]); box('#d8b45a', x - 1.5, 132, 3, 10); box('#d8b45a', x - 4, 135.5, 8, 3); }
    const awning = (x, w, a, c2) => {
      box('#3a2618', x, 140, 4, 42); box('#3a2618', x + w - 4, 140, 4, 42);
      for (let i = 0; i < w; i += 12) poly(i / 12 % 2 ? c2 : a, [[x + i, 128], [x + Math.min(w, i + 12), 128], [x + Math.min(w, i + 12), 144], [x + i + 6, 149], [x + i, 144]]);
    };
    awning(590, 130, '#7a3a2a', '#5c2a22'); awning(820, 144, '#3d6a48', '#d8c48a');
    // Quill's archive: shelves behind a wide window
    box('#3c2c28', 1042, 112, 108, 70); poly('#2f3550', [[1034, 112], [1096, 86], [1158, 112]]); box('#1c1216', 1054, 124, 84, 36);
    for (let r = 0; r < 3; r++) { for (let x = 1058; x < 1134; x += 5) box(`hsl(${rr() * 360},30%,${30 + rr() * 20}%)`, x, 126 + r * 11 + rr() * 2, 3.6, 8); box('#6a4a2a', 1054, 135 + r * 11, 84, 2); }
    // the crypt steps
    box('#343c3c', 1244, 108, 96, 74); poly('#465050', [[1236, 110], [1292, 82], [1348, 110]]);
    b.fillStyle = '#0c1214'; b.beginPath(); b.moveTo(1266, 182); b.lineTo(1266, 140); b.quadraticCurveTo(1292, 108, 1318, 140); b.lineTo(1318, 182); b.fill();
    for (let i = 0; i < 4; i++) box(['#5a6664', '#4c5856'][i % 2], 1270 - i * 4, 164 + i * 5, 44 + i * 8, 5);
    for (let i = 0; i < 40; i++) box('#5c8a5a88', 1240 + rr() * 104, 112 + rr() * 66, 2, 2);
    // dead tree at the far end
    b.strokeStyle = '#1c1218'; b.lineCap = 'round';
    for (const [w, pts] of [[9, [[1490, 184], [1484, 140], [1490, 108]]], [5, [[1485, 146], [1458, 122], [1452, 100]]], [3, [[1488, 120], [1510, 100], [1508, 84]]], [2, [[1458, 122], [1436, 118]]]]) { b.lineWidth = w; b.beginPath(); pts.forEach((p, i) => i ? b.lineTo(...p) : b.moveTo(...p)); b.stroke(); }
    return c;
  }
  function torches() {
    g.save();
    for (const x of TORCHES) {
      const f = Math.sin(now * 11 + x) * Math.sin(now * 7.3 + x * 2);
      g.fillStyle = '#3a2618'; g.fillRect(x - 1.5, 146, 3, 16);
      g.globalCompositeOperation = 'lighter';
      const q = g.createRadialGradient(x, 143, 1, x, 143, 30 + f * 4); q.addColorStop(0, '#ff8a2a55'); q.addColorStop(1, '#0000'); g.fillStyle = q; g.fillRect(x - 36, 107, 72, 72);
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = '#ff9a2e'; g.beginPath(); g.ellipse(x, 142 - f, 3, 5 + f * 1.5, 0, 0, 7); g.fill();
      g.fillStyle = '#ffe08a'; g.beginPath(); g.ellipse(x, 143.5, 1.5, 2.6, 0, 0, 7); g.fill();
    }
    g.restore();
  }

  // ---------- open and close ----------
  function frame(ms) {
    if (root.hidden) { raf = 0; return; }
    const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; now += dt;
    step(dt); draw(); panels();
    raf = requestAnimationFrame(frame);
  }
  function open() {
    if (!root) dom();
    if (!built) build();
    // back where he went in, one step clear of the door
    const at = lastDoor ? { x: lastDoor.x, y: lastDoor.y + 26 } : { x: 196, y: 226 };
    armed = false; lastDoor = null;
    Object.assign(P, { ...at, z: 0, vz: 0, face: 1, walk: 0, act: null, moving: false, dashCool: 0, dashes: 0, misses: 0, chain: 0, lastSwing: -9, lastDash: -9, dashed: -9, parried: -9, flash: 0 });
    held.clear(); goal = null; drill = null; floaters = []; cues = []; ghosts = []; npcEvents.queue.length = 0;
    for (const n of npcManager.npcs) { n.bubble = null; n.cool = {}; }
    root.hidden = false; document.documentElement.style.overflow = 'hidden'; close(); size(); camX = Math.max(0, Math.min(W - VW, P.x - VW / 2)); camY = aimY(); root.querySelector('.yplaces').hidden = true; size();
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
  }
  function leave() {
    close(); drill = null; root.hidden = true; held.clear(); document.documentElement.style.overflow = ''; save(); render();
  }
  const api = { open, leave, close, startDrill, talk, enter, get player() { return P; }, get people() { return people; }, get drill() { return drill; }, press };
  return api;
})();
const openYard = () => yard.open();
