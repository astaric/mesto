# The time portal and the Wild West

The city stage `portal` (a `kind: 'portal'` spot in the south row, west of the school) opens `time/TimePortal`: one card per era
(`Stage.eras`), which calls `startSeries()` and goes to that journey's hub. A hub is a `time/EraCamp`: one screen with a house per
stage (texture `<journey>-<stage id>`), a portal home and ◀, both `leaveSeries('portal')`. A new era is a journey with such a hub,
a card in `TimePortal` and an entry in the portal stage's `eras`.

The Wild West (`west/`, rules and tests in `westLogic.ts`); every game pays by stars:

- **Gold mine** (`gold/`, rules and tests in `goldLogic.ts`): `GoldMine` is a menu of four games. Each is a `GoldGame`, which goes back
  to the menu when won or left; their stars are all the `gold` stage's (best wins).
  `GoldDig`: hold where to dig; carry at most `DIG.bag` nuggets up to the surface. `GoldCart`: change rails, take gold, rocks are misses.
  `GoldPan`: tap to scoop, shake sideways until the sand is gone, pick the nuggets. `GoldClaw`: tap to drop the swinging claw.
- **Oil field** (`OilField.ts`): tap a spot to drill; `WELLS` hidden. A dry hole turns red/orange/blue by how near oil is; dry holes cost stars.
- **Bandits** (`Bandits.ts`): tap the bandits in the saloon's windows before they shoot; leave the lady alone. Both mistakes are misses.
- **Bank job** (`BankRobbery.ts`): four puzzles in a row: join the alarm wires by colour, repeat `CODE_LENGTH` flashing colours at the
  vault door, tap the safe while the needle is on green (`LOCKS` times), then take `BAGS` money bags while the guard sleeps (he stirs
  before waking). Every wrong tap is a miss.
- **Jail** (`jail/`, `jailLogic.ts`): an escape game of seven rooms, each with its own task (`ROOMS`). Escaping one goes straight into
  the next; only the room you got to is saved (`jail-save`, `jailSave.ts`), and after the last one stars and coins are paid (misses of
  all the rooms together) and it starts from room 1 again. 1: spoon under the pillow → loose brick → key → door. 2: carry a pattern on.
  3: string under the pillow, a chest with two number wheels → magnet; tie them and fish the guard's key. 4: mend a torn picture by
  swapping pieces. 5: turn pipes so water flows to the key. 6: level the scales with weights, three times. 7: spoon, loose brick, a note
  naming three of the four counted things (the chest's code) → screwdriver → vent with a lights-all-on puzzle → string; cupboard whose
  colour lock is the order of the chalk marks (by number of strokes) → magnet; then fish the key. The one-puzzle rooms (2, 4, 5, 6) are
  in `puzzleLogic.ts` (rules) and `puzzlePanels.ts` (screens): a new one is a `PuzzleKind`, a `ROOMS` row, its panel and a hint.
  Fishing while the guard is awake, wrong codes and wrong pattern answers cost stars. Found things sit in a bag at the bottom (`held()`)
  and are used by dragging them onto a thing, or tapping them and then the thing (`NEEDS`).
  Wrong codes and fishing while he is awake cost stars.
