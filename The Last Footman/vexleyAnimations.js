// Captain Vexley. Torn pauldron on his left shoulder, sword at his left hip, letter in his right hand.
const VEXLEY_SHEET = sheetOf(['idle_watch', 'check_letter', 'tactical_nod', 'talking'], { idle_watch: { fps: 3 }, check_letter: { fps: 5, loop: false }, tactical_nod: { fps: 10, loop: false } });
const VEXLEY_MOODS = ['guarded_calm', 'calculating', 'defensive_tense', 'soldier_respect'];
const letterItem = (g, x, y) => { shape(g, '#efe3c4', [[x - 5, y - 4], [x + 6, y - 5], [x + 7, y + 3], [x - 4, y + 4]], 1); disc(g, '#2f55b8', x + 1, y - .5, 2, 2, .6); };
// the pauldron stays on his left shoulder, so it is the near one only when he faces left
const pauldron = (g, x, y) => {
  disc(g, '#8b929c', x, y, 8, 6.5);
  g.fillStyle = '#2f55b8'; g.fillRect(x - 4, y - 2, 8, 5);
  g.strokeStyle = INK; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - 6, y - 5); g.lineTo(x - 1, y + 1); g.lineTo(x - 3, y + 5); g.moveTo(x + 5, y - 4); g.lineTo(x, y + 4); g.stroke();
};
const VEXLEY_LOOK = {
  skin: '#c99672', torso: '#4d535e', sleeve: '#3f4a6a', cloakBack: '#24386e', legs: '#33363f', legsFar: '#282a31', boots: '#1c1a1c', belt: '#2a1a10', brow: '#2a1c14',
  rItem: letterItem,
  hair: (g, x, y, d) => shape(g, '#2c2018', [[x - 10, y - 1], [x - 10, y - 10], [x + d * 3, y - 14], [x + 10, y - 9], [x + 10, y - 2], [x + d * 4, y - 8], [x - d * 6, y - 6]]),
  body: (g, { sx, shY, hipY, hx, d }) => {
    shape(g, '#8b929c', [[sx - 8, shY - 3], [sx + 8, shY - 3], [sx + 6, shY + 16], [sx - 6, shY + 16]], 1.2);
    g.fillStyle = '#d8b45a'; g.fillRect(sx + d * 2 - 1, shY + 1, 2, 11);
    // sword hilt on the left hip
    const x = hx + (d < 0 ? 8 : 10); limb(g, '#8a1f2a', [[x, hipY - 1], [x - d * 8, hipY + 24]], 3.4); limb(g, '#d8b45a', [[x + d * 4, hipY - 9], [x, hipY - 1]], 3);
  },
  front: (g, { sx, shY, d }) => pauldron(g, sx + (d < 0 ? 7 : 9), shY - 1)
};
const VEXLEY_POSES = {
  idle_watch: u => ({ bob: wave(u) * .5, nod: 0, lean: -.02, rArm: [.12, .4], lArm: [-.15, .7], squint: u > .5 }),
  check_letter: (u, f) => ({ nod: f > 1 && f < 7 ? 3 : 0, rArm: f < 2 ? [.3, 1.2] : f < 6 ? [.8, 2.35] : [.2, .6], lArm: [-.15, .7] }),
  tactical_nod: (u, f) => ({ nod: [0, 3, 5, 4, 1, 0, 0, 0][f], rArm: [.12, .4], lArm: [-.15, .7] }),
  talking: talkPose({ rArm: [.45, 1.3], lArm: [-.15, .7] })
};

class CaptainVexley extends BaseNPC {
  constructor(at) {
    super({ id: 'vexley', name: 'Captain Vexley', title: "King's Road", bio: "Brannoc's best student. Opened the north gate, and signed his letter with one letter.",
      sheet: VEXLEY_SHEET, look: VEXLEY_LOOK, poses: VEXLEY_POSES, defaultAnim: 'idle_watch', moods: VEXLEY_MOODS, portraitPose: { rArm: [.12, .4], lArm: [-.15, .7] }, ...at });
    this.heavies = []; this.letterT = 8;
  }
  // only once the story has named him
  available() { return !!S.flags.won; }
  get tacticsLearned() { return npcState().vexley.maneuverUnlocked; }
  observePlayer(player, events, dt) {
    if ((this.letterT -= dt) <= 0) { this.letterT = 14 + Math.random() * 8; if (!this.animDur && !this.inReach(player)) this.play('check_letter', 1.6); }
    if (!this.near(player)) return;
    for (const e of events) {
      if (['player:combo', 'player:parry', 'player:dash'].includes(e.type)) this.say("Tight guard. Brannoc's drills still hold up, I see.", 'tactical_nod', 'clean', 16);
      if (e.type === 'player:explosion') { this.heavies = [...this.heavies.filter(t => this.t - t < 5), this.t]; if (this.heavies.length >= 2) this.say('Never leave a gate—or your flank—unwatched.', 'idle_watch', 'flank', 14); }
    }
  }
  dialog(yard) {
    return {
      mood: this.mood || 'guarded_calm', line: this.line || 'You stand the way he taught us. Speak, recruit.',
      options: [
        { key: '1', label: 'Learn North-Gate Breach', run: () => this.teach() },
        { key: '2', label: 'The north gate and the letter', run: () => this.tell('defensive_tense', 'A gate opens two ways, recruit. Tell Brannoc one initial was all the explanation that wall deserved.') },
        { key: '3', label: 'Dismiss', run: () => { this.say('Watch your back.', 'tactical_nod', 'now'); yard.close(true); } }
      ]
    };
  }
  teach() {
    const v = npcState().vexley;
    if (v.maneuverUnlocked) return this.tell('soldier_respect', 'You already have it. Step off the line, then cut before he turns.');
    v.maneuverUnlocked = true; save();
    this.tell('soldier_respect', 'North-Gate Breach. The first blow after a dash or a parry lands 20% harder.');
    this.play('tactical_nod', 1.4);
  }
  tell(mood, line) { this.mood = mood; this.line = line; this.play('talking', 4); }
  farewell() { return 'Watch your back.'; }
}
