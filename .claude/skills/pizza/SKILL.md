---
name: pizza
description: Use when adding or changing anything in the pizzeria (scene PizzaMaker, pizzaData.ts and the other pizza*.ts files, a new ingredient or pizza, pizza art, the counter layout, the order menu). Gives what to read, the approval loop for drawings and the files a new ingredient or pizza touches.
---

# Pizzeria

## Read (do not survey the rest of the repo)

1. `docs/minigames/pizzeria.md`: screen, rules, pay, where toppings lie, topping art.
2. `docs/art-style.md`: before drawing anything.
3. `TODO-pizzas.md`: menu pizzas not in the game and what each still needs.

## Add an ingredient

Art first, one ingredient at a time. Do not touch game code until it is approved.

1. Draw it in `docs/minigames/pizza-art-sample.py`: `ICONS[id]` (button), `LAYERS[id](baked)` (500x500 layer), a row in `GROUPS`.
   Many are already drafted there.
2. Show button, pizza while assembling and baked pizza (`python3 docs/minigames/pizza-art-sample.py <id>`, viewed through
   the `dev` server). Adjust until the person approves, then go on to the next one.
3. Export: add the id to `NEW_IDS` (after baking: also `AFTER` and `BURNT_MARKS`), run the script with `export`.
4. Rules in `pizzaData.ts`: `INGREDIENTS`, and `AFTER_BAKE` or `BAKED_LOOK`. Scattered pieces: `PER_DROP` in `pizzaScatter.ts`.
5. Place its tin (`pizzaLayout.ts`). **The counter may be full**: check, and agree on how to make room before building it.
6. Name: `ingredient.<camelCaseId>` in `en.ts` and `sl.ts` of `src/scenes/minigames/pizza/`.

## Add a pizza

1. A row of `TIERS` in `pizzaData.ts` with the recipe from the menu; `pizza.<id>` in `en.ts` and `sl.ts` of `src/scenes/minigames/pizza/`.
2. Look at it baked in the game: crowded toppings mean lower `PER_DROP` counts.
3. Move it from the missing list to "In the game" in `TODO-pizzas.md`.

## Done

`npm run build` and `npm test` pass, you made and served the pizza in the browser (`preview_start` `dev`, `?scene=PizzaMaker`; bake
before adding after-baking toppings), `pizzeria.md` matches the code, committed. New preferences from the review go into
`pizzeria.md` or `docs/art-style.md`.
