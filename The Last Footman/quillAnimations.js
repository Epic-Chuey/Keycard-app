// Quill. Quill pen always in his right hand, the bound ledger under his left arm.
const QUILL_SHEET = sheetOf(['idle_write', 'squint_listen', 'flip_ledger', 'talking'], { idle_write: { fps: 10 }, squint_listen: { fps: 5 }, flip_ledger: { fps: 7 } });
const QUILL_MOODS = ['squinting', 'matter_of_fact', 'ledger_frown', 'sharp_recall'];
const penItem = (g, x, y, a, d) => {
  limb(g, '#e8e2d0', [[x, y + 2], [x - d * 7, y - 12]], 1.8);
  shape(g, '#f4f0e2', [[x - d * 4, y - 7], [x - d * 12, y - 17], [x - d * 9, y - 6]], .8); disc(g, '#1b1b3a', x + d, y + 3, 1.2, 1.2, 0);
};
const ledgerItem = (g, x, y, a, d) => {
  shape(g, '#7a3b2a', [[x - 9, y - 9], [x + 9, y - 9], [x + 9, y + 5], [x - 9, y + 5]], 1.4);
  g.fillStyle = '#efe3c4'; g.fillRect(x - 7, y - 7, 14, 10); g.fillStyle = '#5a4a3a'; for (let i = 0; i < 3; i++) g.fillRect(x - 5, y - 5 + i * 3, 10, .9);
};
const QUILL_LOOK = {
  skin: '#d6a780', torso: '#4a4a7a', robe: true, hem: '#35355a', belt: '#2a2030', brow: '#777064',
  rItem: penItem, lItem: ledgerItem,
  hair: (g, x, y, d) => { shape(g, '#8a847a', [[x - 11, y + 2], [x - 9, y - 9], [x - 3, y - 7], [x - 8, y]]); shape(g, '#8a847a', [[x + 11, y + 2], [x + 9, y - 9], [x + 3, y - 7], [x + 8, y]]); },
  face: (g, x, y, d) => {
    g.strokeStyle = '#d8b45a'; g.lineWidth = 1.2; for (const ex of [x + d, x + d * 7.5]) { g.beginPath(); g.arc(ex, y + 1.5, 3.3, 0, 7); g.stroke(); }
    disc(g, '#23234a', x - d * 3, y + 5, 1.8, 1.4, 0);
  }
};
const QUILL_POSES = {
  idle_write: (u, f) => ({ lean: .4, nod: 3, squint: true, rArm: f === 7 ? [.4, .9] : [.75 + .06 * wave(u * 3), 1.7 + .14 * (f % 2)], lArm: [.35, 1.55] }),
  squint_listen: u => ({ lean: .5, nod: -1, squint: true, rArm: [1.0, 2.9], lArm: [.35, 1.55] }),
  flip_ledger: (u, f) => ({ lean: .35, nod: 3, rArm: [.6 + [0, .2, .5, .7, .6, .3, .1, 0][f], 1.6 + [0, .2, .5, .5, .2, 0, 0, 0][f]], lArm: [.55, 1.65] }),
  talking: talkPose({ lean: .25, rArm: [.7, 1.75], lArm: [.35, 1.55] })
};
const QUILL_MILESTONES = [
  ['kill10', 'Ten beasts on record', s => s.kills >= 10, 25], ['kill50', 'Fifty beasts on record', s => s.kills >= 50, 75],
  ['kill200', 'Two hundred on record', s => s.kills >= 200, 200], ['kill1000', 'A thousand on record', s => s.kills >= 1000, 600],
  ['pell200', '200 gold spent with Pell', s => s.pell >= 200, 40], ['pell1000', '1,000 gold spent with Pell', s => s.pell >= 1000, 150],
  ['drill1', 'A drill passed', s => s.drills >= 1, 50]
];
const QUILL_RUMOURS = [
  "Pell claims his sunken cart was insured. It was insured by Pell.",
  "Mira owes the town four years of soot tax. I have not found the nerve to collect.",
  "A letter came through the gate signed with one letter. A tidy V. I remember the hand.",
  "Count your coins twice at the hooded cart. He never counts them at all."
];

