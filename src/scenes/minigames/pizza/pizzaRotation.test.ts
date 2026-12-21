import { beforeEach, describe, expect, it } from 'vitest';
import { TIERS, type PizzaId } from './pizzaData';
import { loadRotation, randomPizza, saveRotation, toggle } from './pizzaRotation';

const all = TIERS.flat().map((p) => p.id);

describe('pizza rotation', () => {
  beforeEach(() => localStorage.clear());

  it('has every pizza until some are unticked, and remembers that', () => {
    expect([...loadRotation()]).toEqual(all);
    const on = loadRotation();
    expect(toggle(on, 'margherita')).toBe(true);
    saveRotation(on);
    expect(loadRotation().has('margherita')).toBe(false);
    expect(loadRotation().size).toBe(all.length - 1);
  });

  it('keeps the last one ticked', () => {
    const on = new Set<PizzaId>(['tuna']);
    expect(toggle(on, 'tuna')).toBe(false);
    expect([...on]).toEqual(['tuna']);
  });

  it('orders any ticked pizza, and only those', () => {
    const on = new Set<PizzaId>(['margherita', 'spicy']);
    expect([0, 0.49, 0.5, 0.99].map((r) => randomPizza(on, () => r).id)).toEqual(['margherita', 'margherita', 'spicy', 'spicy']);
  });
});
