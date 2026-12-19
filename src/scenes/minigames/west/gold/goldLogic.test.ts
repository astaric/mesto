import { describe, expect, it } from 'vitest';
import { CLAW, DIG, LANES, SCOOPS, SHAKE, clawFinds, digStep, moveLane, newDig, nextItem, reachableGold, sandLeft } from './goldLogic';

const seq = (step: number) => { let n = 0; return () => { n = (n + step) % 1; return n; }; };

describe('gold', () => {
  it('there is always enough gold to dig to', () => {
    for (const step of [0.37, 0.61, 0.13, 0.917, 0]) {
      const cells = newDig(seq(step));
      expect(cells).toHaveLength(DIG.cols * DIG.rows);
      expect(reachableGold(cells)).toBeGreaterThanOrEqual(DIG.goal);
      expect(cells.slice(0, DIG.cols).every((c) => c === 'empty')).toBe(true);
    }
  });

  it('digging stops at the edges', () => {
    expect(digStep(0, -1, 0)).toBeNull();
    expect(digStep(0, 0, -1)).toBeNull();
    expect(digStep(DIG.cols - 1, 1, 0)).toBeNull();
    expect(digStep(0, 0, 1)).toBe(DIG.cols);
  });

  it('the cart stays on the rails', () => {
    expect(moveLane(0, -1)).toBe(0);
    expect(moveLane(LANES - 1, 1)).toBe(LANES - 1);
    expect(moveLane(1, -200)).toBe(0);
    expect(nextItem(() => 0.999)).toEqual({ lane: LANES - 1, gold: true });
  });

  it('shaking washes the sand away, over three scoops', () => {
    expect(SCOOPS).toHaveLength(3);
    expect(sandLeft(0)).toBe(1);
    expect(sandLeft(SHAKE * 2)).toBe(0);
  });

  it('the claw has all its gold at different angles within its swing', () => {
    const finds = clawFinds(seq(0.29));
    expect(finds.filter((f) => f.gold)).toHaveLength(CLAW.gold);
    expect(new Set(finds.map((f) => f.angle)).size).toBe(finds.length);
    for (const f of finds) { expect(Math.abs(f.angle)).toBeLessThan(CLAW.swing); expect(f.length).toBeLessThan(CLAW.maxLength); }
  });
});
