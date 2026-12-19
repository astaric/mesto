import { describe, expect, it } from 'vitest';
import { MAX_WIDTH, MIN_WIDTH, POTS, finished, newPot, shape } from './potteryLogic';

describe('pottery', () => {
  it('every pot can be shaped by dragging each slice to its width', () => {
    for (const target of POTS) {
      for (const w of target) { expect(w).toBeGreaterThanOrEqual(MIN_WIDTH); expect(w).toBeLessThanOrEqual(MAX_WIDTH); }
      const pot = newPot(target.length);
      target.forEach((w, i) => { for (let n = 0; n < 100; n++) shape(pot, target, i, w, 10); });
      expect(finished(pot)).toBe(true);
      expect(pot.widths).toEqual(target);
    }
  });

  it('a finished slice stays put', () => {
    const pot = newPot(POTS[0].length);
    for (let n = 0; n < 100; n++) shape(pot, POTS[0], 4, POTS[0][4], 10);
    shape(pot, POTS[0], 4, MIN_WIDTH, 100);
    expect(pot.widths[4]).toBe(POTS[0][4]);
  });
});
