import { describe, expect, it } from 'vitest';
import { artKeys } from '../../test/art';
import { en } from '../../i18n/en';
import {
  BUTTONS, INGREDIENTS, MAX_LAYERS, TIERS, buttonsFor, canAdd, check, hasBakedLook, isAfterBake, layerTexture, layersOf,
  maxPieces, needsServing, stackRank, type Ingredient, type Pizza,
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

  it('every order fits on a pizza and on the buttons', () => {
    for (const p of all) {
      expect(layersOf(p).length, p.id).toBeLessThanOrEqual(MAX_LAYERS);
      expect(new Set([...p.base, ...p.toppings, 'sauce', 'cheese']).size, p.id).toBeLessThanOrEqual(BUTTONS);
    }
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

  it('allows oven ingredients before baking and the others after', () => {
    expect(canAdd('ham', [], false)).toBe(true);
    expect(canAdd('ham', [], true)).toBe(false);
    expect(canAdd('rocket', [], false)).toBe(false);
    expect(canAdd('rocket', [], true)).toBe(true);
  });

  it('limits peppers to three and the pizza to the layer limit', () => {
    expect(canAdd('feferoni', ['feferoni', 'feferoni'], false)).toBe(true);
    expect(canAdd('feferoni', ['feferoni', 'feferoni', 'feferoni'], false)).toBe(false);
    expect(canAdd('ham', Array<Ingredient>(MAX_LAYERS - 1).fill('ham'), false)).toBe(true);
    expect(canAdd('ham', Array<Ingredient>(MAX_LAYERS).fill('ham'), false)).toBe(false);
  });

  it('keeps the olive above the oven toppings, under what comes later', () => {
    expect(layersOf(test)).toEqual(['sauce', 'feferoni', 'feferoni', 'garlic', 'olives', 'rocket']);
    expect(stackRank('olives')).toBeGreaterThan(stackRank('tuna'));
  });

  it('waits for serving only when something goes on after baking', () => {
    expect(needsServing(test)).toBe(true);
    for (const p of all) expect(needsServing(p), p.id).toBe(p.toppings.some(isAfterBake));
    expect(needsServing(all.find((p) => p.id === 'karst')!)).toBe(true);
    expect(needsServing(all.find((p) => p.id === 'harlekin')!)).toBe(false);
  });

  it('offers nine buttons, in a fixed relative order, with everything the order needs', () => {
    for (const p of [...all, test]) {
      for (const random of [() => 0, () => 0.999, Math.random]) {
        const buttons = buttonsFor(p, random);
        expect(new Set(buttons).size).toBe(BUTTONS);
        expect(buttons).toEqual(INGREDIENTS.filter((k) => buttons.includes(k)));
        for (const k of ['sauce', 'cheese', ...p.toppings] as Ingredient[]) expect(buttons, p.id).toContain(k);
      }
    }
  });

  it('counts repeats, and mozzarella on a pizza without it is wrong', () => {
    const order: Ingredient[] = ['sauce', 'garlic', 'feferoni', 'olives', 'feferoni', 'rocket'];
    expect(check(order, test)).toBe(true);
    expect(check([...order, 'feferoni'], test)).toBe(false);
    expect(check(order.filter((k) => k !== 'feferoni'), test)).toBe(false);
    expect(check(['sauce', 'cheese', ...order.slice(1)], test)).toBe(false);
  });
});
