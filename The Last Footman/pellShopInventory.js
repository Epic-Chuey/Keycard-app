// What Pell sells. It all goes into the game's own gold, potions, materials and gear.
const PELL_WEAPONS = [
  { id: 'salvblade', n: 'Salvaged Blade', price: 140, v: 2, spd: 1, lv: 1 },
  { id: 'rspear', n: 'Reinforced Spear', price: 420, v: 3, spd: 1, lv: 4 },
  { id: 'rcleaver', n: 'River Cleaver', price: 900, v: 5, spd: -1, lv: 7 }
];
const PELL_POTIONS = [
  { id: 'tonic', n: "Bridge-Survivor's Tonic", price: 15, d: 'Restores health. The same potion you already carry.' },
  { id: 'draught', n: 'River-Run Draught', price: 60, d: '+3 speed for your next hunt' },
  { id: 'salve', n: 'Ember Salve', price: 80, d: '+15% damage for your next hunt' }
];
const PELL_MATERIALS = [
  { id: 'iron', n: 'Dredged Iron Ingot', price: 18, d: "Iron Ore, ready for Mira's forge" },
  { id: 'coal', n: 'Charred Coal Bundle', price: 40, d: '20% off your next forge fee' },
  { id: 'leather', n: 'Treated Leather', price: 45, d: 'Saves 2 ore on an armour upgrade' },
  { id: 'whet', n: 'Whetstone', price: 30, d: '+1 damage for your next hunt. Use it from the bag (Q).' }
];
const PELL_TABS = [['weapons', 'Weapons', PELL_WEAPONS], ['potions', 'Potions', PELL_POTIONS], ['materials', 'Materials', PELL_MATERIALS]];
// called once the game's item table exists
function pellItems() {
  for (const w of PELL_WEAPONS) ITEMS[w.id] = { n: w.n, slot: 'weapon', tier: 0, v: w.v, lv: w.lv, plus: { speed: w.spd } };
}
// how many of a consumable or material the hero holds
const pellHeld = id => id === 'tonic' ? S.potions : id === 'iron' ? S.mats.scrap || 0 : PELL_WEAPONS.some(w => w.id === id) ? (owned(id) ? 1 : 0) : npcState().pell.items[id] || 0;
// returns the pop-up text, or '' when it cannot be bought
function pellBuy(id) {
  const item = [...PELL_WEAPONS, ...PELL_POTIONS, ...PELL_MATERIALS].find(i => i.id === id);
  if (!item || S.gold < item.price || (item.lv && lvl() < item.lv)) return '';
  const n = npcState(), weapon = item.v !== undefined;
  if (weapon) { if (owned(id)) return ''; give(id); }
  else if (pellHeld(id) >= 999) return '';
  else if (id === 'tonic') S.potions++;
  else if (id === 'iron') S.mats.scrap = (S.mats.scrap || 0) + 1;
  else n.pell.items[id]++;
  S.gold -= item.price; n.pell.goldSpent += item.price; save();
  npcEvents.emit('shop:purchase', { from: 'Pell', what: item.n, gold: item.price });
  return '+1 ' + item.n.replace(/ (Ingot|Bundle)$/, '');
}
// drink or apply a held boost; it waits for the next hunt
function pellUse(id) {
  const n = npcState();
  if (!n.pell.items[id] || n.boosts[id]) return false;
  n.pell.items[id]--; n.boosts[id] = 1; save();
  return true;
}
