# EXP table

Written by `node test-exp.js`. Change `expdb.js`, not this file.

## Monsters (star 1, before the level gap and gear bonuses)

| Stage | Monster | HP | XP | Difficulty | Boss |
|---|---|---|---|---|---|
| 1-1 Torch Road | Boarling | 14 | 6 | normal |  |
| 1-1 Torch Road | Wolf | 15 | 8 | normal |  |
| 1-1 Torch Road | Bristleback | 36 | 46 | mini-boss | mini |
| 1-2 Sunken Crypt | Shadow Wolf | 18 | 12 | normal |  |
| 1-2 Sunken Crypt | Treant | 23 | 14 | normal |  |
| 1-2 Sunken Crypt | Crypt Warden | 61 | 114 | mini-boss | mini |
| 1-3 Thorn Graves | Boar | 35 | 18 | normal |  |
| 1-3 Thorn Graves | Shadow Wolf | 19 | 12 | normal |  |
| 1-3 Thorn Graves | Gravedigger Boar | 91 | 140 | mini-boss | mini |
| 1-4 Boar's Hollow | Centaur | 48 | 31 | tough |  |
| 1-4 Boar's Hollow | Boar | 36 | 18 | normal |  |
| 1-4 Boar's Hollow | Bridge Captain | 124 | 246 | mini-boss | mini |
| 1-4 Boar's Hollow | Old Tusk, the Great Boar | 70 | 448 | boss | stage boss |
| 1-4 Boar's Hollow | Thornfang, the Hollow Stalker | 70 | 448 | boss | stage boss |
| 1-5 Elder Grove | Elder Treant | 46 | 32 | tough |  |
| 1-5 Elder Grove | Ember Wolf | 55 | 34 | tough |  |
| 1-5 Elder Grove | Cinderfang | 142 | 269 | mini-boss | mini |
| 1-6 Heart of the Forest | Centaur | 49 | 32 | tough |  |
| 1-6 Heart of the Forest | Ember Wolf | 75 | 46 | tough |  |
| 1-6 Heart of the Forest | Elder Treant | 64 | 44 | tough |  |
| 1-6 Heart of the Forest | Rootwarden, Ancient Ent | 167 | 653 | boss | stage boss |
| 1-6 Heart of the Forest | Mosslord, the Grove Tyrant | 167 | 653 | boss | stage boss |

HP here is the stage figure before the in-game toughness factors. A boss or mini-boss felled for the first time pays 3 times its XP.

## Hero levels

| Level | Footman | Warrior | Knight (not open yet) |
|---|---|---|---|
| 1 to 2 | 300 | 4100 | 6150 |
| 2 to 3 | 500 | 5000 | 7500 |
| 3 to 4 | 750 | 6100 | 9150 |
| 4 to 5 | 1200 | 7500 | 11250 |
| 5 to 6 | 9100 | 9100 | 13650 |
| 6 to 7 | 11200 | 11200 | 16800 |
| 7 to 8 | 13500 | 13500 | 20250 |
| 8 to 9 | 16000 | 16000 | 24000 |
| 9 to 10 | 18800 | 18800 | 28200 |
| 10 to 11 | 21800 | 21800 | 32700 |
| 11 to 12 | 25000 | 25000 | 37500 |
| 12 to 13 | 28400 | 28400 | 42600 |
| 13 to 14 | 31800 | 31800 | 47700 |
| 14 to 15 | 35200 | 35200 | 52800 |
| 15 to 16 | 38600 | 38600 | 57900 |

## Simulated climb to total level 16

Hunting the newest open stage, promoting at Footman level 5. Stage bosses and first-kill bonuses are left out, so real play is a little faster.

| Rank and level | XP needed | Monsters for this level | Monsters so far | Hunting at |
|---|---|---|---|---|
| Footman 1 to 2 | 300 | 27 | 27 | Torch Road |
| Footman 2 to 3 | 500 | 45 | 72 | Torch Road |
| Footman 3 to 4 | 750 | 55 | 127 | Torch Road |
| Footman 4 to 5 | 1200 | 50 | 177 | Sunken Crypt |
| Warrior 1 to 2 | 4100 | 169 | 346 | Sunken Crypt |
| Warrior 2 to 3 | 5000 | 164 | 510 | Sunken Crypt |
| Warrior 3 to 4 | 6100 | 204 | 714 | Thorn Graves |
| Warrior 4 to 5 | 7500 | 252 | 966 | Thorn Graves |
| Warrior 5 to 6 | 9100 | 245 | 1211 | Thorn Graves |
| Warrior 6 to 7 | 11200 | 230 | 1441 | Boar's Hollow |
| Warrior 7 to 8 | 13500 | 276 | 1717 | Boar's Hollow |
| Warrior 8 to 9 | 16000 | 261 | 1978 | Boar's Hollow |
| Warrior 9 to 10 | 18800 | 315 | 2293 | Elder Grove |
| Warrior 10 to 11 | 21800 | 367 | 2660 | Elder Grove |
| Warrior 11 to 12 | 25000 | 339 | 2999 | Elder Grove |

## Crafting grind

Average hunts to gather the materials from nothing, at the stages open for that tier. Ten monsters to a hunt.

