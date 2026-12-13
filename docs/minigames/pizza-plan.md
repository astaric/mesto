# Pizzeria: implementation plan for the new ingredients

Status (2026-12-13): design finished, **ready to implement**. Nothing in the game or `src/art` has changed yet. The user agreed the scope (15 new ingredients, 6 new pizzas), the gameplay rules and the art; do not reopen them. The last redraws (one olive, onion rings, darker prosciutto) were shown and the user moved on to implementation without asking for changes.

## The art

All drawings are code in [`pizza-art-sample.py`](pizza-art-sample.py).

```bash
python3 docs/minigames/pizza-art-sample.py          # every ingredient and menu pizza -> pizza-art-sample.html
python3 docs/minigames/pizza-art-sample.py basil    # one ingredient, large -> pizza-art-one.html
```

(Both HTML files are git-ignored. To view them in the browser pane, start the `dev` server and open `/docs/minigames/pizza-art-sample.html`.)

In the script: `ICONS[id]` is the button, `LAYERS[id](baked)` the 500×500 pizza layer of a new ingredient, `AFTER` what is added after baking, `OVEN_LOOKS` + `baked_art(id)` the baked looks of existing toppings, `REDRAWN[id](baked)` the existing toppings with a new drawing. The script also holds unreviewed drafts of other ingredients: **export only the ids listed here**.

### New ingredients

| Id | Button | On the pizza | Oven |
|---|---|---|---|
| `salami` | stick and cut face | slices | changes |
| `sour-cream` | cup | one pile, left half | after baking |
| `ajvar` | jar | one pile, right half | after baking |
| `pancetta` | as drawn | 7 rashers | changes |
| `sausage` | two joined halves | as drawn | changes |
| `garlic` | existing `src/art/garlic.svg` | as drawn | changes |
| `feferoni` | as drawn | thin wrinkled pepper, one per tap, at most 3 | changes |
| `rocket` | as drawn | long leaves | after baking |
| `tomato` | as drawn | 5 slices | changes |
| `artichoke` | as drawn | 5 quartered hearts | changes |
| `feta` | three cubes | 7 crumbles | changes |
| `tabasco` | bottle | long splashes across the whole pizza | after baking |
| `basil` | sprig of three cupped leaves | 5 of the same leaf | changes |
| `parmesan` | wedge | even coat of small shavings | melts into extra brown spots |
| `rosemary` | bunch of sprigs | single needles | changes |

### Existing ingredients

| Id | Change |
|---|---|
| `sauce` | new button only: bowl with a ladle, `sauce_icon()` |
| `cheese` | none |
| `ham`, `mushrooms`, `frankfurter`, `tuna` | gain a baked look (`baked_art`) |
| `olives` | **replaced** raw and baked: one whole olive in the centre (`REDRAWN`); button unchanged |
| `onion` | **replaced** raw and baked: loose rings (`REDRAWN`); button unchanged |
| `prosciutto` | now added after baking; fresh drawing unchanged, plus a darker one (`baked_art`) |

## Art export

Give the script an export mode that writes to `src/art`, for the ids above only:

- `pizza-<id>.svg` and `pizza-ico-<id>.svg` for each new ingredient, and `pizza-ico-sauce.svg`.
- `pizza-<id>-baked.svg` wherever the oven changes it (new: all marked "changes" or "melts"; existing: ham, mushrooms, frankfurter, tuna, olives, onion).
- After-baking new ingredients need one layer only: write `LAYERS[id](True)` as `pizza-<id>.svg`.
- `pizza-olives.svg` and `pizza-onion.svg` are overwritten with `REDRAWN[id](False)`.
- `pizza-prosciutto-baked.svg`; `pizza-prosciutto.svg` stays.
- Hot peppers are cumulative textures, `hot_peppers(baked, taps)`: `pizza-feferoni`, `-2`, `-3`, each with `-baked`.

## New pizzas

| Id | Slovene name | Base | Toppings | Customer |
|---|---|---|---|---|
| `hungarian` | Ogrska | sauce, cheese | ham, salami, mushrooms, sour cream, ajvar | 3 |
| `farmer` | Kmečka | sauce, cheese | pancetta, onion, mushrooms, sausage | 2 |
| `spicy` | Pikantna | sauce, cheese | salami, tabasco, mushrooms, feferoni ×3, garlic | 3 |
| `feta` | Feta | sauce | basil, olives, garlic, artichoke, feta | 3 |
| `rocket` | Rukola | sauce | tomato, mushrooms, rocket, parmesan | 2 |
| `mediterranean` | Mediteranska | sauce, cheese | tomato, artichoke, feta, rosemary | 2 |

The eight existing pizzas keep their customer and recipe. Calzone (folded shape) is left for later.

## Gameplay rules

1. **Added after baking:** sour cream, ajvar, rocket, tabasco, prosciutto.
   - Before baking their buttons only go *boing*. After baking, the oven ingredients do.
   - A pizza that needs none of them is judged right out of the oven, as today.
   - A pizza that needs some waits on the board with a **Serve!** button; the child adds them and taps it. It is judged then. Kraška is one of these (prosciutto).
2. **One per tap (feferoni):** each tap adds one pepper in a new place, at most 3. Pikantna needs exactly 3, and the order picture shows 3.
3. **9 buttons per customer:** sauce, mozzarella, what the order needs, random others to fill up, always in the same relative order.
4. **Pizzas without mozzarella:** the order picture shows it; adding mozzarella makes the pizza wrong, as any extra does.
5. **Layer limit:** 8 → 10 (Pikantna has 9).
6. **The olive** is drawn above the other oven toppings whatever the tap order, so it is never covered.
7. **Prosciutto** lands fresh and pink, then darkens over about a second from the pizza's heat. The order picture shows it dark.

Saves and payout do not change.

## Steps

Each is one commit with `npm run build` and `npm test` passing.

1. **Art:** export mode in the script, then run it.
2. **Rules** (`pizzaData.ts`, with tests): ingredients, which go after baking, which have a baked texture, per-pizza base, repeat limits, which 9 buttons to show, when a pizza is complete. Extend the data test so every texture key, including `-baked`, `-2`, `-3` and icons, is a file in `src/art` (`src/test/art.ts`).
3. **Scene** (`PizzaMaker.ts`): button subset, the two phases and Serve!, repeated feferoni, baked textures for every ingredient that has one (today only cheese is swapped), olive order, prosciutto darkening.
4. **Pizzas and text:** `TIERS`, `pizza.<id>` and the Serve! button in `en.ts` and `sl.ts`, `pizzeria.md`, `TODO-pizzas.md` (repo root).
5. **Check in the browser:** play each new pizza and Kraška, one wrong order, and a Slovene and English pass.
