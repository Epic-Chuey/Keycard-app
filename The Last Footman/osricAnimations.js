// Old Osric. Blind left eye, ash cane in his right hand, never a sword.
const OSRIC_SHEET = sheetOf(['idle_relaxed', 'cane_flick', 'chuckle_nod', 'talking'], { idle_relaxed: { fps: 4 }, cane_flick: { fps: 12, loop: false }, chuckle_nod: { fps: 9 } });
const OSRIC_MOODS = ['one_eyed_grin', 'sharp_critique', 'distant_memory', 'quiet_approval'];
const caneItem = (g, x, y, a, d) => {
  const up = a > 1.4, [tx, ty] = up ? polar(x, y, a + .25, 30, d) : [x + d * 3, FEET - 1];
  limb(g, '#c9a878', [[x, y - 2], [tx, ty]], 2.6); limb(g, '#c9a878', [[x, y - 2], [x - d * 4, y - 4]], 2.6);
};
const OSRIC_LOOK = {
  blindEye: 'l', skin: '#c8926a', torso: '#8a7a5e', legs: '#5a4c3c', legsFar: '#483c30', boots: '#33251a', brow: '#d8d4ca', belt: '#5a3a20',
  rItem: caneItem,
  backHair: (g, x, y, d) => shape(g, '#cfd0d2', [[x - d * 4, y - 10], [x - d * 13, y - 2], [x - d * 12, y + 12], [x - d * 6, y + 7]], 1),
  hair: (g, x, y, d) => shape(g, '#dcdde0', [[x - 10, y - 3], [x - 8, y - 12], [x + d * 3, y - 13], [x + 10, y - 8], [x + 9, y - 4], [x + d * 4, y - 9]], 1),
  face: (g, x, y, d) => shape(g, '#d4d6da', [[x + d * 4 - 6, y + 4], [x + d * 4, y + 3], [x + d * 4 + 6, y + 4], [x + d * 5, y + 12], [x + d * 3, y + 14]], .9),
  body: (g, { hx, hipY }) => { shape(g, '#b9b2a0', [[hx - 3.5, hipY - 5], [hx + 3.5, hipY - 5], [hx + 3.5, hipY + 2], [hx - 3.5, hipY + 2]], 1); g.fillStyle = '#6a6458'; g.fillRect(hx - 1, hipY - 3, 2, 3); },
  // the stump he sits on
  behind: (g, { hx, hipY }) => { shape(g, '#6a4a2a', [[hx - 13, hipY + 5], [hx + 13, hipY + 5], [hx + 15, FEET], [hx - 15, FEET]], 1.4); disc(g, '#b08a5a', hx, hipY + 6, 13, 3.5); }
};
const OSRIC_POSES = {
  idle_relaxed: (u, f) => ({ sit: 1, lean: -.12, bob: wave(u) * .5, rArm: [.55, f === 5 ? 1.2 : 1.05], lArm: [.35, 1.25] }),
  cane_flick: (u, f) => ({ sit: 1, lean: .1, rArm: [[.55, 1.05], [.9, 1.6], [1.3, 2.3], [1.6, 2.6], [1.5, 1.75], [1.35, 1.5], [1.0, 1.55], [.55, 1.05]][f], lArm: [.35, 1.25] }),
  chuckle_nod: (u, f) => ({ sit: 1, lean: -.1, nod: f % 4 < 2 ? 3 : 0, squint: true, mouth: f % 2 ? .5 : 0, bob: f % 2, rArm: [.55, 1.05], lArm: [.35, 1.25] }),
  talking: talkPose({ sit: 1, rArm: [.55, 1.05], lArm: [.8, 1.7] })
};

