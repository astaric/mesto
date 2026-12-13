# Pizzeria: implementation plan for the new ingredients

Art is drafted and reviewed in `pizza-art-sample.py`: salami, sour cream, ajvar, pancetta, sausage, garlic, feferoni, rocket, fresh tomato, artichoke, feta, and a new tomato sauce button.

## Pizzas this unlocks

The 11 ingredients alone complete only Ogrska and Kmečka. Four more complete four more pizzas and give every one of the 11 a use:

| Extra ingredient | Unlocks |
|---|---|
| tabasco | Pikantna (salami, tabasco, mushrooms, feferoni ×3, garlic) |
| basil | Feta (basil, olives, garlic, artichoke, feta; no mozzarella) |
| parmesan | Rukola (tomato, mushrooms, rocket, parmesan; no mozzarella) |
| rosemary | Mediteranska (tomato, artichoke, feta, rosemary) |

Proposed: review those four first, then ship 15 ingredients and 6 new pizzas. Calzone (folded shape) is left for later.

## Gameplay changes

1. **Added after baking** (sour cream, ajvar, rocket).
   - Before baking, their buttons only go *boing*. After baking, the oven ingredients do.
   - A pizza with none of them is judged right out of the oven, as today.
   - A pizza with some waits on the board with a **Serve!** button; the child adds them and taps it. It is judged then.
2. **One per tap** (feferoni): each tap adds one pepper in a new place, at most 3. Pikantna needs 3; the order picture shows 3.
3. **Buttons per customer:** 9, as today: sauce, mozzarella, what the order needs, and random others to fill up. They keep a fixed order so a child finds them again.
4. **Pizzas without mozzarella:** the order picture shows it; tapping mozzarella makes the pizza wrong, as any extra does.
5. **Layer limit:** 8 → 10 (Pikantna has 9).

## Customers

| Customer | Pizzas |
|---|---|
| 1 (easy) | Margerita, Romana, Gobova |
| 2 | Štirje letni časi, Pica s tuno, Hrenovka, Kmečka, Mediteranska, Rukola |
| 3 | Kraška, Harlekin, Ogrska, Pikantna, Feta |

## Steps

Each is one commit with build and tests passing.

1. **Art:** the sample script writes the approved drawings to `src/art`: `pizza-<id>.svg`, `pizza-<id>-baked.svg` where the oven changes it, `pizza-feferoni-2.svg`, `-3.svg`, `pizza-ico-<id>.svg`, and the new `pizza-ico-sauce.svg`.
2. **Rules** (`pizzaData.ts`, with tests): ingredients, which go after baking, per-pizza base, repeat limits, which 9 buttons to show, when a pizza is complete.
3. **Scene** (`PizzaMaker.ts`): button subset, the two phases and Serve!, repeated feferoni, baked textures for every ingredient that has one.
4. **Pizzas and text:** `TIERS`, names in `en.ts` and `sl.ts`, `pizzeria.md`, `TODO-pizzas.md`.
5. **Check in the browser:** play each new pizza, one wrong order, and a Slovene and English pass.

Saves and payout do not change.
