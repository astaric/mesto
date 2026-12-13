# Pizzeria: implementation plan for the new ingredients

Status (2026-12-13): art agreed for the 11 ingredients, nothing in the game has changed yet. Confirmed by the user: ship 15 ingredients and 6 new pizzas; the gameplay changes below; the feta crumbles. Also confirmed: prosciutto goes on after baking, and ham, mushrooms, olives, frankfurter, onion and tuna get baked looks. No counting for existing ingredients.

Still open, before implementing:

1. ~~Tabasco, basil, parmesan and rosemary~~ reviewed and agreed.
2. Existing toppings. Agreed: the baked looks of ham, mushrooms, frankfurter and tuna (`OVEN_LOOKS` in the script), and mozzarella as it is. Being reviewed: one whole olive in the centre and loose onion rings (`REDRAWN`, both replace today's drawings), and prosciutto darkening from the pizza's heat after it is added.

## Where the agreed designs are

All drawings are code in [`pizza-art-sample.py`](pizza-art-sample.py). Nothing is in `src/art` yet.

```bash
python3 docs/minigames/pizza-art-sample.py          # every ingredient and menu pizza -> pizza-art-sample.html
python3 docs/minigames/pizza-art-sample.py feta     # one ingredient, large -> pizza-art-one.html
```

(Both HTML files are git-ignored. To view them in the browser pane, start the `dev` server and open `/docs/minigames/pizza-art-sample.html`.)

In the script, per ingredient id: the button is `ICONS[id]`, the pizza layer is `LAYERS[id](baked)` (500×500), the shape of one piece is a function of the same name. `AFTER` lists what is added after baking.

| Id | Agreed |
|---|---|
| `salami` | button: stick and cut face the same width (`salami_icon`) |
| `sour-cream` | cup button in packaging colours; one smaller pile on the left half, after baking |
| `ajvar` | jar button; one pile on the right half, after baking |
| `pancetta` | 7 rashers |
| `sausage` | button: two identical joined halves (`sausage_icon`) |
| `garlic` | as first drawn; button is the existing `src/art/garlic.svg` |
| `feferoni` | thin wrinkled pepper; one per tap, places in `PEPPER_PLACES`, layer from `hot_peppers(baked, taps)` |
| `rocket` | long leaves, after baking |
| `tomato` | 5 larger slices |
| `artichoke` | 5 quartered hearts, light and mostly one colour |
| `feta` | 7 bigger crumbles, button stays three cubes (crumbles were the last change asked for, not confirmed afterwards) |
| `tabasco` | bottle button; long splashes across the whole pizza, after baking (confirmed) |
| `basil` | sprig button of three long, cupped leaves; 5 of the same leaf on the pizza, before baking |
| `parmesan` | wedge button; an even coat of small shavings, baked into extra brown spots on the cheese |
| `rosemary` | bunch-of-sprigs button; single needles strewn over the pizza |
| `sauce` (existing) | new button: bowl with a ladle, `sauce_icon()`, replaces `pizza-ico-sauce.svg` |

The other ingredients in the script (including tabasco, basil, parmesan and rosemary) are unreviewed first drafts. The user reviews one ingredient at a time, shown large, and says what to change.

## Pizzas this unlocks

The 11 ingredients alone complete only Ogrska and Kmečka. Four more complete four more pizzas and give every one of the 11 a use:

| Extra ingredient | Unlocks |
|---|---|
| tabasco | Pikantna (salami, tabasco, mushrooms, feferoni ×3, garlic) |
| basil | Feta (basil, olives, garlic, artichoke, feta; no mozzarella) |
| parmesan | Rukola (tomato, mushrooms, rocket, parmesan; no mozzarella) |
| rosemary | Mediteranska (tomato, artichoke, feta, rosemary) |

Review those four first, then ship 15 ingredients and 6 new pizzas. Calzone (folded shape) is left for later.

## Gameplay changes

1. **Added after baking** (sour cream, ajvar, rocket, prosciutto, tabasco; so Kraška has a second step).
   - Before baking, their buttons only go *boing*. After baking, the oven ingredients do.
   - A pizza with none of them is judged right out of the oven, as today.
   - A pizza with some waits on the board with a **Serve!** button; the child adds them and taps it. It is judged then.
2. **One per tap** (feferoni): each tap adds one pepper in a new place, at most 3. Pikantna needs 3; the order picture shows 3.
3. **Buttons per customer:** 9, as today: sauce, mozzarella, what the order needs, and random others to fill up. They keep a fixed order so a child finds them again.
4. **Pizzas without mozzarella:** the order picture shows it; tapping mozzarella makes the pizza wrong, as any extra does.
5. **Layer limit:** 8 → 10 (Pikantna has 9).

6. **The one olive** sits in the centre, drawn above the other toppings that went into the oven, whatever the tap order, so it is never covered.
7. **Prosciutto** lands fresh and pink, then darkens over about a second from the pizza's heat.

## Customers

| Customer | Pizzas |
|---|---|
| 1 (easy) | Margerita, Romana, Gobova |
| 2 | Štirje letni časi, Pica s tuno, Hrenovka, Kmečka, Mediteranska, Rukola |
| 3 | Kraška, Harlekin, Ogrska, Pikantna, Feta |

## Steps

Each is one commit with build and tests passing.

1. **Art:** the sample script writes the approved drawings to `src/art`: `pizza-<id>.svg`, `pizza-<id>-baked.svg` where the oven changes it (including ham, mushrooms, olives, frankfurter, onion, tuna), `pizza-feferoni-2.svg`, `-3.svg`, `pizza-ico-<id>.svg`, and the new `pizza-ico-sauce.svg`.
2. **Rules** (`pizzaData.ts`, with tests): ingredients, which go after baking, per-pizza base, repeat limits, which 9 buttons to show, when a pizza is complete.
3. **Scene** (`PizzaMaker.ts`): button subset, the two phases and Serve!, repeated feferoni, baked textures for every ingredient that has one.
4. **Pizzas and text:** `TIERS`, names in `en.ts` and `sl.ts`, `pizzeria.md`, `TODO-pizzas.md`.
5. **Check in the browser:** play each new pizza, one wrong order, and a Slovene and English pass.

Saves and payout do not change.
