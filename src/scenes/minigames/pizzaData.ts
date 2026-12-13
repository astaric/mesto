/** Pizza ingredients, orders and rules. The pizzas are real ones from the Harlekin inn menu (see TODO-pizzas.md for those not added yet). Every ingredient has a 500x500 layer texture (`layerTexture`) that stacks on `pizza-dough`, and a button icon `pizza-ico-${k}`. */

/** In the order the buttons are shown in. */
export const INGREDIENTS = [
  'sauce', 'cheese', 'ham', 'mushrooms', 'olives', 'frankfurter', 'prosciutto', 'onion', 'tuna',
  'salami', 'sour-cream', 'ajvar', 'pancetta', 'sausage', 'garlic', 'feferoni', 'rocket', 'tomato',
  'artichoke', 'feta', 'tabasco', 'basil', 'parmesan', 'rosemary',
] as const;
export type Ingredient = typeof INGREDIENTS[number];
export type PizzaId = 'margherita' | 'romana' | 'mushroom' | 'fourSeasons' | 'tuna' | 'frankfurter' | 'karst' | 'harlekin'
  | 'hungarian' | 'farmer' | 'spicy' | 'feta' | 'rocket' | 'mediterranean';

export interface Pizza { id: PizzaId; base: Ingredient[]; toppings: Ingredient[] }

/** Added to the pizza after it comes out of the oven; everything else goes on before. */
const AFTER_BAKE: ReadonlySet<Ingredient> = new Set<Ingredient>(['sour-cream', 'ajvar', 'rocket', 'tabasco', 'prosciutto']);
/** These have a second drawing, `-baked`. Prosciutto goes on after baking, but the heat of the pizza darkens it. */
const BAKED_LOOK: ReadonlySet<Ingredient> = new Set<Ingredient>([
  'cheese', 'ham', 'mushrooms', 'olives', 'frankfurter', 'prosciutto', 'onion', 'tuna', 'salami', 'pancetta',
  'sausage', 'garlic', 'feferoni', 'tomato', 'artichoke', 'feta', 'basil', 'parmesan', 'rosemary',
]);
/** Ingredients where every tap adds one more piece, up to this many (a drawing for each count). */
const PIECES: Partial<Record<Ingredient, number>> = { feferoni: 3 };

/** The most taps one pizza takes, and the number of buttons a customer gets. */
export const MAX_LAYERS = 10;
export const BUTTONS = 9;

export const isAfterBake = (k: Ingredient): boolean => AFTER_BAKE.has(k);
export const hasBakedLook = (k: Ingredient): boolean => BAKED_LOOK.has(k);
/** How many taps of `k` make a difference to the drawing (1 for most). */
export const maxPieces = (k: Ingredient): number => PIECES[k] ?? 1;

/** The texture of an ingredient layer after `taps` taps, fresh or baked. */
export function layerTexture(k: Ingredient, baked: boolean, taps = 1): string {
  const n = Math.min(taps, maxPieces(k));
  return `pizza-${k}${n > 1 ? `-${n}` : ''}${baked && hasBakedLook(k) ? '-baked' : ''}`;
}

/** Layers are drawn from low to high rank, in tap order within a rank: the olive is never covered by another oven topping. */
export const stackRank = (k: Ingredient): number => (isAfterBake(k) ? 2 : k === 'olives' ? 1 : 0);

/** Whether a tap on `k` puts it on the pizza: oven things before baking, the others after, within the limits. */
export function canAdd(k: Ingredient, order: Ingredient[], baked: boolean): boolean {
  if (isAfterBake(k) !== baked || order.length >= MAX_LAYERS) return false;
  return !(k in PIECES) || order.filter((o) => o === k).length < maxPieces(k);
}

/** Sauce first, then cheese (the base of most pizzas); the toppings go on top in any order. */
const BASE: Ingredient[] = ['sauce', 'cheese'];
/** The display name is the translation `pizza.${id}`. */
const pizza = (id: PizzaId, ...toppings: Ingredient[]): Pizza => ({ id, base: BASE, toppings });
/** Without mozzarella: adding it makes the pizza wrong. */
const sauceOnly = (id: PizzaId, ...toppings: Ingredient[]): Pizza => ({ id, base: ['sauce'], toppings });

/** Easy -> hard: customer 1 gets a pizza from tier 0, customer 2 from tier 1, customer 3 from tier 2. */
export const TIERS: Pizza[][] = [
  [pizza('margherita'), pizza('romana', 'ham'), pizza('mushroom', 'mushrooms')],
  [pizza('fourSeasons', 'ham', 'mushrooms'), pizza('tuna', 'tuna', 'onion'), pizza('frankfurter', 'frankfurter', 'mushrooms', 'olives'),
    pizza('farmer', 'pancetta', 'onion', 'mushrooms', 'sausage'), sauceOnly('rocket', 'tomato', 'mushrooms', 'rocket', 'parmesan'),
    pizza('mediterranean', 'tomato', 'artichoke', 'feta', 'rosemary')],
  [pizza('karst', 'mushrooms', 'olives', 'prosciutto'), pizza('harlekin', 'ham', 'mushrooms', 'frankfurter', 'olives'),
    pizza('hungarian', 'ham', 'salami', 'mushrooms', 'sour-cream', 'ajvar'),
    pizza('spicy', 'salami', 'tabasco', 'mushrooms', 'feferoni', 'feferoni', 'feferoni', 'garlic'),
    sauceOnly('feta', 'basil', 'olives', 'garlic', 'artichoke', 'feta')],
];

/** The ingredients the customer's picture shows, bottom to top. A repeated one is listed once per tap. */
export const layersOf = (p: Pizza): Ingredient[] => [...p.base, ...p.toppings].sort((a, b) => stackRank(a) - stackRank(b));

/** Whether the pizza waits on the board after baking, for what goes on then. */
export const needsServing = (p: Pizza): boolean => p.toppings.some(isAfterBake);

/** The buttons for one order: sauce, cheese and what it needs, filled up with random others, in `INGREDIENTS` order. */
export function buttonsFor(p: Pizza, random: () => number = Math.random): Ingredient[] {
  const chosen = new Set<Ingredient>(['sauce', 'cheese', ...p.base, ...p.toppings]);
  const others = INGREDIENTS.filter((k) => !chosen.has(k));
  while (chosen.size < BUTTONS) chosen.add(others.splice(Math.floor(random() * others.length), 1)[0]);
  return INGREDIENTS.filter((k) => chosen.has(k));
}

/** Correct (the pizza is complete) = the pizza's base first, then exactly the toppings (any order, nothing missing or extra). */
export function check(order: Ingredient[], p: Pizza): boolean {
  if (order.length !== p.base.length + p.toppings.length) return false;
  if (!p.base.every((b, i) => order[i] === b)) return false;
  const rest = order.slice(p.base.length).sort();
  const want = [...p.toppings].sort();
  return rest.every((k, i) => k === want[i]);
}
