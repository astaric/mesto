# The time portal and the Wild West

The city stage `portal` (a `kind: 'portal'` spot in the south row, west of the school) opens `time/TimePortal`: one card per era
(the portal stage's `inside`), which goes on to that group's lobby. The lobby is a `time/EraCamp`: one screen with a house per
stage (texture `<group>-<stage id>`), a portal home and ◀, both back to the portal's door in town. A new era is a group with such a
lobby, a card in `TimePortal` and an entry in the portal stage's `inside`.

The Wild West (`west/`, rules and tests in `westLogic.ts`); every game pays by stars:

- **Gold mine** (`gold/`, rules and tests in `goldLogic.ts`): `GoldMine` is a menu of four games. Each is opened with `visit()`, so it goes back
  to the menu when won or left; their stars are all the `gold` stage's (best wins).
  `GoldDig`: hold where to dig; carry at most `DIG.bag` nuggets up to the surface. `GoldCart`: change rails, take gold, rocks are misses.
  `GoldPan`: tap to scoop, shake sideways until the sand is gone, pick the nuggets. `GoldClaw`: tap to drop the swinging claw.
- **Oil field** (`OilField.ts`): tap a spot to drill; `WELLS` hidden. A dry hole turns red/orange/blue by how near oil is; dry holes cost stars.
- **Bandits** (`Bandits.ts`): tap the bandits in the saloon's windows before they shoot; leave the lady alone. Both mistakes are misses.
- **Bank job** (`BankRobbery.ts`): four puzzles in a row: join the alarm wires by colour, repeat `CODE_LENGTH` flashing colours at the
  vault door, tap the safe while the needle is on green (`LOCKS` times), then take `BAGS` money bags while the guard sleeps (he stirs
  before waking). Every wrong tap is a miss.
- **Jail** (`jail/`, `jailLogic.ts`): an escape game of 20 rooms, each with its own task, harder as you go (the `ROOMS` list).
  Escaping one goes straight into the next; only the room you got to is saved (section `jail`, `jailSave.ts`), and after the last one stars
  and coins are paid (misses of all the rooms together) and it starts from room 1 again. In order: 1 spoon under the pillow → loose
  brick → key; 2 odd one out, 3 pattern, 4 counting, 5 numbers smallest first; 6 string under the pillow, a chest with two number
  wheels → magnet, tie them and fish the guard's key; 7 pairs of cards, 8 torn picture, 9 clock, 10 sums, 11 maze, 12 repeat the
  lights, 13 mirror drawing, 14 water pipes, 15 spelling (words in `jail.words`), 16 scales, 17 two jugs, 18 tower of Hanoi, 19 wolf,
  goat and cabbage; 20 everything at once: spoon, loose brick, a note naming three of the four counted things (the chest's code) →
  screwdriver → vent with a lights-all-on puzzle → string; cupboard whose colour lock is the order of the chalk marks (by number of
  strokes) → magnet; then fish the key.
  A room with one task is `task(kind)`: its rules are in `puzzleLogic.ts`, its screen is a `PuzzleDef` in `panels/` (`questions.ts`
  asked in rounds, `boards.ts`, `games.ts`; helpers in `panel.ts`), listed in `panels/index.ts`. A puzzle keeps its progress while
  the panel is closed; a new one is a `PuzzleKind`, its rules and test, a `PuzzleDef`, a row in `ROOMS` and a `jail.<kind>` string.
  Fishing while the guard is awake and wrong answers cost stars. Found things sit in a bag at the bottom (`held()`) and are used by
  dragging them onto a thing, or tapping them and then the thing (`NEEDS`).
  Wrong codes and fishing while he is awake cost stars.
