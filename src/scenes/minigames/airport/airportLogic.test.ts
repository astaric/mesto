import { describe, expect, it } from 'vitest';
import { ISLAND_GOAL, SEA_THINGS, nextThing, ticketPrice } from './airportLogic';

describe('airport', () => {
  it('a ticket is 100 coins, 1000 with a pet', () => {
    expect(ticketPrice(false)).toBe(100);
    expect(ticketPrice(true)).toBe(1000);
  });

  it('the next sea thing is never the previous one and always a known one', () => {
    for (const prev of [null, ...SEA_THINGS]) {
      for (const r of [0, 0.3, 0.99]) {
        const n = nextThing(prev, r);
        expect(SEA_THINGS).toContain(n);
        expect(n).not.toBe(prev);
      }
    }
    expect(ISLAND_GOAL).toBeGreaterThan(0);
  });
});
