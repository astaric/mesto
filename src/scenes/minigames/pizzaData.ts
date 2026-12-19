/** Pizza ingredients, orders and rules. The pizzas are real ones from the Harlekin inn menu (see TODO-pizzas.md for those not added yet). Every ingredient has a 500x500 layer texture (`layerTexture`) that stacks on `pizza-dough`, and an icon `pizza-ico-${k}`. */

/** In the order the tins stand in, by kind: each group is side by side on the counter (`pizzaLayout.ts`). */
export const INGREDIENTS = [
  'sauce', 'cheese', 'feta',                                                                     // base and cheese
  'ham', 'frankfurter', 'salami', 'pancetta', 'sausage', 'pork-neck', 'chicken',                 // meat
  'mushrooms', 'porcini', 'onion', 'garlic', 'tomato', 'artichoke', 'asparagus', 'olives', 'capers', // vegetables
  'tuna', 'prawns', 'anchovies', 'mussels',                                                      // from the sea
  'basil', 'rosemary', 'egg',                                                                    // herbs and egg
  'feferoni', 'chilli',                                                                          // hot
  'prosciutto', 'parmesan', 'sour-cream', 'ajvar', 'tabasco', 'rocket', 'horseradish', 'trieste-sauce', // after baking
] as const;
export type Ingredient = typeof INGREDIENTS[number];
export type PizzaId = 'margherita' | 'romana' | 'mushroom' | 'fourSeasons' | 'tuna' | 'frankfurter' | 'karst' | 'harlekin'
  | 'hungarian' | 'farmer' | 'spicy' | 'feta' | 'rocket' | 'mediterranean' | 'beer' | 'ribnica' | 'stAnne' | 'prawn' | 'sailor'
  | 'light' | 'ember' | 'forester' | 'peak' | 'seafood';

export interface Pizza { id: PizzaId; base: Ingredient[]; toppings: Ingredient[] }

/** Added to the pizza after it comes out of the oven; everything else goes on before. */
const AFTER_BAKE: ReadonlySet<Ingredient> = new Set<Ingredient>(['sour-cream', 'ajvar', 'rocket', 'tabasco', 'prosciutto', 'parmesan', 'horseradish', 'trieste-sauce']);
/** These have a second drawing, `-baked`. Prosciutto goes on after baking, but the heat of the pizza darkens it. */
const BAKED_LOOK: ReadonlySet<Ingredient> = new Set<Ingredient>([
  'cheese', 'ham', 'mushrooms', 'olives', 'frankfurter', 'prosciutto', 'onion', 'tuna', 'salami', 'pancetta',
  'sausage', 'garlic', 'feferoni', 'tomato', 'artichoke', 'feta', 'basil', 'rosemary', 'pork-neck', 'porcini',
  'chicken', 'prawns', 'anchovies', 'egg', 'chilli', 'asparagus', 'capers', 'mussels',
]);
/** Ingredients where every tap adds one more piece, up to this many (a drawing for each count). */
const PIECES: Partial<Record<Ingredient, number>> = { feferoni: 3 };

/** The most taps one pizza takes. */
export const MAX_LAYERS = 11;

export const isAfterBake = (k: Ingredient): boolean => AFTER_BAKE.has(k);
export const hasBakedLook = (k: Ingredient): boolean => BAKED_LOOK.has(k);
/** How many taps of `k` make a difference to the drawing (1 for most). */
export const maxPieces = (k: Ingredient): number => PIECES[k] ?? 1;

/** How a layer looks: as it comes from the tin, after the oven's heat, or charred because the oven was no place for it. */
export type Look = 'fresh' | 'baked' | 'burnt';
/** What the oven does to what is on the pizza: an after-baking ingredient burns, the rest bakes. */
export const ovenLook = (k: Ingredient): Look => (isAfterBake(k) ? 'burnt' : 'baked');

/** The texture of an ingredient layer after `taps` taps. Only after-baking ingredients have a burnt drawing. */
export function layerTexture(k: Ingredient, look: Look, taps = 1): string {
  const n = Math.min(taps, maxPieces(k));
  const suffix = look === 'burnt' ? '-burnt' : look === 'baked' && hasBakedLook(k) ? '-baked' : '';
  return `pizza-${k}${n > 1 ? `-${n}` : ''}${suffix}`;
}

