# Idle sawmill (`IdleMill`, working name "idle game")

An experimental minigame, in the game as city stage `idle` (door on the country road), code in `src/scenes/minigames/idle/`. Keep these docs in step with the code. Read this file, then only the one your task needs:

| Doc | Read it when you change |
|---|---|
| [idle-layout.md](idle-layout.md) | where things stand, the grid, cameras, routes' geometry |
| [idle-rules.md](idle-rules.md) | logic, forklifts, trucks, dialogs, upgrades, prices, save |
| [idle-art.md](idle-art.md) | how pieces, vehicles and machines are drawn and animated |
| [idle-plan.md](idle-plan.md) | what is done and what is next |

An idle (incremental) game about a sawmill, drawn in **isometric projection**. The factory works by itself; the player spends the coins it earns
on making each part faster **and on buying more machines**, and at the start taps to do the first jobs by hand. The factory is
bigger than the screen: the player scrolls (drags) to look around.

## The chain

```
forest ─(logging truck)─▶ trunk pile ─F1─▶ debarker ─F2─▶ (STORAGE ─F2─▶) ROW 1: saws 1 ─auto─▶ [ROW 2: saws 2] ─auto─▶ [ROW 3: planers] ─out forklift─▶ loading yard ─(delivery truck)─▶ coins
 workers    ingress road   courtyard       bark off     waiting       trunk → square log      log → 4 planks         plank → planed plank     (only the last built row)    pallets          exit road
 cut trees                                              for a saw     (cant)                  (optional)             (optional)
```

The flow runs **left to right across the screen** (the `+gx` direction of the map, down-right on screen), from the forest in the top-left to the
exit ramp in the bottom-right. **Every machine stands turned along the flow**: a log goes in at its left side and comes out at its right side (a belt runs
through it). A **row** is a vertical stack (along `gy`, across the flow) of up to 3 machines of one kind; between the rows are the **aisles** where the forklifts
drive up and down, each aisle serving all machines of the row before it and the row after it.

1. **Forest** (top left). Several plots, each with a tree and a lumberjack. A cut tree becomes a trunk on the **landing** (a stack by the ingress road).
   At first the player **taps an idle lumberjack** to make him cut the tree down, or plant a new one; a **supervisor** upgrade does the
   tapping automatically. More plots / faster chopping / regrowth are upgrades.
2. **Logging truck** drives down the ingress road, takes the trunks from the landing, stops by the courtyard and **unloads onto the trunk pile** (the entrance).
3. **Forklift F1** carries trunks from the pile to the **debarker** (bark is scraped off, a bark heap grows beside it). The debarker is a single machine (speed upgrades only, for now). The line starts at the
   **screen-left end** (high `gy`) of the factory: pile, debarker and the first machine of every row are in line. **A machine holds one piece**: F1 can only put a trunk on it when it is empty (it waits with the
   trunk while the debarker works, and while a finished peeled trunk still lies on it).
