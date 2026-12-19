import { describe, expect, it } from 'vitest';
import { HEAT, HITS, SEGMENTS, forged, heatUp, newBlade, strike } from './forgeLogic';

describe('forge', () => {
  it('cold iron does not move, heat runs out, and enough blows make a sword', () => {
    const b = newBlade();
    expect(strike(b, 0)).toBe('cold');
    heatUp(b);
    let heats = 1;
    for (let i = 0; i < SEGMENTS; i++) {
      for (let n = 0; n < HITS; n++) {
        if (b.heat === 0) { heatUp(b); heats++; }
        expect(strike(b, i)).toBe('hit');
      }
      expect(strike(b, i)).toBe('done');
    }
    expect(forged(b)).toBe(true);
    expect(heats).toBe(Math.ceil((SEGMENTS * HITS) / HEAT));
  });
});
