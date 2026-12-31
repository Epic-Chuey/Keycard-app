# Hero standard

Every hero, existing or new, class or skin, meets this before it is called done.

## 1. Required motions

| Motion | When it plays | Pack key | Code-drawn fallback |
|---|---|---|---|
| Idle | Menus, portraits, rest | `idle` | breathing |
| Fight stance | In battle, waiting for a turn | `stance` | `stancePose` |
| Movement | Walking and running between fights | `walk`, `run`, `charge` | `R_gait` |
| Attack | Normal attack | `attack`, `attack2`, `attack3` | `pose`: wind-up, strike, hold, recover |
| Skill and super moves | Skill, super combo | `skill`, `leap`, `dash`, `spin`, `ult` | `pose` and code movement |
| Hit | Taking damage | `hit` | `HURT_POSE` |
| Fall | Losing | `down` | `KNEEL_POSE`, then down |
| Victory | Winning | `win` | `WIN_POSE` |

- A fight stance must look different from idle where the art allows.
- If the art has no hit or victory frame, code covers it with a flinch and a hop. Say so when delivering.
- The Knight also has `beam` and `claw`. These are its own extras, not required.

### Extra Footman motions (V1.1)

Drawn by `footMoves` in the game. Not required of other classes.

| Motion | When | Pack key |
|---|---|---|
| Flourish | Every few seconds while waiting | `fidget` |
| Badly hurt | Under 30% HP | `tired` |
| Brace | A very light blow | `block` |
| Gather | Before a Super | `rage` |
| Potion | After drinking | `drink` |

`hit`, `down` and `win` may be frame lists. `snap` holds the wind-up and contact frames; `tumble` tips over a look with no lying frame.

### Defence motions

Drawn by `defendPose` in the game. Every hero look needs them; code poses cover art without the frames.

| Motion | When | Pack key |
|---|---|---|
| Back jump | Leaps clear of a blow | `leap` |
| Slide behind | Footman, Warrior | `run` |
| Blink | Knight | fade, no frames |
| Shield block | Shield worn, or Guard | `block` |
| Sword parry | No shield | `block` |

### Travel and jumps

Drawn by `approach` in the game, for every hero look.

| Motion | Rule |
|---|---|
| Run out | Takes longer the further it is; eases off the mark, leans in, legs keep pace with the ground |
| Return | Hopped back, never snapped, with dust on landing |
| Jumps | Low, medium or high (`pickJump`), by distance and monster size, never the same twice running |
| Shadow Step | The Footman is seen to dash; it is not a teleport |

## 2. Classes and skins

A skin belongs to one class. Never show it on another.

| Class | Looks (number) |
|---|---|
| Footman | Greencloak (1), Roadblade (2), Blue Footman (3), Red Axeman (4), Silver Footman (5), Crest Footman (6), Bronze Footman (7), Night Hunter (8), Pale Revenant (9), Purple Knight (10) |
| Warrior | Red Warrior (3), Pale Revenant (9) |
| Knight | Its own painted art, no look choice |
| Guard | Not playable yet. Meets this standard before it opens |

Set in `CLASS_LOOKS`. Look 3 is Blue Footman on a Footman and Red Warrior on a Warrior.

### Earning a skin (V1.2)

