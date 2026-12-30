# Action RPG master project: what exists and what is missing

Stage 1 inspection, 2026-12-29. Engine: plain HTML canvas in `The Last Footman.html` plus the town scripts (`yard.js`, `npcManager.js`). No framework or build step; `copy-to-public.js` fills `public/`.

## What exists (from a code search, not a feature-by-feature test)

| Area | Already in the game | Missing |
|---|---|---|
| Movement | 8-way walking in town and manual forest fights, run, dash, jump | Back and diagonal art: the hero is drawn from one 3/4 side view and flipped |
| Combat | Attack, Strike, Heavy Hit, Super combos of 1–10, crits, block/parry (Auto battle), monster lunges, hit-stop, screen shake, damage numbers, stun and burn | Stamina, mana, charged attack, counter button, invincibility frames as a rule |
| Abilities | Supers from Osric, boons picked during a hunt, combo finishers | The 12 named holy abilities |
| HUD | Health, XP, level, gold, Super gauge, monster health, next-monster timer | Minimap, mana and stamina bars, buff row, quest line in battle |
| Menus | Map, Hero, Bag, Town, Menu; 12 equipment slots; town quests; bestiary; hero picker | Skill tree, world map with fast travel, volume sliders, key bindings, fullscreen |
| Bosses | Banner, mini-bosses, elites, a rage and a regrow | Phase markers, attack warnings, a separate large boss bar |

A browser game cannot "Exit"; that menu entry would be left out.

## Camera: true top-down (decided 2026-12-29)

The owner chose true top-down over the angled 3/4 view. Every picture in the game is angled or side-on today (forest and town paintings, hero, monsters, townsfolk, comic), so each needs a top-down version to match. The owner's 14 top-down arenas (`art/arenas/`, source sheets in `Sprite Sheets/Arenas/`) are now the fight floors, one picked at random for each hunt from the themes of that place (`ARENA_THEMES` in the game file); the characters are still the side-on art until the sheets below arrive.

Open: stamina for run and dash in manual fights (recommended), no mana.

## Art order: hero and monsters to match the arenas

The arenas are not drawn from straight above: the pillars show their sides. Characters are ordered at that same steep angle.

Eleven monsters use six bodies (the others are colour changes made in code): boar, wolf, treant, centaur, Rootwarden, hare. Reference: `Sprite Sheets/Requests/monsters-reference.jpg`.

**Trial first:** the hero and the wolf, walking toward the bottom. Attach one arena picture to each request for the angle.

Hero (picture 1: the bronze footman, picture 2: an arena):

> Sprite sheet of the character in picture 1, same armour, hair, beard, round wooden shield, short sword and proportions. Match the camera angle and painting style of picture 2: a high view looking steeply down, so the top of the head and shoulders show and the face can still be seen. 8-frame walk cycle, left and right legs alternating, in one row, walking toward the bottom of the picture. Plain light background, no ground shadow, equal spacing, no text.

Wolf (picture 1: the monster reference, picture 2: an arena):

> Sprite sheet of the wolf, number 2 in picture 1, same colours and shape. Match the camera angle and painting style of picture 2: a high view looking steeply down. 8-frame walk cycle in one row, walking toward the bottom of the picture. Plain light background, no ground shadow, equal spacing, no text.

**Then:** the same two walking toward the lower right, right, upper right and top (left is mirrored); the other five bodies; then attack, hit and fall.

## Effects

`vfx.js` draws the celestial effects in code: pooled, additive, adjustable size, speed, opacity and lifetime. It does not use PNG sprite sheets; an effect can be swapped for a painted sheet later without changing the calls.

## Proposed order

1. Effects library (done, first set).
2. Top-down trial (one floor, one walk sheet), then walk and idle in 8 directions.
3. Boss bar, warnings and phases.
4. Stamina, buff row, quest line, minimap.
5. Skill tree and settings.
