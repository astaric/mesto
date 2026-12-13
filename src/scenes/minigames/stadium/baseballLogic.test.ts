import { describe, expect, it } from 'vitest';
import { CATCH_R, FIELD, GOOD_MS, RUN_SPEED, advance, caught, flightMs, judgeSwing, landing, pitchMs } from './baseballLogic';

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

  it('a ball is caught by a fielder close to where it comes down', () => {
    expect(caught({ x: 500, y: 900 }, { x: 500 + CATCH_R, y: 900 })).toBe(true);
    expect(caught({ x: 500, y: 900 }, { x: 501 + CATCH_R, y: 900 })).toBe(false);
  });

  it('every fly ball can be reached from anywhere on the field', () => {
    const far = Math.hypot(FIELD.x1 - FIELD.x0, FIELD.y1 - FIELD.y0);
    expect(landing(0, 0)).toEqual({ x: FIELD.x0, y: FIELD.y0 });
    expect((flightMs(10, 0) / 1000) * RUN_SPEED).toBeGreaterThan(far - CATCH_R);
  });
});
