import { describe, expect, it } from 'vitest';
import { artKeys } from '../../../test/art';
import { en } from '../../../test/text';
import {
  INGREDIENTS, MAX_LAYERS, TIERS, canAdd, check, hasBakedLook, ingredientList, ingredientName, isAfterBake, layerTexture, layersOf,
  maxPieces, mistakes, ovenLook, payOf, priceOf, stackRank, type Ingredient, type Pizza,
} from './pizzaData';

const all = TIERS.flat();
/** Checks a pizza baked after its last oven ingredient. */
const served = (order: Ingredient[], p: Pizza): boolean =>
  check(order, p, order.length - [...order].reverse().findIndex((k) => !isAfterBake(k)));

describe('pizza data', () => {
  it('has three tiers and every pizza is named', () => {
    expect(TIERS).toHaveLength(3);
    for (const p of all) expect(`pizza.${p.id}` in en, p.id).toBe(true);
  });

  it('every ingredient has an icon and art for every look and count', () => {
    expect(artKeys.has('pizza-dough')).toBe(true);
    for (const k of INGREDIENTS) {
      expect(ingredientName(k) in en, k).toBe(true);
      expect(artKeys.has(`pizza-ico-${k}`), `pizza-ico-${k}`).toBe(true);
      for (let n = 1; n <= maxPieces(k); n++) {
        for (const look of ['fresh', ovenLook(k)] as const) {
          const key = layerTexture(k, look, n);
          expect(artKeys.has(key), key).toBe(true);
        }
      }
      // a baked drawing that no rule shows would be a missing entry in the rules
      expect(artKeys.has(`pizza-${k}-baked`), k).toBe(hasBakedLook(k));
      expect(artKeys.has(`pizza-${k}-burnt`), k).toBe(isAfterBake(k));
    }
  });

  it('every order fits on a pizza', () => {
    for (const p of all) expect(layersOf(p).length, p.id).toBeLessThanOrEqual(MAX_LAYERS);
  });

  it('pizza ids are unique, and later tiers need at least as many toppings', () => {
    expect(new Set(all.map((p) => p.id)).size).toBe(all.length);
    const most = TIERS.map((t) => Math.max(...t.map((p) => p.toppings.length)));
    expect(most[0]).toBeLessThanOrEqual(most[1]);
    expect(most[1]).toBeLessThanOrEqual(most[2]);
  });

  it('charges more for a pizza with more on it', () => {
    const price = (id: string) => priceOf(all.find((p) => p.id === id)!);
    expect(price('margherita')).toBe(8);
    expect(price('harlekin')).toBe(10);
    expect(price('spicy')).toBe(12);
  });

  it('pays two coins less after a look at the list', () => {
    const spicy = all.find((p) => p.id === 'spicy')!;
    const harlekin = all.find((p) => p.id === 'harlekin')!;
    expect(payOf(spicy, false)).toBe(12);
    expect(payOf(spicy, true)).toBe(10);
    expect(payOf(harlekin, true)).toBe(8);
  });

  it('layersOf shows the base, then the toppings', () => {
    const romana = all.find((p) => p.id === 'romana')!;
    expect(layersOf(romana)).toEqual(['sauce', 'cheese', 'ham']);
  });
});

describe('check', () => {
  const romana = all.find((p) => p.id === 'romana')!;
  const harlekin = all.find((p) => p.id === 'harlekin')!;

  it('accepts the exact pizza', () => expect(served(['sauce', 'cheese', 'ham'], romana)).toBe(true));
  it('accepts toppings in any order', () => {
    expect(served(['sauce', 'cheese', 'olives', 'frankfurter', 'ham', 'mushrooms'], harlekin)).toBe(true);
    expect(served(['sauce', 'cheese', 'mushrooms', 'ham', 'olives', 'frankfurter'], harlekin)).toBe(true);
  });
  it('needs sauce then cheese first', () => {
    expect(served(['cheese', 'sauce', 'ham'], romana)).toBe(false);
    expect(served(['ham', 'sauce', 'cheese'], romana)).toBe(false);
  });
  it('rejects missing, extra and wrong toppings', () => {
    expect(served(['sauce', 'cheese'], romana)).toBe(false);
    expect(served(['sauce', 'cheese', 'ham', 'ham'], romana)).toBe(false);
    expect(served(['sauce', 'cheese', 'ham', 'onion'], romana)).toBe(false);
    expect(served(['sauce', 'cheese', 'onion'], romana)).toBe(false);
    expect(served([], romana)).toBe(false);
  });
  it('does not mutate the order it was given', () => {
    const order: Ingredient[] = ['sauce', 'cheese', 'mushrooms', 'ham', 'olives', 'frankfurter'];
    const copy = [...order];
    served(order, harlekin);
    expect(order).toEqual(copy);
  });
  it('every pizza passes its own check', () => {
    for (const p of all) expect(served(layersOf(p), p), p.id).toBe(true);
  });
});

/** A pizza using all the rules: no mozzarella, a repeated topping, the olive and things added after baking. */
const test: Pizza = { id: 'margherita', base: ['sauce'], toppings: ['olives', 'feferoni', 'feferoni', 'rocket', 'garlic'] };