/** Layers are drawn from low to high rank, in tap order within a rank: the olive is never covered by another oven topping. */
export const stackRank = (k: Ingredient): number => (isAfterBake(k) ? 2 : k === 'olives' ? 1 : 0);

/** Whether one more `k` fits on the pizza (any ingredient can go on before or after baking). */
export function canAdd(k: Ingredient, order: Ingredient[]): boolean {
  if (order.length >= MAX_LAYERS) return false;
  return !(k in PIECES) || order.filter((o) => o === k).length < maxPieces(k);
}

/** Sauce first, then cheese (the base of most pizzas); the toppings go on top in any order. */
const BASE: Ingredient[] = ['sauce', 'cheese'];
/** The display name is the translation `pizza.${id}`. */
const pizza = (id: PizzaId, ...toppings: Ingredient[]): Pizza => ({ id, base: BASE, toppings });
/** Without mozzarella: adding it makes the pizza wrong. */
const sauceOnly = (id: PizzaId, ...toppings: Ingredient[]): Pizza => ({ id, base: ['sauce'], toppings });
/** Without tomato sauce. */
const cheeseOnly = (id: PizzaId, ...toppings: Ingredient[]): Pizza => ({ id, base: ['cheese'], toppings });

/** Easy -> hard, which is the order the menu shows them in; customers order at random. */
export const TIERS: Pizza[][] = [
  [pizza('margherita'), pizza('romana', 'ham'), pizza('mushroom', 'mushrooms')],
  [pizza('fourSeasons', 'ham', 'mushrooms'), pizza('tuna', 'tuna', 'onion'), pizza('frankfurter', 'frankfurter', 'mushrooms', 'olives'),
    pizza('farmer', 'pancetta', 'onion', 'mushrooms', 'sausage'), sauceOnly('rocket', 'tomato', 'mushrooms', 'rocket', 'parmesan'),
    pizza('mediterranean', 'tomato', 'artichoke', 'feta', 'rosemary'),
    pizza('sailor', 'anchovies', 'garlic'), pizza('prawn', 'prawns', 'rocket', 'parmesan'),
    pizza('ribnica', 'pork-neck', 'tomato', 'porcini', 'basil'), pizza('light', 'asparagus', 'capers', 'olives')],
  [pizza('karst', 'mushrooms', 'olives', 'prosciutto'), pizza('harlekin', 'ham', 'mushrooms', 'frankfurter', 'olives'),
    pizza('hungarian', 'ham', 'salami', 'mushrooms', 'sour-cream', 'ajvar'),
    pizza('spicy', 'salami', 'tabasco', 'mushrooms', 'feferoni', 'feferoni', 'feferoni', 'garlic'),
    sauceOnly('feta', 'basil', 'olives', 'garlic', 'artichoke', 'feta'),
    cheeseOnly('beer', 'pancetta', 'pork-neck', 'prosciutto', 'salami'),
    pizza('stAnne', 'chicken', 'rocket', 'sour-cream', 'parmesan'),
    pizza('ember', 'chilli', 'pork-neck', 'feferoni', 'egg', 'ajvar'),
    pizza('forester', 'pork-neck', 'salami', 'porcini', 'egg', 'horseradish'),
    pizza('seafood', 'mussels', 'prawns', 'olives', 'trieste-sauce'),
    pizza('peak', 'ham', 'salami', 'mushrooms', 'frankfurter', 'feferoni', 'prosciutto', 'ajvar', 'sour-cream', 'trieste-sauce')],
];

/** The ingredients the customer's picture shows, bottom to top. A repeated one is listed once per tap. */
export const layersOf = (p: Pizza): Ingredient[] => [...p.base, ...p.toppings].sort((a, b) => stackRank(a) - stackRank(b));

