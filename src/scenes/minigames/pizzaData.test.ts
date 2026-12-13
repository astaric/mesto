import { describe, expect, it } from 'vitest';
import { artKeys } from '../../test/art';
import { en } from '../../i18n/en';
import {
  INGREDIENTS, MAX_LAYERS, TIERS, canAdd, check, hasBakedLook, ingredientList, ingredientName, isAfterBake, layerTexture, layersOf,
  maxPieces, stackRank, type Ingredient, type Pizza,
} from './pizzaData';

const all = TIERS.flat();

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
        for (const baked of [false, true]) {
          const key = layerTexture(k, baked, n);
          expect(artKeys.has(key), key).toBe(true);
        }
      }
      // a baked drawing that no rule shows would be a missing entry in the rules
      expect(artKeys.has(`pizza-${k}-baked`), k).toBe(hasBakedLook(k));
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

  it('layersOf shows the base, then the toppings', () => {
    const romana = all.find((p) => p.id === 'romana')!;
    expect(layersOf(romana)).toEqual(['sauce', 'cheese', 'ham']);
  });
});

describe('check', () => {
  const romana = all.find((p) => p.id === 'romana')!;
  const harlekin = all.find((p) => p.id === 'harlekin')!;

  it('accepts the exact pizza', () => expect(check(['sauce', 'cheese', 'ham'], romana)).toBe(true));
  it('accepts toppings in any order', () => {
    expect(check(['sauce', 'cheese', 'olives', 'frankfurter', 'ham', 'mushrooms'], harlekin)).toBe(true);
    expect(check(['sauce', 'cheese', 'mushrooms', 'ham', 'olives', 'frankfurter'], harlekin)).toBe(true);
  });
  it('needs sauce then cheese first', () => {
    expect(check(['cheese', 'sauce', 'ham'], romana)).toBe(false);
    expect(check(['ham', 'sauce', 'cheese'], romana)).toBe(false);
  });
  it('rejects missing, extra and wrong toppings', () => {
    expect(check(['sauce', 'cheese'], romana)).toBe(false);
    expect(check(['sauce', 'cheese', 'ham', 'ham'], romana)).toBe(false);
    expect(check(['sauce', 'cheese', 'ham', 'onion'], romana)).toBe(false);
    expect(check(['sauce', 'cheese', 'onion'], romana)).toBe(false);
    expect(check([], romana)).toBe(false);
  });
  it('does not mutate the order it was given', () => {
    const order: Ingredient[] = ['sauce', 'cheese', 'mushrooms', 'ham', 'olives', 'frankfurter'];
    const copy = [...order];
    check(order, harlekin);
    expect(order).toEqual(copy);
  });
  it('every pizza passes its own check', () => {
    for (const p of all) expect(check(layersOf(p), p), p.id).toBe(true);
  });
});

/** A pizza using all the rules: no mozzarella, a repeated topping, the olive and things added after baking. */
const test: Pizza = { id: 'margherita', base: ['sauce'], toppings: ['olives', 'feferoni', 'feferoni', 'rocket', 'garlic'] };

describe('rules', () => {
  it('knows what goes on after baking', () => {
    expect(INGREDIENTS.filter(isAfterBake).sort()).toEqual(['ajvar', 'prosciutto', 'rocket', 'sour-cream', 'tabasco']);
  });

  it('names textures by count and look', () => {
    expect(layerTexture('feferoni', false)).toBe('pizza-feferoni');
    expect(layerTexture('feferoni', true, 3)).toBe('pizza-feferoni-3-baked');
    expect(layerTexture('ham', true, 2)).toBe('pizza-ham-baked');
    expect(layerTexture('rocket', true)).toBe('pizza-rocket');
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

  it('lists each ingredient once, with its count', () => {
    expect(ingredientList(test)).toEqual([
      { k: 'sauce', n: 1 }, { k: 'feferoni', n: 2 }, { k: 'garlic', n: 1 }, { k: 'olives', n: 1 }, { k: 'rocket', n: 1 },
    ]);
  });

  it('fails an oven ingredient added after baking', () => {
    const order: Ingredient[] = ['sauce', 'garlic', 'feferoni', 'olives', 'feferoni', 'rocket'];
    expect(check(order, test, 5)).toBe(true);
    expect(check(order, test, 4)).toBe(false); // the second pepper stayed raw
    expect(check(order, test, 6)).toBe(true); // an after-baking one may also go in the oven
  });

  it('counts repeats, and mozzarella on a pizza without it is wrong', () => {
    const order: Ingredient[] = ['sauce', 'garlic', 'feferoni', 'olives', 'feferoni', 'rocket'];
    expect(check(order, test)).toBe(true);
    expect(check([...order, 'feferoni'], test)).toBe(false);
    expect(check(order.filter((k) => k !== 'feferoni'), test)).toBe(false);
    expect(check(['sauce', 'cheese', ...order.slice(1)], test)).toBe(false);
  });
});