class OldOsric extends BaseNPC {
  constructor(at) {
    super({ id: 'osric', name: 'Old Osric', title: 'Blademaster', bio: 'Taught blade work before Brannoc did, then walked away from it. One eye still sees enough.',
      sheet: OSRIC_SHEET, look: OSRIC_LOOK, poses: OSRIC_POSES, defaultAnim: 'idle_relaxed', moods: OSRIC_MOODS, portraitPose: { sit: 1, rArm: [.3, .7], lArm: [.1, .2] }, height: 64, ...at });
    this.dashAt = -9;
  }
  available() { return npcState().hunts11 >= 10; }
  get masteryLessonUnlocked() { return npcState().osric.lessonUnlocked; }
  observePlayer(player, events) {
    if (!this.near(player)) return;
    for (const e of events) {
      if (e.type === 'player:dash') this.dashAt = this.t;
      const dashHit = e.type === 'player:hit' && this.t - this.dashAt < .8;
      if (e.type === 'player:combo' || dashHit) this.say("Ha! One eye's plenty to see you've got natural wrist speed.", 'chuckle_nod', 'good', 12);
      else if (e.type === 'player:attack') this.say('Too much shoulder. Brannoc teaches you to hit hard; I used to teach folks not to miss.', 'cane_flick', 'swing', 16);
    }
    if (this.edgeRemark && this.inReach(player) && this.say('Mira has put an edge on that. Do not waste it on your shoulder.', 'talking', 'edge', 30)) this.edgeRemark = false;
  }
  dialog(yard) {
    if (this.page === 'super') return this.lesson(yard);
    return {
      mood: this.mood || 'one_eyed_grin', line: this.line || 'Sit, or swing. Either way I am watching your feet.',
      options: [
        { key: '1', label: 'Ask for a Walk-Away lesson', run: () => this.teach() },
        { key: '2', label: 'Why did you walk away?', run: () => this.tell('distant_memory', 'Trained fifty good boys to stand straight and die neat. Brannoc stayed to keep the line; I went fishing. My back hurts less.') },
        { key: '3', label: 'Leave him to his rest', run: () => { this.say("Don't let the sergeant catch you slouching.", 'cane_flick', 'now'); yard.close(true); } },
        ...(S.cls === 'Footman' ? [{ key: '4', label: 'Ask about the Super strokes', run: () => { this.page = 'super'; this.play('talking', 4); } }] : [])
      ]
    };
  }
  teach() {
    const o = npcState().osric;
    if (o.lessonUnlocked) return this.tell('quiet_approval', 'You have it. Less motion out, less motion back.');
    o.lessonUnlocked = true; save();
    this.play('cane_flick', 1);
    this.mood = 'quiet_approval'; this.line = "Osric's Economy of Motion: you recover from a swing 10% sooner.";
  }
  lesson() {
    const q = superQuest(), back = { key: '2', label: 'Not now', run: () => { this.page = null; } };
    if (!q) return { mood: 'quiet_approval', line: 'Ten strokes. There is nothing left in this old arm to give you. Go and use them.', options: [{ ...back, label: 'Step back' }] };
    const fee = q.fee ? `Fee: ${q.fee} gold, paid when you hand it in` : 'No fee';
    return {
      mood: q.ready ? 'quiet_approval' : 'sharp_critique', line: q.hint,
      lines: [`LESSON ${q.n}`, ...q.rows.map(r => q.accepted ? `${r.label}: ${r.have}/${r.need}` : `${r.label}: ${r.need}`), fee],
      options: [q.accepted
        ? { key: '1', label: 'Hand it in', off: !q.ready, run: () => this.hand() }
        : { key: '1', label: 'Accept', run: () => { acceptQuest(); this.play('chuckle_nod', 2); } }, back]
    };
  }
  hand() {
    const n = npcState().osric.supers + 1;
    if (!handInQuest()) return;
    this.page = null; sfx('win');
    this.tell('quiet_approval', `There. That is lesson ${n}, and your Super Bang hits the harder for it. Do not waste it on something a plain cut would finish.`);
    this.play('cane_flick', 1);
  }
  onClose() { this.page = null; }
  // a mark over his head: a lesson to offer (!) or one ready to be handed in (?)
  overlay(g) {
    if (S.cls !== 'Footman') return;
    const q = superQuest();
    if (!q || (q.accepted && !q.ready)) return;
    g.save(); g.textAlign = 'center'; g.font = '900 20px Georgia'; g.lineWidth = 4; g.strokeStyle = '#000';
    const y = this.y - 72 + Math.sin(this.t * 4) * 2, mark = q.accepted ? '?' : '!';
    g.strokeText(mark, this.x, y); g.fillStyle = '#ffd45a'; g.fillText(mark, this.x, y); g.restore();
  }
  tell(mood, line) { this.mood = mood; this.line = line; this.play('talking', 4); }
  farewell() { return "Don't let the sergeant catch you slouching."; }
}
