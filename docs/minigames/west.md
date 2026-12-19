# The time portal and the Wild West

The city stage `portal` (a `kind: 'portal'` spot in the south row, west of the school) opens `time/TimePortal`: one card per era
(`Stage.eras`), which calls `startSeries()` and goes to that journey's hub. A hub is a `time/EraCamp`: one screen with a house per
stage (texture `<journey>-<stage id>`), a portal home and ◀, both `leaveSeries('portal')`. A new era is a journey with such a hub,
a card in `TimePortal` and an entry in the portal stage's `eras`.

The Wild West (`west/`, rules and tests in `westLogic.ts`); every game pays by stars:

- **Gold mine** (`GoldMine.ts`): tap rocks until they break; `NUGGETS` of them hide gold (they glint). Always 3 stars.
- **Oil field** (`OilField.ts`): tap a spot to drill; `WELLS` hidden. A dry hole turns red/orange/blue by how near oil is; dry holes cost stars.
- **Bandits** (`Bandits.ts`): tap the bandits in the saloon's windows before they shoot; leave the lady alone. Both mistakes are misses.
- **Bank job** (`BankRobbery.ts`): tap the safe while the needle is on green (`LOCKS` times), then take `BAGS` money bags. The guard
  stirs before waking; a bag tapped while he is awake is a miss.
