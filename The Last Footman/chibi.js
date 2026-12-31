// Chibi monsters that live in the stage picture on the Stage Select screen (the Map tab).
// Decoration only: it reads the monster pictures and scenery, and never touches the game's state.
// Nothing runs unless canvas.pen is on screen.
(() => {
  const view = document.getElementById('view');
  if (!view) return;
  const R = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.random() * a.length | 0];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let cv = null, g, W = 0, H = 0, S0 = 44, pals = [], fx = [], ball = null, fly = null,
    raf = 0, last = 0, seen = true, frames = 0, party = 0;

  // one picture per kind: a big top half on stubby legs, with a dark outline like a sticker
  const made = {};
  function chibi(k) {
    if (made[k]) return made[k];
    const src = monster(k);
    if (src.width < 2) return null;
    const w = src.width, h = src.height, cut = Math.round(h * .62);
    const c = document.createElement('canvas');
    // long beasts are drawn in short and round
    const body = Math.round(w * clamp(h / w * 1.2, .7, 1));
    const o = Math.max(1, Math.round(h * .03));
    c.width = Math.ceil(body * 1.14) + o * 2;
    const top = Math.round(cut * 1.12);
    c.height = top + Math.round((h - cut) * .68) + o * 2;
    const q = c.getContext('2d');
    q.imageSmoothingEnabled = HD;
    const shape = (dx, dy) => {
      q.drawImage(src, 0, cut, w, h - cut, (c.width - body) / 2 + dx, o + top + dy, body, c.height - top - o * 2);
      q.drawImage(src, 0, 0, w, cut, o + dx, o + dy, c.width - o * 2, top);
    };
    for (let i = 0; i < 8; i++) shape(Math.round(Math.cos(i * Math.PI / 4) * o), Math.round(Math.sin(i * Math.PI / 4) * o));
    q.globalCompositeOperation = 'source-in';
    q.fillStyle = '#1b0e14';
    q.fillRect(0, 0, c.width, c.height);
    q.globalCompositeOperation = 'source-over';
    shape(0, 0);
    return made[k] = c;
  }

  const floor = () => Math.max(S0 * 1.15, H * .5);
  const spotY = () => R(floor(), H - 6);
  const spotX = () => R(18, W - 18);

  function cast(kinds) {
    const n = clamp(Math.round(W / 75), 4, 8);
    const small = kinds.filter(x => !MON[x].boss);
    ball = { x: W * R(.3, .7), y: H * .8, z: STILL ? 0 : H * .7, vx: R(-30, 30), vz: 0, turn: 0 };
    fly = { x: W * .2, y: H * .3, vx: 22, t: R(0, 9), scare: 0 };
    party = R(14, 24);
    return Array.from({ length: n }, (_, i) => {
      const k = i < kinds.length ? kinds[i] : pick(small.length ? small : kinds);
      return { k, big: !!MON[k].boss && i < kinds.length, x: (i + .5) / n * W, y: spotY(),
        // they drop in one after another
        z: STILL ? 0 : H + i * H * .22, vz: 0, land: 0, face: pick([-1, 1]), vx: 0, vy: 0,
        act: 'idle', t: R(.8, 2), mate: null, step: R(0, 9), rest: 0, roll: 0, top: 0, tall: S0 };
    });
  }

  function say(p, mark, col) {
    fx = fx.filter(f => f.p !== p);
    fx.push({ kind: 'say', p, mark, col, t: 1.1, life: 1.1 });
  }
  function puff(x, y, n) { for (let i = 0; i < n; i++) fx.push({ kind: 'dust', x, y, vx: R(-34, 34), vy: R(-26, -4), t: R(.3, .6), life: .6 }); }
  function sparkle(x, y, n) {
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.283 + R(-.2, .2), v = R(45, 90);
      fx.push({ kind: 'star', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, col: pick(['#ffe27a', '#ff9ac0', '#9fe8ff', '#c8ff9a']), t: R(.45, .75), life: .75 });
    }
  }
  const hop = (p, v) => { if (!p.z) p.vz = v * Math.sqrt(S0 / 46); };

  function set(p, act, t) { p.act = act; p.t = t; p.vx = p.vy = 0; p.mate = null; p.tx = null; p.roll = 0; }
  function goTo(p, x, y, speed) {
    const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy) || 1;
    const v = speed * clamp(S0 / 46, .8, 1.4);
    p.vx = dx / d * v; p.vy = dy / d * v;
    if (Math.abs(p.vx) > 2) p.face = Math.sign(p.vx);
    return d;
  }
  const calm = p => (p.act === 'idle' || p.act === 'walk') && !p.rest && !p.z;

  // what to do next, once the last thing is finished
  function choose(p) {
    const free = pals.filter(o => o !== p && calm(o));
    const r = Math.random();
    if (r < .18 && free.length) {
      const o = pick(free);
      set(p, 'chase', R(2.4, 3.6)); p.mate = o;
      set(o, 'flee', p.t); o.mate = p; say(o, '!', '#e0941a'); hop(o, 90);
      return;
    }
    if (r < .38) { set(p, 'play', R(2.5, 4)); return; }
    if (r < .47 && free.length && !p.big) {
      const o = pick(free);
      set(p, 'mount', 3); p.mate = o;
      set(o, 'idle', 3); o.rest = 3;
      return;
    }
    if (r < .55) { set(p, 'catch', R(2, 3)); return; }
    if (r < .73) { set(p, 'walk', R(1.2, 3)); p.tx = spotX(); p.ty = spotY(); return; }
    if (r < .80) { set(p, 'jump', .7); hop(p, R(120, 165)); return; }
    if (r < .86) { set(p, 'nap', R(2.5, 4)); return; }
    if (r < .92) { set(p, 'flip', .8); hop(p, 150); return; }
    set(p, 'idle', R(.6, 1.8));
    if (Math.random() < .35) say(p, pick(['♥', '♪', '?']), '#d8457a');
  }

  function wrestle(a, b) {
    const t = R(1.3, 2);
    set(a, 'wrestle', t); set(b, 'wrestle', t);
    a.mate = b; b.mate = a; a.lead = true; b.lead = false;
    a.cx = b.cx = (a.x + b.x) / 2; a.cy = b.cy = (a.y + b.y) / 2;
  }
  function split(a, b) {
    for (const [p, s] of [[a, -1], [b, 1]]) {
      set(p, 'tumble', .6); p.vx = s * R(46, 70); p.face = -s; p.rest = 2.5; hop(p, R(100, 140));
    }
    sparkle((a.x + b.x) / 2, a.y - S0 * .6, 6);
    say(pick([a, b]), pick(['★', '♥']), '#d8457a');
  }
  function kick(p) {
    const dir = ball.x >= p.x ? 1 : -1;
    ball.vx = dir * R(60, 130); ball.vz = R(120, 210);
    puff(ball.x, ball.y, 3);
    set(p, 'jump', .5); p.face = dir; p.rest = 1.2; hop(p, 80);
    if (Math.random() < .4) say(p, '♪', '#3a7bd5');
  }
  function dance() {
    for (const p of pals) if (calm(p) || p.act === 'nap' || p.act === 'play' || p.act === 'catch') { set(p, 'dance', 3.2); p.beat = 0; }
  }

  function step(dt) {
    if ((party -= dt) <= 0) { party = R(26, 40); dance(); }
    for (const p of pals) {
      p.t -= dt; p.rest = Math.max(0, p.rest - dt); p.land = Math.max(0, p.land - dt * 3);
      if (p.act === 'walk') {
        if (p.tx == null || goTo(p, p.tx, p.ty, 28) < 3 || p.t <= 0) choose(p);
      } else if (p.act === 'chase') {
        const o = p.mate;
        if (!o || o.mate !== p) set(p, 'idle', .3);
        else if (goTo(p, o.x, o.y, 70) < S0 * .5) wrestle(p, o);
        else if (p.t <= 0) { set(o, 'idle', .8); set(p, 'idle', .8); say(p, '…', '#555a7a'); }
      } else if (p.act === 'flee') {
        const o = p.mate;
        if (!o || o.mate !== p) set(p, 'idle', .3);
        else {
          if (p.tx == null || Math.abs(p.tx - p.x) < 8 || Math.abs(o.x - p.tx) < 30) p.tx = o.x > W / 2 ? R(16, W * .35) : R(W * .65, W - 16);
          goTo(p, p.tx, p.y + Math.sin(p.step) * 20, 56);
        }
      } else if (p.act === 'wrestle') {
        const o = p.mate;
        if (!o || o.mate !== p) { set(p, 'idle', .3); continue; }
        // the two roll round each other inside the dust
        const a = p.t * 11 + (p.lead ? 0 : Math.PI);
        p.x = p.cx + Math.cos(a) * S0 * .2; p.y = p.cy + Math.sin(a) * 3; p.face = -Math.sign(Math.cos(a)) || 1;
        if (p.lead && Math.random() < dt * 16) puff(p.cx, p.cy, 1);
        if (p.lead && p.t <= 0) split(p, o);
      } else if (p.act === 'play') {
        // after the ball
        if (goTo(p, ball.x, ball.y, 60) < S0 * .4 && ball.z < S0) kick(p);
        else if (p.t <= 0) set(p, 'idle', .5);
      } else if (p.act === 'catch') {
        // after the butterfly
        if (Math.abs(fly.x - p.x) < S0 * .5 && !p.z) { hop(p, 170); fly.scare = .9; }
        else goTo(p, fly.x, p.y, 44);
        if (p.t <= 0) set(p, 'idle', .5);
      } else if (p.act === 'mount') {
        const o = p.mate;
        if (!o || p.t <= 0 || o.act === 'ride') set(p, 'idle', .5);
        else if (goTo(p, o.x, o.y, 60) < S0 * .7) {
          set(p, 'ride', R(3, 4.5)); p.mate = o; p.vz = 0;
          set(o, 'walk', p.t); o.tx = spotX(); o.ty = spotY(); o.rider = p;
          say(p, '♪', '#3a7bd5');
        }
      } else if (p.act === 'ride') {
        const o = p.mate;
        if (p.t <= 0 || !o || o.rider !== p || o.act === 'wrestle' || o.act === 'tumble') {
          if (o) o.rider = null;
          set(p, 'tumble', .6); p.vx = -p.face * 50; p.vz = 120; p.rest = 2;
        } else {
          p.x = o.x; p.y = o.y + .1; p.face = o.face; p.z = o.z + o.tall * .72; p.vz = 0;
          if (o.act === 'idle') { o.act = 'walk'; o.t = p.t; o.tx = spotX(); o.ty = spotY(); }
        }
        continue;
      } else if (p.act === 'dance') {
        const beat = Math.floor(p.t * 2.6);
        if (beat !== p.beat) { p.beat = beat; p.face = -p.face; hop(p, 95); if (Math.random() < .2) say(p, pick(['♪', '♫']), '#3a7bd5'); }
        if (p.t <= 0) set(p, 'idle', R(.3, 1));
      } else if (p.t <= 0) {
        choose(p);
      } else if (p.act === 'nap' && Math.random() < dt * 1.1) say(p, 'z', '#4a5fa8');

      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.act === 'tumble') p.vx *= 1 - dt * 3;
      if (p.vx || p.vy) p.step += dt * (p.act === 'walk' ? 9 : 15);
      p.x = clamp(p.x, 16, W - 16);
      p.y = clamp(p.y, floor(), H - 5);
      if (p.z || p.vz) {
        p.vz -= 460 * dt; p.z += p.vz * dt;
        if (p.z <= 0) {
          p.z = 0; p.vz = 0; p.land = 1; puff(p.x, p.y, 3);
          // a big one landing shakes its neighbours into the air
          if (p.big) for (const o of pals) if (o !== p && Math.abs(o.x - p.x) < S0 * 1.6) hop(o, 110);
        }
      }
    }
    // two who run into each other bounce off
    for (let i = 0; i < pals.length; i++) for (let j = i + 1; j < pals.length; j++) {
      const a = pals[i], b = pals[j];
      if (a.act === 'wrestle' || b.act === 'wrestle' || a.act === 'ride' || b.act === 'ride' || a.act === 'mount' || b.act === 'mount' || a.mate === b || b.mate === a || a.z || b.z) continue;
      const near = Math.abs(a.x - b.x);
      // standing about, they shuffle apart so they never heap up
      if (calm(a) && calm(b) && near < S0 * .8 && Math.abs(a.y - b.y) < 14) {
        const s = Math.sign(b.x - a.x) || 1;
        a.x = clamp(a.x - s * 20 * dt, 16, W - 16); b.x = clamp(b.x + s * 20 * dt, 16, W - 16);
      }
      if (near > S0 * .45 || Math.abs(a.y - b.y) > 9) continue;
      const s = Math.sign(b.x - a.x) || 1, hard = Math.hypot(a.vx - b.vx, a.vy - b.vy) > 30;
      if (hard && !a.rest && !b.rest) {
        for (const [p, d] of [[a, -s], [b, s]]) { set(p, 'tumble', .55); p.vx = d * 48; p.rest = 1.5; hop(p, 85); }
        sparkle((a.x + b.x) / 2, a.y - S0 * .5, 5);
      } else { a.x -= s * 16 * dt; b.x += s * 16 * dt; }
    }
    // the ball bounces and rolls
    ball.x += ball.vx * dt; ball.turn += ball.vx * dt / (S0 * .16);
    ball.vz -= 420 * dt; ball.z += ball.vz * dt;
    if (ball.z <= 0) { ball.z = 0; ball.vz = ball.vz < -60 ? -ball.vz * .62 : 0; ball.vx *= 1 - dt * 1.2; }
    if (ball.x < 10 || ball.x > W - 10) { ball.x = clamp(ball.x, 10, W - 10); ball.vx = -ball.vx * .8; }
    ball.y = clamp(ball.y, floor() + 4, H - 6);
    // the butterfly drifts about and darts up when jumped at
    fly.t += dt; fly.scare = Math.max(0, fly.scare - dt);
    fly.x += fly.vx * dt * (fly.scare ? 3 : 1);
    if (fly.x < 14 || fly.x > W - 14) { fly.x = clamp(fly.x, 14, W - 14); fly.vx = -fly.vx; }
    fly.y = H * .36 + Math.sin(fly.t * 2.1) * H * .09 - fly.scare * H * .16;

    fx = fx.filter(f => (f.t -= dt) > 0);
    for (const f of fx) if (f.kind !== 'say') { f.x += f.vx * dt; f.y += f.vy * dt; if (f.kind === 'star') f.vy += 120 * dt; }
  }

  function star(x, y, r, col) {
    g.fillStyle = col;
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, d = i % 2 ? r * .35 : r;
      g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    g.fill();
  }

  function drawBall() {
    const r = S0 * .16;
    g.fillStyle = '#0006';
    g.beginPath(); g.ellipse(ball.x, ball.y, r * Math.max(.5, 1 - ball.z / 90), r * .3, 0, 0, 7); g.fill();
    g.save();
    g.translate(ball.x, ball.y - r - ball.z); g.rotate(ball.turn);
    for (let i = 0; i < 6; i++) {
      g.fillStyle = ['#e8483f', '#fff4dc', '#3a8fe0', '#fff4dc', '#f2b824', '#fff4dc'][i];
      g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, i * Math.PI / 3, (i + 1) * Math.PI / 3); g.fill();
    }
    g.lineWidth = 1.5; g.strokeStyle = '#1b0e14'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke();
    g.restore();
  }

  function drawFly() {
    const r = S0 * .11, flap = .25 + Math.abs(Math.sin(fly.t * 14)) * .75;
    g.save();
    g.translate(fly.x, fly.y);
    for (const s of [-1, 1]) {
      g.fillStyle = '#ffb347'; g.beginPath(); g.ellipse(s * r * flap, -r * .35, r * flap, r * .75, s * .5, 0, 7); g.fill();
      g.fillStyle = '#ff7aa8'; g.beginPath(); g.ellipse(s * r * .7 * flap, r * .45, r * .65 * flap, r * .5, -s * .4, 0, 7); g.fill();
    }
    g.fillStyle = '#2a1620'; g.fillRect(-1, -r * .8, 2, r * 1.6);
    g.restore();
  }

  function crown(x, y) {
    const w = S0 * .34, h = w * .6;
    g.fillStyle = '#ffd24a'; g.strokeStyle = '#3a2208'; g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(x - w / 2, y); g.lineTo(x - w / 2, y - h); g.lineTo(x - w / 4, y - h / 2); g.lineTo(x, y - h * 1.15);
    g.lineTo(x + w / 4, y - h / 2); g.lineTo(x + w / 2, y - h); g.lineTo(x + w / 2, y);
    g.closePath(); g.fill(); g.stroke();
  }

  function drawPal(p, t) {
    const c = chibi(p.k);
    if (!c) return;
    const depth = .84 + .26 * (p.y - floor()) / (H - floor());
    const s = S0 * depth * (p.big ? 1.35 : 1) / Math.max(c.height, c.width * .85);
    const w = c.width * s, h = c.height * s;
    const moving = p.vx || p.vy;
    let sx = 1, sy = 1, lift = p.z, turn = 0;
    if (moving && !p.z && p.act !== 'tumble') { const b = Math.abs(Math.sin(p.step)); lift = b * S0 * .1; sx = 1.08 - b * .12; sy = .92 + b * .14; }
    else if (p.act === 'nap') { const b = Math.sin(t * 2.2 + p.step) * .03; sx = 1.14 - b; sy = .76 + b; }
    else if (!p.z) { const b = Math.sin(t * 3.4 + p.step) * .035; sx = 1 - b; sy = 1 + b; }
    else if (p.act !== 'ride') { sx = .93; sy = 1.08; }
    // jelly squash on landing
    if (p.land) { const q = p.land * p.land * .28; sx *= 1 + q; sy *= 1 - q; }
    if (p.act === 'tumble') turn = p.face * p.z * .02;
    if (p.act === 'wrestle') turn = Math.sin(t * 17 + p.step) * .45;
    if (p.act === 'flip') turn = p.face * clamp(1 - p.t / .8, 0, 1) * 6.283;
    if (p.act === 'spin') sx *= Math.cos(p.t * 14);
    if (p.act === 'dance') turn = Math.sin(t * 8 + p.step) * .2;
    if (p.act !== 'ride' && p.y - p.z > -h) {
      g.fillStyle = '#0006';
      g.beginPath(); g.ellipse(p.x, p.y, w * .34 * Math.max(.4, 1 - p.z / 120), Math.max(2, h * .07), 0, 0, 7); g.fill();
    }
    g.save();
    g.translate(p.x, p.y - lift - h * sy / 2);
    g.rotate(turn);
    // the pictures look left
    g.scale(p.face > 0 ? -sx : sx, sy);
    g.drawImage(c, -w / 2, -h / 2, w, h);
    g.restore();
    p.tall = h;
    p.top = p.y - lift - h * sy;
    if (p.big) crown(p.x + p.face * w * .12, p.top + h * .08);
  }

  function draw(t) {
    const d = cv.width / W;
    g.setTransform(d, 0, 0, d, 0, 0);
    const spot = SPOT[cv.dataset.bg] || SPOT.fields;
    // fill the picture from the scenery without stretching it
    const sh = Math.min(108, 526 * H / W), sw = sh * W / H;
    g.imageSmoothingEnabled = HD;
    g.drawImage(grove(t), Math.min(526 - sw, spot[0]) * SB, (144 - sh) * SB, sw * SB, sh * SB, 0, 0, W, H);
    g.globalAlpha = spot[2]; g.fillStyle = spot[1]; g.fillRect(0, 0, W, H); g.globalAlpha = 1;

    drawFly();
    const line = pals.slice().sort((a, b) => a.y - b.y);
    let thrown = false;
    for (const p of line) {
      if (!thrown && ball.y < p.y) { drawBall(); thrown = true; }
      drawPal(p, t);
    }
    if (!thrown) drawBall();

    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const f of fx) {
      if (f.kind === 'say') {
        const age = f.life - f.t, r = S0 * .2 * Math.min(1, age * 9);
        const x = clamp(f.p.x + S0 * .3, r + 2, W - r - 2), y = Math.max(r + 2, (f.p.top || f.p.y) - r - age * 6);
        g.globalAlpha = Math.min(1, f.t * 4);
        g.fillStyle = '#fffaf0'; g.strokeStyle = '#1b0e14'; g.lineWidth = 1.5;
        g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
        g.fillStyle = f.col; g.font = '900 ' + Math.round(r * 1.35) + 'px system-ui';
        g.fillText(f.mark, x, y + 1);
      } else if (f.kind === 'star') {
        g.globalAlpha = Math.min(1, f.t * 3);
        star(f.x, f.y, S0 * .1, f.col);
      } else {
        g.globalAlpha = f.t / f.life * .65;
        g.fillStyle = '#d9c9a4';
        g.beginPath(); g.arc(f.x, f.y - 3, 2 + (f.life - f.t) * 8, 0, 7); g.fill();
      }
    }
    g.globalAlpha = 1; g.textBaseline = 'alphabetic';
  }

  // the game's own windows can cover the map; the chibis hold still behind them
  const covered = () => ['scene', 'guide', 'maker', 'win', 'camp'].some(i => { const e = document.getElementById(i); return e && !e.hidden; });

  // the picture takes whatever height is left above the bottom bar, so it grows on tall screens
  function roomy() {
    const go = view.querySelector('.sgo'), nav = document.querySelector('nav');
    if (!go) return;
    const short = innerHeight <= 500;
    const now = cv.getBoundingClientRect().height;
    const navTop = nav ? nav.getBoundingClientRect().top : 0;
    const floorLine = navTop > innerHeight * .6 ? navTop : innerHeight;
    const spare = floorLine - 8 - (view.getBoundingClientRect().bottom + (window.scrollY || 0));
    const min = short ? 92 : Math.round(clamp(innerHeight * .11, 72, 90)), max = Math.max(min, Math.min(120, Math.round(innerHeight * .15)));
    cv.style.height = Math.round(clamp(now + spare, min, max)) + 'px';
  }

  function fit() {
    const r = cv.getBoundingClientRect();
    if (!r.width) return false;
    const d = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(r.width), h = Math.round(r.height);
    if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) {
      cv.width = Math.round(w * d); cv.height = Math.round(h * d);
      if (W) {
        for (const p of pals) { p.x *= w / W; p.y *= h / H; }
        ball.x *= w / W; ball.y *= h / H; fly.x *= w / W;
      }
    }
    W = w; H = h;
    // monsters grow with the picture
    S0 = clamp(Math.min(H * .38, W * .165), 32, 74);
    return true;
  }

  function tick(ms) {
    raf = 0;
    if (!cv || !cv.isConnected) return stop();
    raf = requestAnimationFrame(tick);
    const dt = (ms - last) / 1000;
    if (dt < 1 / 64) return;
    last = ms;
    if (covered() || !fit()) return;
    if (!pals.length) pals = cast(cv.dataset.k.split(','));
    step(Math.min(.05, dt));
    draw(ms / 1000);
    frames++;
  }

  const run = () => { if (cv && seen && !raf && !document.hidden && !STILL) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const halt = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
  const once = () => requestAnimationFrame(() => { if (cv && fit()) { if (!pals.length) pals = cast(cv.dataset.k.split(',')); draw(0); } });

  const io = window.IntersectionObserver && new IntersectionObserver(es => {
    const e = es[es.length - 1];
    if (e.target !== cv) return;
    seen = e.isIntersecting;
    seen ? run() : halt();
  });

  function stop() {
    halt();
    if (io) io.disconnect();
    cv = g = null; pals = []; fx = []; W = H = 0;
  }

  // tap a monster for a trick; tap anywhere else to throw them the ball
  function tap(e) {
    if (STILL || !pals.length) return;
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let best = null, d = S0 * .75;
    for (const p of pals) { const n = Math.hypot(p.x - x, (p.y + (p.top || p.y)) / 2 - y); if (n < d) { d = n; best = p; } }
    if (best) {
      if (best.act === 'ride' && best.mate) best.mate.rider = null;
      const trick = pick(['flip', 'spin', 'jump']);
      set(best, trick, .8); hop(best, 175); say(best, '♥', '#d8457a');
      sparkle(best.x, (best.y + best.top) / 2, 9);
      return;
    }
    ball.x = clamp(x, 10, W - 10); ball.y = clamp(y, floor() + 4, H - 6);
    ball.z = Math.max(0, ball.y - y) + S0 * .5; ball.vx = R(-40, 40); ball.vz = 90;
    sparkle(x, y, 6);
    pals.filter(calm).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x)).slice(0, 3)
      .forEach(p => { set(p, 'play', 3.5); say(p, '!', '#e0941a'); });
  }

  // start when the Stage Select picture appears, stop when it goes
  function sync() {
    const next = !view.hidden && document.body.dataset.v === 'map' ? view.querySelector('canvas.pen') : null;
    if (next === cv) return;
    stop();
    if (!next) return;
    cv = next; g = cv.getContext('2d'); seen = true;
    roomy();
    cv.addEventListener('pointerdown', tap);
    if (io) io.observe(cv);
    if (STILL) once();
    else run();
  }

  new MutationObserver(sync).observe(view, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  document.addEventListener('visibilitychange', () => document.hidden ? halt() : run());
  if (window.addEventListener) window.addEventListener('resize', () => { if (cv) { roomy(); if (STILL) once(); } });
  sync();

  window.CHIBI = { state: () => ({ on: !!cv, running: !!raf, frames, n: pals.length, acts: pals.map(p => p.act), size: Math.round(S0), W, H }) };
})();
