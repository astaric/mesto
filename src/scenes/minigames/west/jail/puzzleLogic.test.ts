import { describe, expect, it } from 'vitest';
import {
  PATTERN_ROUNDS, PIPE_SIDE, SCALE_ROUNDS, WEIGHTS, ends, flow, load, newPatterns, newPicture, newPipes, newTargets, pictureDone, rotate, swap,
} from './puzzleLogic';

/** A repeatable stand-in for Math.random. */
const seeded = (seed: number) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);

describe('pattern', () => {
  it('the answer carries the repeat on', () => {
    for (const seed of SEEDS) {
      const rounds = newPatterns(seeded(seed));
      expect(rounds).toHaveLength(PATTERN_ROUNDS);
      rounds.forEach(({ shown, answer }, r) => {
        const period = r === 0 ? 2 : 3;
        expect([...shown, answer][shown.length]).toBe(shown[shown.length - period]);
        expect(shown.length).toBeGreaterThanOrEqual(period * 2);
      });
    }
  });
});

describe('picture', () => {
  it('starts torn and is mended by swapping', () => {
    for (const r of [0, 0.5, 0.999]) expect(pictureDone(newPicture(() => r))).toBe(false);
    let pieces = newPicture(seeded(7));
    pieces.forEach((_, i) => { pieces = swap(pieces, i, pieces.indexOf(i)); });
    expect(pictureDone(pieces)).toBe(true);
  });
});

describe('pipes', () => {
  it('never start solved and can be solved', () => {
    for (const seed of SEEDS) {
      const pipes = newPipes(seeded(seed));
      expect(flow(pipes).out).toBe(false);
      // go along the water, trying every turn of each pipe it reaches
      const solvable = (grid: typeof pipes, i: number, from: number, seen: number[]): boolean => {
        for (let turn = 0, g = grid; turn < 4; turn++, g = rotate(g, i)) {
          const [a, b] = ends(g[i]);
          if (a !== from && b !== from) continue;
          const to = a === from ? b : a;
          const row = Math.floor(i / PIPE_SIDE) + (to === 2 ? 1 : to === 0 ? -1 : 0);
          const col = (i % PIPE_SIDE) + (to === 1 ? 1 : to === 3 ? -1 : 0);
          if (row === PIPE_SIDE - 1 && col === PIPE_SIDE) { expect(flow(g).out).toBe(true); return true; }
          const next = row * PIPE_SIDE + col;
          if (row < 0 || row >= PIPE_SIDE || col < 0 || col >= PIPE_SIDE || seen.includes(next)) continue;
          if (solvable(g, next, (to + 2) % 4, [...seen, next])) return true;
        }
        return false;
      };
      expect(solvable(pipes, 0, 3, [0])).toBe(true);
    }
  });
});

describe('scales', () => {
  it('every target can be made of the weights', () => {
    const sums = Array.from({ length: 1 << WEIGHTS.length }, (_, mask) => load(WEIGHTS.map((_, i) => !!(mask & (1 << i)))));
    for (const seed of SEEDS) {
      const targets = newTargets(seeded(seed));
      expect(targets).toHaveLength(SCALE_ROUNDS);
      for (const t of targets) expect(sums).toContain(t);
    }
  });
});
