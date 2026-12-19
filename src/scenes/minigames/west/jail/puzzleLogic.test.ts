import { describe, expect, it } from 'vitest';
import {
  PATTERN_ROUNDS, PIPE_SIDE, SCALE_ROUNDS, WEIGHTS, ends, flow, load, newPatterns, newPicture, newPipes, newTargets, pictureDone, rotate, swap,
  CARD_FACES, DISCS, JUG_TARGETS, MAZE_SIDE, cross, emptyJug, fillJug, isMirror, mirrored, move, newClocks, newDeck, newDrawings, newMaze,
  newOdds, newOrders, newPegs, newRiver, newSums, newTallies, newTunes, pour, riverDone, scramble, towerDone, walk,
  type Jugs, type Pegs, type River,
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

/** Can `goal` be reached from `start` by the steps of `next`? */
function reachable<T>(start: T, next: (s: T) => (T | null)[], goal: (s: T) => boolean): boolean {
  const seen = new Set([JSON.stringify(start)]);
  const queue = [start];
  while (queue.length) {
    const s = queue.shift()!;
    if (goal(s)) return true;
    for (const n of next(s)) {
      if (n === null || seen.has(JSON.stringify(n))) continue;
      seen.add(JSON.stringify(n));
      queue.push(n);
    }
  }
  return false;
}

describe('questions', () => {
  it('always have their right answer among different choices', () => {
    for (const seed of SEEDS) {
      for (const q of [...newTallies(seeded(seed)), ...newSums(seeded(seed))]) expect(new Set(q.choices).size).toBe(4);
      for (const q of newTallies(seeded(seed))) expect(q.choices[q.answer]).toBe(q.cells.filter((c) => c === q.ask).length);
      for (const q of newSums(seeded(seed))) expect(q.choices[q.answer]).toBe(Function(`return ${q.text.replace('= ?', '').replace('−', '-')}`)());
      for (const c of newClocks(seeded(seed))) {
        expect(new Set(c.times).size).toBe(4);
        expect(c.times[c.answer]).toBe(`${c.hour}:${String(c.minute).padStart(2, '0')}`);
      }
      for (const o of newOdds(seeded(seed))) expect(o.cells.filter((c) => c === o.cells[o.answer])).toHaveLength(1);
      for (const numbers of newOrders(seeded(seed))) expect(new Set(numbers).size).toBe(numbers.length);
      for (const tune of newTunes(seeded(seed))) expect(tune.every((c) => c >= 0 && c < 4)).toBe(true);
    }
  });
});

describe('games', () => {
  it('the cards are all pairs', () => {
    const deck = newDeck(seeded(3));
    CARD_FACES.forEach((_, i) => expect(deck.filter((c) => c === i)).toHaveLength(2));
  });

  it('every square of the maze can be walked to', () => {
    for (const seed of SEEDS) {
      const maze = newMaze(seeded(seed));
      for (let goal = 0; goal < MAZE_SIDE ** 2; goal++) {
        expect(reachable(0, (i) => [0, 1, 2, 3].map((side) => walk(maze, i, side)), (i) => i === goal)).toBe(true);
      }
    }
  });

  it('a drawing is matched by its mirror image only', () => {
    for (const left of newDrawings(seeded(5))) {
      expect(isMirror(left, new Set(left.map(mirrored)))).toBe(true);
      expect(isMirror(left, new Set(left.map(mirrored).slice(1)))).toBe(false);
    }
  });

  it('a scrambled word keeps its letters and is never spelled already', () => {
    for (const r of [0, 0.5, 0.999]) {
      const letters = scramble('KLJUČ', () => r);
      expect([...letters].sort()).toEqual([...'KLJUČ'].sort());
      expect(letters.join('')).not.toBe('KLJUČ');
    }
  });

  it('the jugs can measure what is asked', () => {
    const next = (j: Jugs): Jugs[] => ([0, 1] as const).flatMap((i) => [fillJug(j, i), emptyJug(j, i), pour(j, i)]);
    for (const target of JUG_TARGETS) expect(reachable<Jugs>([0, 0], next, (j) => j.includes(target))).toBe(true);
    expect(pour([5, 1], 0)).toEqual([3, 3]);
  });

  it('the tower can be moved, never a bigger disc on a smaller one', () => {
    expect(move(move(newPegs(), 0, 2)!, 0, 2)).toBeNull();
    const next = (p: Pegs): (Pegs | null)[] => [0, 1, 2].flatMap((a) => [0, 1, 2].map((b) => move(p, a, b)));
    expect(newPegs()[0]).toHaveLength(DISCS);
    expect(reachable(newPegs(), next, towerDone)).toBe(true);
  });

  it('everyone can cross the river, and nobody is left to be eaten', () => {
    expect(cross(newRiver(), -1)).toBeNull();
    expect(cross(newRiver(), 0)).toBeNull();
    expect(reachable<River>(newRiver(), (r) => [-1, 0, 1, 2].map((who) => cross(r, who)), riverDone)).toBe(true);
  });
});