/** Coins the guest pays for the pizza: the more goes on it, the more (8 for the plainest: 7, and a coin for every two pieces). */
export const priceOf = (p: Pizza): number => 7 + Math.ceil((p.base.length + p.toppings.length) / 2);
/** How much less a pizza pays if the list of ingredients was looked up for its order. */
export const PEEK_FEE = 2;
export const payOf = (p: Pizza, peeked: boolean): number => priceOf(p) - (peeked ? PEEK_FEE : 0);

/** The translation key of an ingredient's name (keys cannot have hyphens). */
type CamelCase<S extends string> = S extends `${infer A}-${infer B}` ? `${A}${Capitalize<CamelCase<B>>}` : S;
export const ingredientName = (k: Ingredient): `ingredient.${CamelCase<Ingredient>}` =>
  `ingredient.${k.replace(/-(.)/g, (_, c: string) => c.toUpperCase()) as CamelCase<Ingredient>}`;

/** What the order ticket lists: each ingredient of the pizza once, with how many pieces of it. */
export function ingredientList(p: Pizza): { k: Ingredient; n: number }[] {
  const all = layersOf(p);
  return [...new Set(all)].map((k) => ({ k, n: all.filter((o) => o === k).length }));
}

/** One thing wrong with a served pizza. */
export type Mistake =
  | { kind: 'missing'; k: Ingredient; n: number }
  | { kind: 'extra'; k: Ingredient }
  | { kind: 'raw'; k: Ingredient }        // an oven ingredient added after baking
  | { kind: 'baked'; k: Ingredient }      // an after-baking ingredient that went into the oven
  | { kind: 'order'; first: Ingredient; then: Ingredient };

/** Everything wrong with the pizza, none if it is right: the pizza's base first, then exactly the toppings (any order).
 *  `inOven` is how many of the pieces were on it when it was baked: each must be an oven ingredient, and what came later an after-baking one. */
export function mistakes(order: Ingredient[], p: Pizza, inOven: number): Mistake[] {
  const want = [...p.base, ...p.toppings];
  const count = (list: Ingredient[], k: Ingredient): number => list.filter((o) => o === k).length;
  const missing: Mistake[] = [...new Set(want)].flatMap((k) => {
    const n = count(want, k) - count(order, k);
    return n > 0 ? [{ kind: 'missing', k, n }] : [];
  });
  const extra: Mistake[] = [...new Set(order)].filter((k) => count(order, k) > count(want, k)).map((k) => ({ kind: 'extra', k }));
  // Timing and order only matter for what the pizza should have: an extra is already wrong as it is.
  const phase = new Map<Ingredient, Mistake>();
  order.forEach((k, i) => {
    if (want.includes(k) && count(order, k) <= count(want, k) && isAfterBake(k) !== i >= inOven) phase.set(k, { kind: isAfterBake(k) ? 'baked' : 'raw', k });
  });
  return [...missing, ...extra, ...phase.values(), ...misplacedBase(order, p), ...misplacedParmesan(order, p, inOven)];
}

/** What delivering a wrong pizza costs, and throwing one in the bin. */
export const WRONG_FEE = 3;
export const BIN_FEE = 1;

/** The first base ingredient that something which belongs above it got under. */
function misplacedBase(order: Ingredient[], p: Pizza): Mistake[] {
  for (const [rank, first] of p.base.entries()) {
    const at = order.indexOf(first);
    const then = order.slice(0, Math.max(at, 0)).find((k) => p.base.indexOf(k) > rank || p.toppings.includes(k));
    if (then) return [{ kind: 'order', first, then }];
  }
  return [];
}

/** Where a pizza has both, the parmesan is shaved over the rocket, so it goes on after it. Only asked once both are
 *  on after baking: in the oven is a mistake of its own. */
function misplacedParmesan(order: Ingredient[], p: Pizza, inOven: number): Mistake[] {
  if (!p.toppings.includes('rocket') || !p.toppings.includes('parmesan')) return [];
  const parmesan = order.indexOf('parmesan'), rocket = order.indexOf('rocket');
  return parmesan >= inOven && rocket > parmesan ? [{ kind: 'order', first: 'rocket', then: 'parmesan' }] : [];
}

export const check = (order: Ingredient[], p: Pizza, inOven: number): boolean => mistakes(order, p, inOven).length === 0;