class QuillScribe extends BaseNPC {
  constructor(at) {
    super({ id: 'quill', name: 'Quill', title: 'Town scribe', bio: 'The town scribe. Weak eyes, sharp memory: writes what he hears and counts what is owed.',
      sheet: QUILL_SHEET, look: QUILL_LOOK, poses: QUILL_POSES, defaultAnim: 'idle_write', moods: QUILL_MOODS,
      portraitPose: { rArm: [.3, .6], lArm: [.1, .3] }, observationRadius: 150, ...at });
    this.hearingRadius = 220; this.rumour = 0;
    npcEvents.on('shop:purchase', e => this.log(`${e.what} from ${e.from}, ${e.gold} gold`, 'I heard coin hit ' + (e.from === 'Pell' ? "Pell's pouch" : 'a gloved palm') + '. Recording the transaction...'));
    npcEvents.on('forge:tempered', () => this.log("A blade tempered at Mira's anvil", 'Hammer, then water. One blade tempered. Noted.'));
  }
  get ledgerEntries() { return npcState().quill.entries; }
  log(entry, mutter) {
    const q = npcState().quill;
    q.ledgerStats.transactions++; q.entries = [entry, ...q.entries].slice(0, 12); save();
    this.say(mutter, 'idle_write', 'log', 8);
  }
  stats() { return { kills: Object.values(S.kills).reduce((a, b) => a + b, 0), pell: npcState().pell.goldSpent, drills: npcState().quill.ledgerStats.drills }; }
  due() { const s = this.stats(), paid = npcState().quill.ledgerStats.paid; return QUILL_MILESTONES.filter(([id, , met]) => met(s) && !paid.includes(id)); }
  observePlayer(player, events) {
    if (Math.hypot(player.x - this.x, player.y - this.y) > this.hearingRadius) return;
    for (const e of events) {
      if (e.type === 'player:dash') this.say('Heavy boots, light purse—or vice versa? Slow down so I can log your name properly.', 'squint_listen', 'boots', 22);
      if (e.type === 'player:attack') this.say('Steel singing near the archives? Mind the parchment, friend.', 'squint_listen', 'steel', 22);
    }
    if (npcState().hunts11 >= 5 && npcState().hunts11 < 10 && this.inReach(player)) this.say('An old roll lists a blademaster struck off, never recorded dead. Curious.', 'flip_ledger', 'osric', 60);
  }
  dialog(yard) {
    const s = this.stats(), due = this.due();
    let lines = null;
    if (this.view === 'ledger') lines = [`Beasts slain: ${s.kills}`, `Gold spent with Pell: ${s.pell}`, `Drills passed with Brannoc: ${s.drills}`, `Transactions heard: ${npcState().quill.ledgerStats.transactions}`, ...this.ledgerEntries.slice(0, 3)];
    return {
      mood: this.mood || 'matter_of_fact', line: this.line || 'State your business. I will write it down either way.', lines,
      options: [
        { key: '1', label: due.length ? `Ledger: claim ${due.reduce((a, m) => a + m[3], 0)} gold` : 'Inspect the ledger', run: () => this.ledger() },
        { key: '2', label: 'Rumours and debts', run: () => { this.view = null; this.tell('sharp_recall', QUILL_RUMOURS[this.rumour++ % QUILL_RUMOURS.length]); } },
        { key: '3', label: 'Step away', run: () => { this.say('Every step is accounted for.', 'idle_write', 'now'); yard.close(true); } }
      ]
    };
  }
  ledger() {
    const due = this.due();
    this.view = 'ledger'; this.play('flip_ledger', 2);
    if (due.length) {
      const pay = due.reduce((a, m) => a + m[3], 0);
      npcState().quill.ledgerStats.paid.push(...due.map(m => m[0])); S.gold += pay; save();
      this.mood = 'sharp_recall'; this.line = `Owed and now paid: ${pay} gold. ${due.map(m => m[1]).join(', ')}.`;
    } else { this.mood = 'ledger_frown'; this.line = 'Nothing owed to you today.'; }
  }
  tell(mood, line) { this.mood = mood; this.line = line; this.play('talking', 4); }
  onClose() { this.view = null; }
  farewell() { return 'Every step is accounted for.'; }
  props() { return [{ y: this.lectern.y, draw: g => drawLectern(g, this.lectern.x, this.lectern.y) }]; }
}
function drawLectern(g, x, y) {
  g.save(); g.fillStyle = '#0007'; g.beginPath(); g.ellipse(x, y, 18, 4, 0, 0, 7); g.fill();
  limb(g, '#5a3a20', [[x, y - 2], [x, y - 24]], 5);
  shape(g, '#7a5230', [[x - 19, y - 30], [x + 19, y - 34], [x + 19, y - 28], [x - 19, y - 24]], 1.2);
  for (const [sx, c] of [[-10, '#efe3c4'], [-2, '#e6d6b0']]) disc(g, c, x + sx, y - 32, 8, 2.6, 1);
  disc(g, '#b8322a', x - 2, y - 31, 2, 2, .8); shape(g, '#1b1b3a', [[x + 9, y - 39], [x + 15, y - 39], [x + 14, y - 33], [x + 10, y - 33]], 1);
  g.restore();
}