Kaelen (Night Hunter, look 8) is the only free look and the default for a new hero. Every other look is locked and hidden until earned (Pell's wardrobe still lists skins for sale). Once earned it stays, for every hero on the account.

- There is no own-face look: every hero is a painted character. A new hero is just a name, plus a look choice once more than one is owned.
- Promotion to Warrior gives Red Warrior (look 3 on a Warrior) free. It does not unlock the Blue Footman, which keeps its quest.
- Pale Revenant is earned: a quest after Chapter 1, or gold at Pell's. It is still the user's own character; do not change its art.
- Knight and Guard are not shown until opened.
- A signed-in admin can use every look and class. Nothing is written to the save as earned, and the check is in the browser, so it is a convenience, not security.
- Each skin in `SKINS` has a secret three-piece quest and a price in Pell's wardrobe.
- A new skin needs a `SKINS` entry: name, price, quest name, hint and three items with where they drop (`mini:<stage>` or a monster key).
- Quest items live in the Bag under Quest Items and cannot be sold.
- Unlocking plays the change (`morph`).

## 3. Where each existing look stands

| Look | Stance art | Notes |
|---|---|---|
| Greencloak | its idle loop | Hit, fall and victory reuse other painted poses; the fall is tipped over in code |
| Roadblade | frame 10 | Has hit, fall and victory |
| Blue Footman | first 5 figures, top row of sheet 001 (user's pick) | Full set |
| Red Axeman, Silver Footman | first standing figure(s) on each sheet (my pick, user may change) | Small pixel art cut by `Sprite Sheets/cut-footman-sheets.js`. Ripped Fire Emblem sprites with fan edits; Silver and Crest ask for credit, shown on the Story page. No true walk frames, so attack-recovery steps stand in. Try them locally with `?looks` |
| Crest Footman | the ready pose, sword held back (sheet figure 18) | Rebuilt: each swing and Heavy has its own set, and walk, run, fall, guard and thrust poses the sheet lacks are built from its pixels (`COMPOSE` in `cut-footman-sheets.js`). Still 37 px pixel art; painted sheets wanted, see `Sprite Sheets/Requests/crest.md` |
| Bronze Footman | sheet 4, row 2 (my pick, user may change) | Painted sheets `footman-bronze-1..4.jpg`, cut by `Sprite Sheets/cut-footman-bronze.js`. User is trying it as a possible starter look |
| Pale Revenant (was Nightwarden) | the four standing figures of sheet 3 | The user's own character, redesigned at their request so it no longer looks like Night Hunter: silver hair and beard, lit ice eyes, a scar, a midnight coat and a frost aura in game. Don't change the design again unless asked. Sheets and close-ups in `Sprite Sheets/Revenant/`, cut and recoloured by `Sprite Sheets/cut-revenant.js`. Faces left on the sheet, flipped by the cutter. No walk, death or victory-jump frames; see `Sprite Sheets/Requests/revenant.md` |
| Night Hunter (Kaelen) portraits | | His sprite is his own sheet; his portraits are the same close-ups in their original colours, `PACKS.kaelen` (user's choice). One face throughout: no swapping by fight state |
| Purple Knight | the planted-greatsword figure | The user's design: black and gold plate, spiked helm, violet eyes, torn cape, glowing greatsword, no shield. Their four paintings are in `Sprite Sheets/Purple Knight/paintings/`; `Sprite Sheets/cut-purple.js` traces the poses out of them, paints the blade into his fist and the cape behind the poses painted without one, and writes `art/heroes/purple.webp` (every pose faces right). Walk frames are built from a standing figure. The three portraits are crops of the same paintings. The older 8-direction sheets in that folder are no longer used |
| Red Warrior | sheet 001, row 3, 4th figure (user's pick) | Full set |
| Knight | first Basic Attacks figure (user's pick) | Full set |

Kaelen's two upward swings: his Uppercut (finisher 1) uses `rise` frames from his own sheet; his jumping uppercut (finisher 2, in place of Ground Smash, and Heavy: Rising Cut) is `KUP`, cut from the user's `Footman/footman-hunter-uppercut.webp` by `Sprite Sheets/cut-footman-hunter-upper.js`.

When the jumping uppercut gets a monster off the ground, he follows it with a slam (`PLUNGE` in the game file): a second, heavier hit that brings both down together. A monster that resists the launch is not slammed.

Kaelen (and the other Footman looks) have two tiers of Super. Super Bang spends one segment of the bar. Super Bang 2 (flag `super2`, from Osric's oath or 25,000 gold) adds a second segment; with both full it plays the five finishers as one combo (`ULT` / `startUlt`): Uppercut, Rising Cut, Spin Slash, Execution, Last Oath. The Combat Lab runs the same code.

## 4. Adding a new hero or skin

1. **Art.** Transparent sheets showing every motion above. Ask the user which frames are the fight stance.
2. **Cut.** Add an entry to `Sprite Sheets/cut-hero.js` (6 x 4 sheets, feet positions read by hand). Check the edges on a dark background.
3. **Pack.** Add `PACKS.<name>` to the game with `w, h, cols, ax, ay, hgt, smooth, img, bust, anim`. Copy the shape of `PACKS.blue`.
4. **Register.** In `The Last Footman.html`:
   - the image loader (`pimg`), `REST_FRAME`, `packKey`, `bust`
   - for a skin: `CLASS_LOOKS`, `LOOKS`, `ROLL`, `lookName`, `lookBio`
   - for a new look number: the save check `o.look===1||o.look===2||o.look===3`, or the choice resets on reload
   - for a new class: `OPEN_CLASSES`
5. **Never read the huge base64 lines.** Search by line. The `wire-*.js` scripts have already run; do not rerun them on the current file.

## 5. Done checklist

- [ ] Every motion in section 1 seen in a real battle: waiting, attack, skill, super, hit, loss, win
- [ ] Look picker shows it only for its own class
- [ ] Locked until earned, by quest and by shop
- [ ] The choice survives a reload
- [ ] Portrait and campfire look right
- [ ] Phone upright and sideways, tablet, desktop
- [ ] No console errors
- [ ] Tested locally first. Commit and deploy only when the user asks

## Optional pack data

A pack may carry these; without them the game uses the shared sets.

| Key | Effect |
|---|---|
| `combo` | Set names for basic swings 1 to 5 |
| `moves` | Set name per move (`lunge`, `leapcut`, `fin4`, ...) |
| `lunges` | He steps in on each basic swing, as Kaelen does |
| `anim.rise` | Used for the Uppercut and Rising Cut |
| `anim.backjump` | The back-jump dodge, instead of `leap` |
| `aura` | A CSS filter put on his slash and spark overlays, to tint them in his colour (not applied in Safari) |

## Painted overlays (automatic)

Slash arcs, shield waves, parry glints, hit stars, dust and victory sparkles come from
`art/fx/overlays.jpg` (source `Sprite Sheets/VFX/overlays.jpg`, cut by `Sprite Sheets/cut-vfx.js`).
They are picked by what happens, not by who the hero is, so a new hero needs nothing:

- each move: its line in `SWINGFX` (a new move without one gets a plain slash)
- block, brace, cross guard: shield wave and glint; parry and deflect: glint
- critical blow: hit star; ground slam: dust; finishers, Super Bang, Ultimate: burst at the target
- victory and level up: sparkles

## Fighting style and reactions

- A new painted skin: add its drawn weapon to the `wt` list next to `lookNow` in the game file (sword, spear, heavy, dagger, bow, unarmed). Without it the equipped weapon decides.
- A new weapon is classed by its name; set `wt` (and `el` for an element) on the item to override.
- A new monster is classed by its sprite or name; set `body` (and `w`, `fly`, `armored`) on its MON entry to override.
- A new class: add its resistances to `GRIT`, and to `CLASS_STYLE` if its craft beats the weapon.
- A painted skin that carries a shield: add it to the `sh` list next to `lookNow`. Only those ever block with a shield, and only while one is equipped.
- Defences per style are in `DEFENCE`, finishers in `MOVE` (`fin_<style>`), unlockable techniques in `TECH`, Super moves in `STYLE.<style>.super`.
- How big a blow looks is its tier in `FEEL` (combo hits 1-4, Heavy 5, Strike 6, Finisher 7, Super separate). Basic attacks (`STEPS`) are plain swings with no name and no travel; named moves belong to Strike (`SKILLS`). A move flagged `down` slams what is under it and throws only what is at the rim. `QUICK` sets each weapon's basic speed. A new move takes its effects from the tier; do not hard-code shake or flash.
- The Footman class (every look) has its own combat: up to five basic swings, left and right in turn, then Heavy, which picks a finisher from `FIN` by the count; one Super bar, spent on Super Bang (`startBang`). Warriors and Knights keep the three or four hit chain; they have the same single bar, spent on `startSuper` (worth a Super Bang). The bar is filled with `charge()`; `gain()` pays experience. A finisher's `anim` names one of the painted frame sets (`attack2`, `leap`, `spin`, `ult`); a new Footman skin should have them.
