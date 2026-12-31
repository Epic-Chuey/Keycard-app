// What Pell sells. It all goes into the game's own gold, potions, materials and gear.
// Not sold: these are crafted at the forge now. They stay here so saves that hold one still know it.
const PELL_WEAPONS = [
  { id: 'salvblade', n: 'Salvaged Blade', v: 2, spd: 1, lv: 1 },
  { id: 'rspear', n: 'Reinforced Spear', v: 3, spd: 1, lv: 4 },
  { id: 'rcleaver', n: 'River Cleaver', v: 5, spd: -1, lv: 7 }
];
// Pell sells potions and one-hunt boosts only: no gear, no materials
const PELL_POTIONS = [
  { id: 'tonic', n: "Bridge-Survivor's Tonic", price: 8, d: 'Restores health. The same potion you already carry.' },
  { id: 'draught', n: 'River-Run Draught', price: 60, d: '+3 speed for your next hunt' },
  { id: 'salve', n: 'Ember Salve', price: 80, d: '+15% damage for your next hunt' },
  { id: 'whet', n: 'Whetstone', price: 30, d: '+1 damage for your next hunt. Use it from the bag (Q).' }
];
const PELL_TABS = [['potions', 'Potions', PELL_POTIONS]];
// called once the game's item table exists
function pellItems() {
  for (const w of PELL_WEAPONS) ITEMS[w.id] = { n: w.n, slot: 'weapon', tier: 0, v: w.v, lv: w.lv, plus: { speed: w.spd } };
}
// how many of a potion or boost the hero holds
const pellHeld = id => id === 'tonic' ? S.potions : npcState().pell.items[id] || 0;
// returns the pop-up text, or '' when it cannot be bought
function pellBuy(id) {
  const item = PELL_POTIONS.find(i => i.id === id);
  if (!item || S.gold < item.price || pellHeld(id) >= 999) return '';
  const n = npcState();
  if (id === 'tonic') S.potions++;
  else n.pell.items[id]++;
  S.gold -= item.price; n.pell.goldSpent += item.price; save();
  npcEvents.emit('shop:purchase', { from: 'Pell', what: item.n, gold: item.price });
  return '+1 ' + item.n;
}
// drink or apply a held boost; it waits for the next hunt
function pellUse(id) {
  const n = npcState();
  if (!n.pell.items[id] || n.boosts[id]) return false;
  n.pell.items[id]--; n.boosts[id] = 1; save();
  return true;
}
