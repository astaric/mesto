import { describe, expect, it } from 'vitest';
import {
  CATCH_R, FIELD, GOOD_MS, RUN_SPEED, STARTS, advance, caught, flightMs, judgeSwing, landing, lineUp,
  pitchMs,
} from './baseballLogic';
import { CLUBS, ROOKIE } from './leagueData';

describe('baseball', () => {
  it('the closer to the plate, the better the hit', () => {
    expect(judgeSwing(0)).toBe('homerun');
    expect(judgeSwing(-120)).toBe('hit');
    expect(judgeSwing(GOOD_MS + 1)).toBe('strike');
    expect(judgeSwing(GOOD_MS + 1, 1.4)).toBe('hit');
  });

  it('runners move on a hit and come home on a home run', () => {
    expect(advance([false, false, false], 'hit')).toEqual({ bases: [true, false, false], runs: 0 });
    expect(advance([true, true, true], 'hit')).toEqual({ bases: [true, true, true], runs: 1 });
    expect(advance([true, false, true], 'homerun')).toEqual({ bases: [false, false, false], runs: 3 });
  });

  it('every club of the league is faster than the one before', () => {
    for (let level = 2; level <= CLUBS.length; level++) {
      expect(pitchMs(level, 0)).toBeLessThan(pitchMs(level - 1, 0));
      expect(flightMs(level, 0)).toBeLessThan(flightMs(level - 1, 0));
    }
  });

  it('a big player catches further away', () => {
    expect(caught({ x: 500, y: 900 }, { x: 500 + CATCH_R, y: 900 })).toBe(true);
    expect(caught({ x: 500, y: 900 }, { x: 501 + CATCH_R, y: 900 })).toBe(false);
    expect(caught({ x: 500, y: 900 }, { x: 501 + CATCH_R, y: 900 }, 68)).toBe(true);
  });

  it('the three rookies can reach any ball of the best club', () => {
    for (const rx of [0, 0.25, 0.5, 0.75, 1]) {
      for (const ry of [0, 0.5, 1]) {
        const ball = landing(rx, ry);
        const far = Math.min(...STARTS.map(s => Math.hypot(s.x - ball.x, s.y - ball.y)));
        expect((flightMs(CLUBS.length, 0) / 1000) * RUN_SPEED).toBeGreaterThan(far - CATCH_R);
      }
    }
    expect(landing(0, 0)).toEqual({ x: FIELD.x0, y: FIELD.y0 });
  });

  it('bought players join the line-up, the dearest first', () => {
    expect(lineUp([])).toEqual([ROOKIE, ROOKIE, ROOKIE]);
    expect(lineUp(['mouse', 'king']).map(p => p.id)).toEqual(['king', 'mouse', undefined]);
    expect(lineUp(['mouse', 'bull', 'king', 'giant'])).toHaveLength(3);
  });
});
