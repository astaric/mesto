# Idle sawmill: layout

Screen, cameras, isometric grid, zones, map and moving things. Overview: [idle.md](idle.md).

## Screen layout

Design size 2048 x 1536 (`W`, `H` in `core/layout.ts`), scaled with `Phaser.Scale.FIT`. Two layers, two cameras:

- **HUD** (its own camera, so it neither scrolls nor scales): top band y 0 - 190 with ◀ (`backdrop()`, the usual 100,100), the title (`hudTitle`) and the
  coin counter (`coinCounter`); bottom band y 1260 - 1536 with six stock counters in flow order (cut trunks, pile, peeled, square logs, rough planks, planed planks) and
  the overview button. The world is visible between the bands and shows through them.
- **World** (the main camera, scrolls and zooms): the isometric map below, in a Phaser `Layer` that the HUD camera ignores.

### Isometric grid

2:1 dimetric tiles, **128 x 64 px**. A tile is `(gx, gy)`: `gx` grows toward the lower right of the screen (this is the flow direction),
`gy` toward the lower left.

```
sx = 1408 + 64 * (gx - gy)        // world pixels; the top corner of the map (0,0) is at (1408, 200)
sy =  200 + 32 * (gx + gy)        // a point at height z is drawn z px higher
```

- Map: `GX = 55`, `GY = 22` (`idleIso.ts`). The diamond is (55 + 22) x 64 = 4928 px wide and 77 x 32 = 2464 px tall; with 200 px above (tall things, chimney) and
  some below the world is **4928 x 2768**. The camera may scroll a bit past the edges (bounds y -100 .. world height + 400) so the last rows can leave the bottom band.
- Depth of every object = its world `sy` (back to front), like the town in `CityHub`; HUD above, ◀ at 9000, win banner 8000.
- The grid maths is Phaser-free (`idleIso.ts`: `toWorld(gx, gy, z?)`, `toTile(x, y)`); the layout (zones, slots, aisles, truck stops, labels) is Phaser-free data in
  `idleLayout.ts`. Both have tests (inside the map, slots inside their rows, aisles between the rows, the chain lines up, the trucks stop beside the pile and yard).
- Tap targets use the object's screen rectangle, not its tile, because objects are tall.
- The far (back) walls of the iso box are `gx = min` and `gy = min`; a wall on the near sides would hide what is behind it, so near walls are never drawn.
- **Hidden ground.** A tall object hides the ground behind it (smaller `gx + gy`). Aisles are therefore **3 tiles wide** and machines are kept low (about 110 px);
  the aisle just before a row is still partly behind that row's machines. Forklifts are drawn by their own depth, so one that is behind a machine is hidden behind it.
  If that turns out to hide too much: draw machines at reduced alpha when a forklift is behind them, or draw forklifts on top.
- Start view: camera centred on about world (1500, 690): the worker, the landing, the ingress road, the parked logging truck, the pile and the debarker are on screen; the saw, the yard and the dock are a drag away
  (or the overview button).

### Zones (tile rectangles, `gx` columns x `gy` rows, both inclusive)

| Zone | gx | gy | Notes |
|---|---|---|---|
| Forest | 0 - 7 | 0 - 21 | The whole left strip, no meadow. A tree on every tile of a 1-tile grid (every tree a plot). |
| Landing (cut trunks) | 7 | 0 - 2 | Stack of trunks at the forest's edge, next to the ingress road. |
| Ingress road | 8 - 9 | 0 - 21 | One way, `+gy`. Enters at the top from behind the trees, leaves at the bottom-left edge. |
| Courtyard (west) | 10 - 12 | 0 - 21 | Paved. |
| Trunk pile (entrance) | 10 - 12 | 12 - 16 | Logging truck loads at the landing (gy 0 - 2), drives down the road and stops at gy 12 - 16 to unload. |
| Factory shed | 13 - 41 | 4 - 16 | Floor; back wall along `gy = 3`; chimney at the back right. No roof. |
| F1 lane | 13 - 14 | 13 - 15 | pile → debarker (runs along `gx`). |
| Debarker | 15 - 17 | 13 - 15 | One machine. Bark heap beside it. |
| Storage | 18 - 20 | 6 - 10 | Peeled trunks wait here for a free saw. Beside the aisle F2, north of the line (F2 brings and takes them from the aisle side). |
| F2 approach | 18 - 20 | 13 - 15 | The debarker's output side to the aisle F2, in line with the debarker; F2 waits here. |
| Aisle F2 | 21 - 23 | 4 - 16 | debarker / storage → row 1. Runs along `gy`; the storage lies along its west side. |
| **Row 1: saws 1** | 24 - 26 | 4 - 16 | 3 slots (3 x 3 tiles) at gy **13 - 15, 9 - 11, 5 - 7** (bought in this order, leftmost on screen first). |
| Aisle F3 | 27 - 29 | 4 - 16 | row 1 → row 2. |
| **Row 2: saws 2** (optional) | 30 - 32 | 4 - 16 | 3 slots at the same gy. |
| Aisle F4 | 33 - 35 | 4 - 16 | row 2 → row 3. |
| **Row 3: planers** (optional) | 36 - 38 | 4 - 16 | 3 slots at the same gy. |
| Aisle F5 | 39 - 41 | 4 - 16 | the last row → loading yard. |
| Loading yard | 42 - 45 | 12 - 16 | Pallets of whatever the line makes. Courtyard paving around it (gx 42 - 45, all gy). |
| Delivery road | 46 - 47 | 0 - 20 | One way, `+gy`. Enters at the top (from town, over the top-right edge); the delivery truck stops at gy 12 - 16 to load. |
| Exit road + ramp | 46 - 54 | 19 - 20 | The delivery road turns toward `+gx` and leaves over the bottom-right edge of the map. |

