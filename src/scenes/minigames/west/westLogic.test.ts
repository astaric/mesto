import { describe, expect, it } from 'vitest';
import { FIELD, MINE, NUGGETS, ROCK_HITS, WELLS, heat, hideOil, lockOpens, newMine, nextGuard } from './westLogic';

const seq = () => { let n = 0; return () => { n = (n + 0.37) % 1; return n; }; };

describe('wild west', () => {
  it('the mine hides exactly the nuggets to be found', () => {
    for (const rand of [() => 0, () => 0.999, seq()]) {
      const mine = newMine(rand);
      expect(mine).toHaveLength(MINE.cols * MINE.rows);
      expect(mine.filter((r) => r.gold)).toHaveLength(NUGGETS);
      for (const r of mine) { expect(r.hits).toBeGreaterThanOrEqual(2); expect(r.hits).toBeLessThanOrEqual(ROCK_HITS); }
    }
  });

  it('oil is in different places, and a dry hole says how close it is', () => {
    const wells = hideOil(seq());
    expect(new Set(wells).size).toBe(WELLS);
    for (const w of wells) expect(w).toBeLessThan(FIELD.cols * FIELD.rows);
    expect(heat(0, [1])).toBe('hot');
    expect(heat(0, [2])).toBe('warm');
    expect(heat(0, [4])).toBe('cold');
    expect(heat(0, [4, FIELD.cols])).toBe('hot');
  });

  it('the safe opens near the top of the dial only, whichever way the angle is written', () => {
    for (const a of [0, 20, -20, 340, 720]) expect(lockOpens(a), String(a)).toBe(true);
    for (const a of [40, 180, -90]) expect(lockOpens(a), String(a)).toBe(false);
  });

  it('the guard always stirs before waking', () => {
    expect(nextGuard('asleep')).toBe('stirring');
    expect(nextGuard('stirring')).toBe('awake');
    expect(nextGuard('awake')).toBe('asleep');
  });
});
