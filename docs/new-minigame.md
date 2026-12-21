# Adding a minigame

A recipe, so a new minigame does not start with reading the other ones. Read this and `src/scenes/minigames/barnyard/CowMilk.ts`
(105 lines, a complete small game) and start writing. Open another scene only for the variant you need (see **Variants**).

## The checklist (every new minigame touches these, nothing else is needed)

1. **Scene** `src/scenes/minigames/<Name>.ts` (or a folder `<area>/` when it has several files): `class Name extends StageScene`,
   `constructor() { super('Name'); }` (the key is the class name). Skeleton: see **Skeleton**.
2. **Register** in `src/scenes/registry.ts`: one `import` and the class name in the `scenes` object. `SceneKey` is derived from it.
3. **Stage** in `src/core/stages.ts`, `groups.city.stages`: `{ id, scene: 'Name', icon, label: 'stage.<id>' }`.
   `icon` is a texture key (an SVG in `src/art`); `id` is unique in the group. It shows up in the `GameSelect` list by itself.
   A stage that belongs behind another door (a stage map: `food`, `farm`, `octopus`; a lobby) goes into that group's `stages` instead and has no building.
4. **Building** (town stages only) in `src/scenes/city/town.ts`, `spots`: a row with the **same `id`**
   (`{ id, x, base: TOP_BASE | BOTTOM_BASE, w: 460, wall, roof, gable? }`). `city/draw.ts` draws it from the row, including the
   door, sign (the stage's `icon` and `label`) and stars; there is nothing to draw by hand. Rows are full where
   they are: `buildings in a row do not overlap` and `holds every farm building, inside the world` in `town.test.ts` tell you
   when a position does not work (on the country road between `TOWN_E` and `FARM_X`
   there is only the idle sawmill so far).
   Things that are not a plain building (a gate, the lookout tower, the boat, the sawmill, the stadium, the time portal) have a `kind` and their own `add*` in `draw.ts`.
5. **Text** in `src/i18n/en.ts` **and** `sl.ts` (the Slovene one is `Record<Key, string>`, so a missing key fails `tsc`):
   `stage.<id>` (label of the door/card) and `<id>.title` (the instruction at the top of the scene), plus whatever else shows.
   Namespaced keys, English key names, Slovene only as a value.
6. **Art** (style: `art-style.md`) `src/art/<name>.svg`, English file names; a texture under the file name without extension. The art
   is rasterised at 1.5x, so a sprite's display size is its SVG size times 1.5 times its scale. Reuse what exists first
   (`ls src/art | grep <word>`). A texture key in a table that has no file fails a test (`src/test/art.ts`). The scene gets a row in `SCENE_ART` (`src/core/sceneArt.ts`, `[]` if it draws no picture of its own; `tsc` asks for it) naming every picture it draws.
7. **Sound**: reuse `sfx.*` (list in `src/core/sfx.ts`: pop, boing, whoosh, chomp, burp, yay, beep, coin, poof, bang, cluck,
   chop, crack, splash, sizzle, hurt, reload, click, growl, ding, chest, shotgun, moo, baa, snip, squirt, oink ...). A new
   sound is a one-line `tone()` entry in `sfx`.
8. **Logic + test** when there are rules (counts, thresholds, scoring): a Phaser-free `<name>Logic.ts` and `<name>Logic.test.ts`
   next to it (see `barnyard/barnyardLogic.ts`). The scene only draws and wires input. Never import Phaser in the logic file.
9. **Docs**: one line in `CLAUDE.md` if it adds a rule the others must know, how shared parts work in `docs/architecture.md`; the game's own details go in
   `docs/minigames/<area>.md` (create it if the game is new).
10. **Done** = `npm run build` and `npm test` pass, the game was played in the browser (`preview_start` with `dev`; `?scene=<SceneKey>` opens it directly), `?check` reports no problems, commit.

Other things a game may need: a saved value (a module in the game's folder using `readSave()`/`writeSave()` from `core/save.ts`,
with its section added to `Section` there; `resetProgress()` erases it with the rest), a shop first (`openStage()` in `stages.ts` redirects, as for the lookout and the forest gate),
`data` for reusing one scene with different settings (`Stage.data`, read in `init(d)` and kept in a field, as `FarmShoot` and `FeedMonster` do; a scene gets only the data it was opened with).

## A sport in the stadium (a lobby)

The stadium is a group with a `lobby` (`groups.stadium`, `lobby: 'Stadium'`): a new sport goes into its `stages` and has no building
or town spot. The lobby (`stadium/Stadium.ts`) lays its cards out as two fixed rows of three with one colour each (`COLORS`), so a
seventh sport needs a new layout there. Scene, registry, text, art, tests and `docs/minigames/stadium.md` as in the checklist.
Another lobby like this one is a new `GroupId` with a `lobby`, behind a town stage with `inside`. The lobby is a `GameScene`: a card does
`this.openGame(() => openStage(group, stage, { scene: <the lobby> }))` and ◀ does `this.goBack()`.

## Skeleton

```ts
import { W, H } from '../../core/layout';          // 2048 x 1536 design size, lay out in these coordinates (use what you need)
import { StageScene } from '../../core/MiniGame';
import { counter, hudTitle, type Counter } from '../../core/ui';
import { starsFor } from '../../core/stars';
import { t } from '../../i18n';

const GOAL = 5;

export class Name extends StageScene {
  private goal!: Counter;
  private done = false;
  private misses = 0;

  constructor() { super('Name'); }

  create(): void {
    // nothing to reset: every play is a new object, so the field initialisers above are where it starts
    this.backdrop(0xcfeaff);                          // background colour + fade in + the ◀ button (depth 9000)
    this.goal = counter(this, GOAL);                  // "0 / 5" under the title
    hudTitle(this, t('name.title'));                  // call t() here or later, never at module top level
    // ... objects, tweens, input
  }

  private succeed(): void {
    if (this.done) return;
    this.done = true;
    this.time.delayedCall(300, () => this.win(starsFor(this.misses), { pay: true }));
  }
}
```

`win(stars, { message?, ms?, pay? })` shows the banner, stars and jingle, banks the stars and leaves. `pay: true` pays
2/4/6 coins by stars (for games that do not earn per action). A game that cannot be played badly gives `win(3, ...)`.
Override `onBack()` to bank something before the ◀ button leaves.

## Helpers (do not hand-roll these)

| Need | Use | File |
|---|---|---|
| Title across the top, `fade` for busy games | `hudTitle(scene, s, { fade? })` | `core/ui.ts` |
| "n / goal" counter with pulse | `counter(scene, goal)` -> `.set(n)`, `.add()`, `.value`, `.reached` | `core/ui.ts` |
| Wallet top-right | `coinCounter(scene)` -> `.refresh()` | `core/ui.ts` |
| Price under a shop item, take coins | `priceTag(scene, x, y, price)`, `pay(scene, wallet, price)` (false + shake if too poor) | `core/ui.ts` |
| Earn coins during play | `earn(n)` | `core/profile.ts` |
| Outlined HUD text | `outlined(text)` | `core/ui.ts` |
| Big text | `text(scene, x, y, s, size = 80)` | `core/touch.ts` |
| Big tap button | `tapButton(scene, x, y, label, onTap)`; round glyph button `circleButton`; guard a handler against double taps `guardedTap` | `core/touch.ts`, `core/ui.ts` |
| Drag something sideways | `dragX(scene, container, minX, maxX)` | `core/touch.ts` |
| Touch stick + arrows/WASD | `new Joystick({ r, zone, x?, y?, axis? })`, `joy.read()` each frame, `joy.owns(p)` in your own `pointerdown` | `core/Joystick.ts` |
| Star rule | `starsFor(misses, limits = [2, 5])`: 3 stars <= 2 misses, 2 <= 5, else 1 | `core/stars.ts` |
| Fade to another scene | `fadeToScene(keyOrFn, data?, ms?)` (a function is called after the fade); `fadeInScene(bg)` | `core/GameScene.ts` |
| Colours and font | `INK`, `CREAM`, `FADE_RGB`, `FONT` (no literals in scenes) | `core/theme.ts` |
| Kitchen / barn / meadow scenery | `tiledWall`, `puff` in `minigames/kitchen.ts`; `barnInterior`, `meadow`, `shelf` in `barnyard/scenery.ts` | |
| Saved values | `readSave`/`writeSave` (a section of the one save), never `localStorage` | `core/save.ts` |

Input: up to 3 simultaneous pointers. Audio starts from a tap (`unlockAudio()` is already called by the first button).
What stays put on the screen goes on the HUD layer, `this.hud.add(obj)` or `this.hud.pin(obj, x, y)` (`docs/architecture.md`, HUD layer); the shared parts above put themselves there.
Depth is set by hand. The HUD is drawn over the whole world; within it the ◀ button is at 9000 and the win banner at 8000, so keep other HUD at <= 1000.

## Variants (open only the one you need)

| The game is like... | Look at |
|---|---|
| tap things until a count is reached | `barnyard/CowMilk.ts` (the reference), `EggCollect.ts` |
| drag over things | `barnyard/SheepShear.ts`; drag an item to a target: `barnyard/PigFeed.ts` |
| things pop up, tap them | `barnyard/RabbitFeed.ts`, `FarmShoot.ts` (also data-driven via `Stage.data`) |
| steer something sideways | `CrumbCatch.ts` (`dragX`); tap at the right moment: `FeedMonster.ts` (also takes `Stage.data`) |
| order of steps (cook, build) | `PizzaMaker.ts` + `pizzaData.ts`, `Cook.ts`, `FishCut.ts` |
| a shop | `SweetShop.ts`, `FishShop.ts`, `PetShop.ts`, `hunt/HuntShop.ts` |
| walk around with a joystick | `hunt/HuntLookout.ts`, and the town `CityHub.ts` |
| first-person / pseudo-3D | `forest/ForestRun.ts` (`docs/minigames/forest.md`) |

## Pitfalls that cost time before

- Every play is a new scene object (`core/openScene.ts`): give per-play state its initial value in the field initialiser and do not reset it
  in `create()`. So nothing survives in a field: what must outlive a play goes in a save or a module-level object. Open scenes with
  `fadeToScene`, `switchTo` or `reopen`, never with `scene.start` / `scene.restart` (a test and the scene itself refuse it).
- `t()` inside `create()`/methods only; the language is read at startup and can change.
- All code in English (identifiers, comments, file names, texture keys, ids). Slovene appears only as values in `sl.ts`.
- A scene that reacts to taps and also has a `Joystick` must ask `joy.owns(p)` first.
- Do not switch scenes yourself to leave: use `win()` / `finish()` / the ◀ button, which go back to wherever the stage was opened from
  (town, lobby, stage map or minigame list; `docs/architecture.md`, Getting around). A menu that opens games of its own uses
  `openGame()` with `visit()`, as `GoldMine` does.
- Record stars before the end with `this.bank(stars)`.
- A new saved value is a new `Section` in `core/save.ts`, not a new localStorage key.
