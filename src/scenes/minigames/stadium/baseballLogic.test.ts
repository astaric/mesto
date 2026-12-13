import { describe, expect, it } from 'vitest';
import { GOOD_MS, advance, judgeSwing, pitchMs } from './baseballLogic';

describe('baseball', () => {
  it('the closer to the plate, the better the hit', () => {
    expect(judgeSwing(0)).toBe('homerun');
    expect(judgeSwing(-120)).toBe('hit');
    expect(judgeSwing(GOOD_MS + 1)).toBe('strike');
    expect(judgeSwing(-600)).toBe('strike');
  });

  it('runners move on a hit and come home on a home run', () => {
    expect(advance([false, false, false], 'hit')).toEqual({ bases: [true, false, false], runs: 0 });
    expect(advance([true, true, true], 'hit')).toEqual({ bases: [true, true, true], runs: 1 });
    expect(advance([true, false, true], 'homerun')).toEqual({ bases: [false, false, false], runs: 3 });
  });

  it('pitches get faster but stay hittable', () => {
    expect(pitchMs(3, 0)).toBeLessThan(pitchMs(0, 0));
    expect(pitchMs(100, 0)).toBeGreaterThanOrEqual(850);
  });
});
