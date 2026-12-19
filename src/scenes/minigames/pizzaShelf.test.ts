import { beforeEach, describe, expect, it } from 'vitest';
import { INGREDIENTS } from './pizzaData';
import { TINS } from './pizzaLayout';
import { loadArrangement, saveArrangement, swapPlaces } from './pizzaShelf';

describe('pizza shelf arrangement', () => {
  beforeEach(() => localStorage.clear());

  it('starts as the standard layout', () => {
    expect(loadArrangement()).toEqual(TINS.map((t) => t.k));
  });

  it('swaps two places and remembers it', () => {
    const a = loadArrangement();
    const [x, y] = [a[0], a[5]];
    expect(swapPlaces(a, 0, 5)).toBe(true);
    saveArrangement(a);
    const b = loadArrangement();
    expect(b[0]).toBe(y);
    expect(b[5]).toBe(x);
    expect([...b].sort()).toEqual([...INGREDIENTS].sort());
  });

  it('changes nothing for the same place or a place that does not exist', () => {
    const a = loadArrangement();
    expect(swapPlaces(a, 2, 2)).toBe(false);
    expect(swapPlaces(a, 2, 999)).toBe(false);
    expect(a).toEqual(TINS.map((t) => t.k));
  });

  it('ignores a save that is not a permutation of the ingredients', () => {
    saveArrangement([...INGREDIENTS.slice(1), INGREDIENTS[1]]);
    expect(loadArrangement()).toEqual(TINS.map((t) => t.k));
    localStorage.setItem('pizza-shelf', '"junk"');
    expect(loadArrangement()).toEqual(TINS.map((t) => t.k));
  });
});
