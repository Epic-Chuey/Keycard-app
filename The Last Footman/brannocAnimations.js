// Sergeant Brannoc, painted art (brannoc.png). His LEFT arm is gone and he is never mirrored.
// The art has one view (turned toward the viewer's left), so both facings show it until a
// right-facing painting exists. Only the poses that keep the arm missing are used.
const BRANNOC_SHEET = sheetOf(['idle_attention', 'drill_bark', 'salute', 'talking'], { salute: { loop: false } });
const BRANNOC_MOODS = ['neutral', 'stern', 'gruff_approval', 'reminiscing'];
// brannoc.png: two 240x400 bodies (standing, pointing), then four 208x208 portraits under them
const BRANNOC_ART = new Image();
BRANNOC_ART.src = 'brannoc.png';
const BRANNOC_TALL = 98, BRANNOC_WIDE = 1.28, BRANNOC_FACES = { neutral: 0, stern: 0, shout: 1, gruff_approval: 2, reminiscing: 3 };

class SergeantBrannoc extends BaseNPC {
  constructor(at) {
    super({ id: 'brannoc', name: 'Sergeant Brannoc', title: 'Drillmaster', bio: 'Forty years a drillmaster. Lost the arm at the last Ash Moon and still stands to attention.',
      sheet: BRANNOC_SHEET, defaultAnim: 'idle_attention', moods: BRANNOC_MOODS,
      height: BRANNOC_TALL, zoom: 1.2, observationRadius: 190, ...at });
    this.idle = 0;
  }
  // which painting, and how it is moving, at this instant
  motion() {
    const t = this.animT;
    if (this.anim === 'drill_bark') { const jab = Math.max(0, Math.sin(t * 9)); return { f: 1, lean: -.045 * jab, lift: jab * .8, tall: 1 }; }
    if (this.anim === 'salute') { const u = Math.min(1, t / .22); return { f: u < .4 ? 0 : 1, lean: .03 * u, lift: 0, tall: 1 + .025 * u }; }
    if (this.anim === 'talking') return { f: t % 2.2 < 1.2 ? 1 : 0, lean: .012 * Math.sin(t * 3), lift: 0, tall: 1 + .008 * Math.sin(t * 7) };
    return { f: 0, lean: 0, lift: 0, tall: 1 + .012 * Math.sin(this.t * 2.2) };
  }
  render(g) {
    if (!BRANNOC_ART.complete || !BRANNOC_ART.naturalWidth) return;
    const m = this.motion(), k = BRANNOC_TALL / 396;
    g.save(); g.fillStyle = '#0007'; g.beginPath(); g.ellipse(this.x, this.y, 17, 4.5, 0, 0, 7); g.fill();
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    // breathing and leaning pivot on his boots, so the feet never slide
    g.translate(this.x, this.y + 1); g.rotate(m.lean); g.scale(BRANNOC_WIDE, m.tall);
    g.drawImage(BRANNOC_ART, m.f * 240, 0, 240, 400, -120 * k, -400 * k - m.lift, 240 * k, 400 * k);
    g.restore();
  }
  portrait(cv, mood) {
    const g = cv.getContext('2d'), paint = () => {
      g.clearRect(0, 0, cv.width, cv.height); g.imageSmoothingQuality = 'high';
      g.drawImage(BRANNOC_ART, (BRANNOC_FACES[this.anim === 'drill_bark' ? 'shout' : mood] || 0) * 208, 400, 208, 208, 0, 0, cv.width, cv.height);
    };
    if (BRANNOC_ART.complete) paint(); else BRANNOC_ART.addEventListener('load', paint, { once: true });
  }
  get trainingCompleted() { return npcState().brannoc.trainingCompleted; }
  observePlayer(player, events, dt) {
    if (!this.near(player)) { this.idle = 0; return; }
    this.idle = player.moving || player.busy ? 0 : this.idle + dt;
    if (this.idle > 7 && this.say("Don't root yourself to the dirt, recruit! Move!", 'drill_bark', 'idle', 14)) this.idle = 0;
    for (const e of events) {
      if (e.type === 'player:combo' || (e.type === 'player:dash' && player.dashes >= 2)) this.say('Clean footwork! Keep that momentum!', 'salute', 'clean', 11);
      if (e.type === 'player:explosion') this.say('Save the thunder for the enemy, recruit.', 'drill_bark', 'boom', 16);
    }
    if (player.misses >= 3 && this.say('Stop flailing! Control your steel!', 'drill_bark', 'miss', 9)) player.misses = 0;
    if (this.edgeRemark && this.inReach(player) && this.say('New edge on that blade? Then earn it.', 'talking', 'edge', 30)) this.edgeRemark = false;
  }
  dialog(yard) {
    return {
      mood: this.mood || 'stern', line: this.line || (!npcState().osric.lessonUnlocked && this.referral()) || (this.trainingCompleted ? 'Back for another round? Good.' : 'You move like you have something to prove. Prove it here.'),
      options: [
        { key: '1', label: 'Start sparring drill', run: () => yard.startDrill(this) },
        { key: '2', label: 'The Ash Moon and your arm', run: () => this.tell('reminiscing', "Took my left arm at the last Ash Moon. Didn't take my voice, and it didn't take my post. Now keep moving!") },
        { key: '3', label: 'Salute and dismiss', run: () => { this.say('Dismissed. Stay sharp.', 'salute', 'now'); yard.close(true); } }
      ]
    };
  }
  drillDone(passed) {
    if (!passed) return this.say('Not yet. Eight clean hits and two dodges. Again!', 'drill_bark', 'now');
    const n = npcState(), first = !n.brannoc.trainingCompleted;
    n.brannoc.trainingCompleted = true; n.quill.ledgerStats.drills++; save();
    this.say(first ? "That's a soldier. Drillmaster's Discipline is yours: +2 speed." : 'Still sharp. Good.', 'salute', 'now');
  }
  referral() { return npcState().hunts11 >= 10 ? 'Osric is at the far post. If he will look at you, listen.' : ''; }
  tell(mood, line) { this.mood = mood; this.line = line; this.play('talking', 4); }
  farewell() { return 'Walking off? See you on the yard.'; }
}