| Tier | Piece | Materials | Hunts | Sells for |
|---|---|---|---|---|
| Starter | Bronze Sword | 3 Boar Tusk, 3 Thick Hide | 1.0 | 24 |
| Starter | Plank Shield | 2 Thick Hide | 0.6 | 9 |
| Starter | Cloth Cap | 2 Boar Tusk, 1 Thick Hide | 0.6 | 11 |
| Starter | Worn Boots | 3 Thick Hide | 1.0 | 14 |
| Starter | Lucky Pebble | 3 Boar Tusk | 1.0 | 9 |
| Militia | Woodcutter Hatchet | 4 Heartwood, 4 Boar Tusk | 2.7 | 38 |
| Militia | Salvaged Blade | 2 Iron Ingot, 4 Thick Hide | 2.2 | 67 |
| Militia | Steel Sword | 3 Iron Ingot, 4 Heartwood | 2.8 | 97 |
| Militia | Ranger's Apron | 3 Vine Cloth, 5 Thick Hide | 3.4 | 48 |
| Militia | Chain Shirt | 4 Iron Ingot, 1 Leather | 2.4 | 105 |
| Militia | Pot Lid Shield | 8 Iron Ore, 4 Heartwood | 2.7 | 89 |
| Militia | Oak Shield | 5 Heartwood, 7 Iron Ore | 2.9 | 88 |
| Militia | Militia Helm | 5 Iron Ingot, 3 Thick Hide | 3.2 | 134 |
| Militia | Trail Boots | 2 Leather, 3 Blood Fang | 2.8 | 38 |
| Militia | Work Gloves | 2 Leather, 3 Vine Cloth | 3.1 | 43 |
| Militia | Shrine Charm | 14 Bone Fragment, 3 Boar Tusk | 2.7 | 76 |
| Militia | Hunter's Charm | 3 Blood Fang, 6 Raw Meat | 2.9 | 48 |
| Militia | Copper Ring | 14 Iron Ore, 10 Bone Fragment | 3.4 | 160 |
| Militia | Bone Pendant | 14 Bone Fragment, 3 Vine Cloth | 1.8 | 91 |
| Militia | Fang Earring | 4 Blood Fang, 10 Bone Fragment | 2.0 | 73 |
| Militia | Silver Hoop | 11 Iron Ore, 3 Blood Fang | 3.1 | 107 |
| Militia | Signet Ring | 4 Iron Ingot, 7 Bone Fragment | 2.7 | 129 |
| Militia | Leather Jerkin | 2 Leather, 3 Vine Cloth | 3.1 | 43 |
| Militia | Iron Buckler | 4 Iron Ingot, 4 Heartwood | 3.3 | 121 |
| Militia | Road Boots | 2 Leather, 3 Vine Cloth | 3.1 | 43 |
| Militia | Wolf Fang | 3 Blood Fang, 4 Thick Hide | 2.8 | 38 |
| Soldier | Soldier's Sword | 8 Iron Ingot, 4 Recurve Blade, 4 Cheese Wedge | 4.9 | 358 |
| Soldier | Brigandine | 8 Iron Ingot, 8 Cheese Wedge | 4.8 | 268 |
| Soldier | Kite Shield | 8 Iron Ingot, 8 Heartwood, 5 Cheese Wedge | 5.9 | 291 |
| Soldier | Soldier Helm | 6 Iron Ingot, 8 Cheese Wedge | 4.8 | 220 |
| Soldier | Marching Gauntlets | 3 Leather, 5 Cheese Wedge | 5.0 | 76 |
| Soldier | Marching Boots | 4 Leather, 5 Cheese Wedge | 5.6 | 86 |
| Soldier | Soldier's Charm | 6 Cheese Wedge, 10 Raw Meat, 3 Recurve Blade | 6.1 | 201 |
| Soldier | Silver Ring | 10 Iron Ingot, 4 Recurve Blade | 4.9 | 368 |
| Soldier | Iron Pendant | 8 Cheese Wedge, 15 Bone Fragment | 6.7 | 148 |
| Soldier | Silver Stud | 8 Cheese Wedge, 2 Cloth, 4 Blood Fang | 6.8 | 166 |
| Soldier | Reinforced Spear | 5 Iron Ingot, 8 Heartwood, 3 Recurve Blade | 6.6 | 267 |
| Knightly and boss | Knight's Longsword | 12 Iron Ingot, 2 Orb of Ectoplasm, 2 Bottled Sand Spirit | 9.8 | 656 |
| Knightly and boss | Knightly Plate | 11 Iron Ingot, 2 Bottled Sand Spirit | 9.6 | 392 |
| Knightly and boss | Tower Shield | 10 Iron Ingot, 18 Living Sap, 2 Orb of Ectoplasm | 9.2 | 710 |
| Knightly and boss | Knight's Helm | 9 Iron Ingot, 2 Bottled Sand Spirit | 9.2 | 344 |
| Knightly and boss | Knight Gauntlets | 6 Leather, 18 Sharp Fang | 9.8 | 345 |
| Knightly and boss | Sabatons | 8 Leather, 22 Sharp Fang, 2 Bottled Sand Spirit | 12.6 | 556 |
| Knightly and boss | Crest Charm | 1 Orb of Ectoplasm, 9 Red Tomato, 8 Raw Meat | 12.1 | 216 |
| Knightly and boss | Gold Ring | 16 Iron Ingot, 2 Orb of Ectoplasm | 10.4 | 624 |
| Knightly and boss | Royal Pendant | 3 Bottled Sand Spirit, 16 Living Sap | 11.1 | 396 |
| Knightly and boss | Gold Earring | 14 Sharp Fang, 1 Bottled Sand Spirit, 8 Red Tomato | 10.4 | 339 |
| Knightly and boss | River Cleaver | 11 Iron Ingot, 9 Cheese Wedge, 1 Orb of Ectoplasm | 11.3 | 470 |
| Knightly and boss | Old Tusk Buckler | 24 Iron Ore, 10 Raw Meat, 10 Boar Tusk | 7.1 | 272 |
| Knightly and boss | Rootwood Cleaver | 2 Orb of Ectoplasm, 4 Ancient Seed, 6 Iron Ingot | 11.3 | 448 |