The first machine of each row starts in the leftmost slot (gy 13 - 15), in line with the pile, debarker, storage and loading yard; the other two are lots for sale. The shed has
room for 9 machines.

Top-down map (`gx` across 0 - 54, `gy` down 0 - 21):

```
gx    0         1         2         3         4         5
      012345678901234567890123456789012345678901234567890123 4
gy0   TTTTTTTLrrccc.............................ccccdd.......     T trees   L landing   . grass
gy1   TTTTTTTLrrccc.............................ccccdd.......     r ingress road   c courtyard paving   P trunk pile
gy2   TTTTTTTLrrccc.............................ccccdd.......     w shed back wall   H shed floor   D debarker   K storage
gy3   TTTTTTTTrrcccwwwwwwwwwwwwwwwwwwwwwwwwwwwwwccccdd.......     1 F1 lane   a debarker-to-aisle way   2 3 4 5 aisles F2 - F5
gy4   TTTTTTTTrrcccHHHHHHHH222HHH333HHH444HHH555ccccdd.......     S saw 1 slots (row 1)   W saw 2 slots (row 2)
gy5   TTTTTTTTrrcccHHHHHHHH222SSS333WWW444NNN555ccccdd.......     N planer slots (row 3)
gy6   TTTTTTTTrrcccHHHHHKKK222SSS333WWW444NNN555ccccdd.......     B loading yard   d delivery road   e exit road
gy7   TTTTTTTTrrcccHHHHHKKK222SSS333WWW444NNN555ccccdd.......
gy8   TTTTTTTTrrcccHHHHHKKK222HHH333HHH444HHH555ccccdd.......
gy9   TTTTTTTTrrcccHHHHHKKK222SSS333WWW444NNN555ccccdd.......
gy10  TTTTTTTTrrcccHHHHHKKK222SSS333WWW444NNN555ccccdd.......
gy11  TTTTTTTTrrcccHHHHHHHH222SSS333WWW444NNN555ccccdd.......
gy12  TTTTTTTTrrPPPHHHHHHHH222HHH333HHH444HHH555BBBBdd.......
gy13  TTTTTTTTrrPPP11DDDaaa222SSS333WWW444NNN555BBBBdd.......
gy14  TTTTTTTTrrPPP11DDDaaa222SSS333WWW444NNN555BBBBdd.......
gy15  ggggggggrrPPP11DDDaaa222SSS333WWW444NNN555BBBBdd.......
gy16  ggggggggrrPPPHHHHHHHH222HHH333HHH444HHH555BBBBdd.......
gy17  ggggggggrrccc.............................ccccdd.......
gy18  ggggggggrrccc.............................ccccdd.......
gy19  ggggggggrrccc.............................cccceeeeeeeee
gy20  ggggggggrrccc.............................cccceeeeeeeee
gy21  ggggggggrrccc.............................cccc.........
```

(The slot letters mark all three slots of a row; in the game only bought machines are machines, the rest are lots. The aisle digits fill the whole aisle.)

Where it lands on the world (px): the forest is top-left (x 510 - 1920, y 200 - 905), the pile at about (1215, 1030), the debarker at (1535, 1190), the storage at about (2000, 960), the first
machine of row 1 at (2110, 1480), of row 2 at (2495, 1670), of row 3 at (2880, 1865), the loading yard at (3295, 2040), the delivery dock at (3520, 2150), the exit ramp at the
bottom right (x 3400 - 3700, y about 2400 - 2650). A 3 x 3 machine is 384 px wide on the 2048 canvas.

### Things that move

- **Logging truck**: enters at the top of the ingress road, stops at the landing (loads the trunks cut so far), drives down along the forest to gy 12 - 16, unloads onto the pile,
  leaves at the bottom-left. A new trip starts when it is gone (trip time, capacity = upgrades; more trucks are an upgrade too).
- **Delivery truck**: enters at the top of the delivery road, stops at gy 12 - 16 and loads (each piece is sold as it goes on), then drives down and out through the exit ramp.
- **Forklifts**: shuttle along their aisle (`gy` direction, across the flow) between the machines of the row before and the row after (carry N items per trip,
  speed and number = upgrades). They face two directions along each axis, so the sprite needs the back view and the front view; mirroring gives the other two.
- **Machines**: work in place while they have input and room for output (a log slides in at the left side and the product comes out at the right).
- **Lumberjacks**: idle (a "tap me" bounce), chopping, carrying the trunk to the landing, replanting.