4. The finished peeled trunk **stays on the debarker** until **forklift F2** takes it. F2 is a buffer on wheels: it gathers peeled trunks on its forks up to its capacity and puts one on every empty saw the moment there is one; with full forks it puts one in the **storage** (north of the line, beside the aisle F2), where peeled trunks wait for a
   free saw (capacity is an upgrade, later). F2 also feeds the saw from the storage. The saw (**row 1, saws 1**) cuts a trunk into a **square log** (the trade calls it a *cant*: a trunk sawn square on all sides;
   "beam" is the child's word); the square log **stays on the saw** until the **output forklift** takes it, so the next trunk cannot go on the saw before that.
5. **Row 2 (optional), the saws 2**: a finished saw 1 **hands its square log to a free saw 2 by itself** (no forklift, no tap; with no free saw 2 it keeps the log, and so cannot take a new trunk, until one is free). A saw 2 cuts a log into **4 rough planks**
   (sawdust beside the saws), each worth half a log.
6. **Row 3 (optional), the planers**: a finished saw 2 hands its planks to the free planers **by itself, one plank at a time** (it keeps the rest until a planer is free). A planer smooths a rough-sawn plank on all sides and makes it even,
   giving a **planed plank** (worth twice a rough plank, so a log's four planks are worth four logs).
7. The **output forklift** (the one forklift of the three that works for the yard) carries the product of **the last built row only** to the **loading yard** next to the delivery road, where the **delivery truck** is loaded. The rows before it pass their work on by themselves.
8. Every piece is **sold the moment it is loaded onto the delivery truck**: coins go into the shared wallet (`earn()` in `core/profile.ts`). The truck then drives off down the **exit road**.

**Rows 2 and 3 are optional, and every stage's product can be sold as it is.** Without row 2 the loading yard gets the square logs; with row 2 but without row 3 it gets the
rough planks; with all three it gets planed planks. **The earlier in the chain the product, the lower the price** (square log < rough plank < planed plank), so the
extra rows are a way to earn more per tree, not a requirement. The forklifts of the last built row simply carry on over the empty floor of the rows that are not built
(the first machine of every row stands at the screen-left end, so the way to the yard is a straight drive along `gx` at `gy` 13 - 15). A row can only be built after
the row before it (planers need rough planks, saws 2 need square logs). Row 1 is part of the game from the start.

Words used in the game: *square logs* (`idle.stock.logs`, Slovene "tramovi"; trade term: cant), *rough planks* (`idle.stock.planks`, "surove deske"; trade term: rough-sawn planks),
*planed planks* (`idle.stock.planed`, "zglajene"), *planer* (`idle.zone.row3`, "skobeljnik"; also called a thicknesser), *storage* (`idle.zone.storage`, "zaloga").

Decisions already made:

- **Two trucks**, not one: the logging truck brings trunks and leaves, the delivery truck loads and leaves. Nothing waits for the other.
  **Two separate roads**: the ingress road (left, along the forest) and the delivery road + exit ramp (right, leaving at the bottom-right). Both are one way,
  so each truck needs one facing.
- **Upgrades by tapping the thing** (lumberjack, supervisor, truck, forklift, machine, debarker, storage): a bubble shows its level and the price of the next one.
  The bottom bar only shows stock counters, it is not an upgrade list.
- **Up to 3 machines in each row**, bought one by one, **each more expensive than the one before**. An unbought slot is an **empty lot** (a plain light tile, no sign). When the lot can be bought, a **green plus with its price** appears on it, and tapping it buys a machine (level 1, empty);
  before that the lot stays plain and a tap does nothing. See "Rows of machines" below for what opens a lot. Slots are numbered in the order they are bought, **from the screen-left end of the row**: the leftmost first (in line with the
  debarker and the storage), then the middle one, then the right one (`SLOT_GY` = 13, 9, 5). The first machine of row 2 and row 3 unlocks that row (and its price
  is the price of building it). Every machine has **its own level** (tap it: a small dialog with its level and the price of the next one); a built machine shows its level above it.
- **The factory is an open-sided shed**: floor, a back wall and a chimney on the far side, **no roof over the machines**, open toward the courtyard and the yard.
  A closed building would hide the machines in isometric view.
- **Forest is part of the game** (workers, tapping, supervisor), not scenery.
- **Scrolling camera**: the world is about 2.4 screens wide and 2.6 viewports tall. Drag to pan (a drag only starts after a small movement, so a tap still taps),
  clamped to the world. An overview button toggles a zoomed-out view of everything (about 0.42x).

### Tapping

Tap a lumberjack that is idle = chop / replant. Tap a machine, the debarker, the storage, a forklift, a truck or the supervisor = upgrade bubble (level, effect, price in the
usual `priceTag` style; `pay()` takes the coins or shakes the wallet). Tap an empty lot = buy a machine there. A "!" over a part means the next upgrade is affordable.

## Open questions

- Plank counts, prices, upgrade cost curves, how many levels per part, the exact price growth of the 2nd and 3rd machine in a row, the price of unlocking rows 2 and 3.
- Can the debarker also be multiplied later (there is free floor around it)?
- Whether the supervisor is one upgrade or levels (faster tapping, then also replanting). Levels beyond 10 for the cutter, and levels for the planter.
- What the stars are (the stage needs `starsEarned`): milestones such as first sale, row 2 built, row 3 built, all 9 machines bought, N coins earned.
- Saving the line itself (stock, tree states): not done, only the upgrades are saved.
- The door's icon (it reuses `mill-icon` for now) and its building on the country road.
- Performance: 21 trees (and 21 stumps) are separate Graphics now; a bigger forest may need them as sprites or one render texture.
- Art: every sprite is an SVG in `src/art/` (isometric), rasterised at 1.5x. List to draw: ground tiles (grass, paved, road), trees (2-3 stages),
  lumberjack, supervisor, trunk, peeled trunk, square log, rough plank, planed plank, pallet, logging truck, delivery truck, forklift (front/back), debarker, saw 1, saw 2, planer,
  storage area (a heap of peeled trunks), an empty lot with a "for sale" sign, shed wall + chimney, heaps (bark, sawdust, wood shavings), signs.