describe('rules', () => {
  it('knows what goes on after baking', () => {
    expect(INGREDIENTS.filter(isAfterBake).sort()).toEqual(['ajvar', 'horseradish', 'parmesan', 'prosciutto', 'rocket', 'sour-cream', 'tabasco', 'trieste-sauce']);
  });

  it('names textures by count and look', () => {
    expect(layerTexture('feferoni', 'fresh')).toBe('pizza-feferoni');
    expect(layerTexture('feferoni', 'baked', 3)).toBe('pizza-feferoni-3-baked');
    expect(layerTexture('ham', 'baked', 2)).toBe('pizza-ham-baked');
    expect(layerTexture('rocket', 'baked')).toBe('pizza-rocket');
    expect(layerTexture('rocket', ovenLook('rocket'))).toBe('pizza-rocket-burnt');
  });

  it('limits peppers to three and the pizza to the layer limit', () => {
    expect(canAdd('feferoni', ['feferoni', 'feferoni'])).toBe(true);
    expect(canAdd('feferoni', ['feferoni', 'feferoni', 'feferoni'])).toBe(false);
    expect(canAdd('ham', Array<Ingredient>(MAX_LAYERS - 1).fill('ham'))).toBe(true);
    expect(canAdd('ham', Array<Ingredient>(MAX_LAYERS).fill('ham'))).toBe(false);
  });

  it('keeps the olive above the oven toppings, under what comes later', () => {
    expect(layersOf(test)).toEqual(['sauce', 'feferoni', 'feferoni', 'garlic', 'olives', 'rocket']);
    expect(stackRank('olives')).toBeGreaterThan(stackRank('tuna'));
  });

  it('needs no tomato sauce on a pizza without it', () => {
    const beer = all.find((p) => p.id === 'beer')!;
    expect(beer.base).toEqual(['cheese']);
    expect(mistakes(layersOf(beer), beer, 4)).toEqual([]);
    expect(mistakes(['sauce', ...layersOf(beer)], beer, 5)).toEqual([{ kind: 'extra', k: 'sauce' }]);
  });

  it('lists each ingredient once, with its count', () => {
    expect(ingredientList(test)).toEqual([
      { k: 'sauce', n: 1 }, { k: 'feferoni', n: 2 }, { k: 'garlic', n: 1 }, { k: 'olives', n: 1 }, { k: 'rocket', n: 1 },
    ]);
  });

  it('fails an ingredient added in the wrong phase', () => {
    const order: Ingredient[] = ['sauce', 'garlic', 'feferoni', 'olives', 'feferoni', 'rocket'];
    expect(check(order, test, 5)).toBe(true);
    expect(check(order, test, 4)).toBe(false); // the second pepper stayed raw
    expect(check(order, test, 6)).toBe(false); // the rocket went into the oven
  });

  it('counts repeats, and mozzarella on a pizza without it is wrong', () => {
    const order: Ingredient[] = ['sauce', 'garlic', 'feferoni', 'olives', 'feferoni', 'rocket'];
    expect(served(order, test)).toBe(true);
    expect(served([...order, 'feferoni'], test)).toBe(false);
    expect(served(order.filter((k) => k !== 'feferoni'), test)).toBe(false);
    expect(served(['sauce', 'cheese', ...order.slice(1)], test)).toBe(false);
  });
});

describe('mistakes', () => {
  const right: Ingredient[] = ['sauce', 'garlic', 'feferoni', 'olives', 'feferoni', 'rocket'];

  it('finds nothing wrong with a right pizza', () => expect(mistakes(right, test, 5)).toEqual([]));

  it('names what is missing, with how many, and what is extra', () => {
    expect(mistakes(['sauce', 'cheese', 'garlic', 'olives', 'rocket'], test, 4)).toEqual([
      { kind: 'missing', k: 'feferoni', n: 2 }, { kind: 'extra', k: 'cheese' },
    ]);
    expect(mistakes([...right, 'feferoni'], test, 5)).toEqual([{ kind: 'extra', k: 'feferoni' }]);
  });

  it('tells which side of the oven each ingredient belongs on, once each', () => {
    expect(mistakes(right, test, 2)).toEqual([{ kind: 'raw', k: 'feferoni' }, { kind: 'raw', k: 'olives' }]);
    expect(mistakes(right, test, 6)).toEqual([{ kind: 'baked', k: 'rocket' }]);
  });

  it('wants the parmesan on after the rocket', () => {
    const prawn = all.find((p) => p.id === 'prawn')!;
    expect(mistakes(['sauce', 'cheese', 'prawns', 'rocket', 'parmesan'], prawn, 3)).toEqual([]);
    expect(mistakes(['sauce', 'cheese', 'prawns', 'parmesan', 'rocket'], prawn, 3)).toEqual([{ kind: 'order', first: 'rocket', then: 'parmesan' }]);
    expect(mistakes(['sauce', 'cheese', 'prawns', 'parmesan', 'rocket'], prawn, 4)).toEqual([{ kind: 'baked', k: 'parmesan' }]);
  });

  it('shows one pair for a base that went on too late', () => {
    const romana = all.find((p) => p.id === 'romana')!;
    expect(mistakes(['cheese', 'sauce', 'ham'], romana, 3)).toEqual([{ kind: 'order', first: 'sauce', then: 'cheese' }]);
    expect(mistakes(['sauce', 'ham', 'cheese'], romana, 3)).toEqual([{ kind: 'order', first: 'cheese', then: 'ham' }]);
  });
});
