// The one-puzzle rooms of the jail: a pattern to carry on, a torn picture, water pipes and a pair of scales. No Phaser in here.

export type PuzzleKind = 'pattern' | 'picture' | 'pipes' | 'scales';

const pick = (n: number, rand: () => number): number => Math.floor(rand() * n);
const shuffled = <T>(items: readonly T[], rand: () => number): T[] => {
  const pool = [...items];
  return items.map(() => pool.splice(pick(pool.length, rand), 1)[0]);
};

// ---------- what comes next ----------

export const SYMBOLS = ['⭐', '🌙', '🍎', '🐟'] as const;
/** How each round repeats: AB, then ABC, then AAB. */
const UNITS = [[0, 1], [0, 1, 2], [0, 0, 1]];
export const PATTERN_ROUNDS = UNITS.length;
/** `shown` is what is on the board (indices into SYMBOLS), `answer` what comes after it. */
export interface Pattern { shown: number[]; answer: number }

export function newPatterns(rand: () => number): Pattern[] {
  return UNITS.map((unit) => {
    const symbols = shuffled(SYMBOLS.map((_, i) => i), rand);
    // two whole repeats and a bit of the next, so the rule can be seen
    const length = unit.length * 2 + pick(unit.length, rand);
    const at = (i: number): number => symbols[unit[i % unit.length]];
    return { shown: Array.from({ length }, (_, i) => at(i)), answer: at(length) };
  });
}

// ---------- the torn picture ----------

export const PICTURE_SIDE = 3;
/** `pieces[place]` is the piece lying there; solved when every piece is at its own place. Never starts solved. */
export function newPicture(rand: () => number): number[] {
  const all = Array.from({ length: PICTURE_SIDE ** 2 }, (_, i) => i);
  const pieces = shuffled(all, rand);
  return pictureDone(pieces) ? [...all.slice(1), 0] : pieces;
}
export const pictureDone = (pieces: readonly number[]): boolean => pieces.every((p, i) => p === i);
export function swap(pieces: readonly number[], a: number, b: number): number[] {
  const next = [...pieces];
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}

// ---------- the pipes ----------

export const PIPE_SIDE = 4;
/** Sides of a square: 0 up, 1 right, 2 down, 3 left. A straight pipe joins two opposite sides, a bend two neighbouring ones. */
export interface Pipe { bend: boolean; turn: number }
export const ends = (p: Pipe): [number, number] => [p.turn % 4, (p.turn + (p.bend ? 1 : 2)) % 4];
/** A tap turns a pipe a quarter to the right. */
export const rotate = (pipes: readonly Pipe[], i: number): Pipe[] => pipes.map((p, k) => (k === i ? { ...p, turn: (p.turn + 1) % 4 } : p));

/** The squares the water fills: in from the left of the top left one, as far as the pipes join. `out`: it left through the right of the
 *  bottom right one. */
export function flow(pipes: readonly Pipe[]): { wet: number[]; out: boolean } {
  const wet: number[] = [];
  let [row, col, from] = [0, 0, 3];
  while (row >= 0 && row < PIPE_SIDE && col >= 0 && col < PIPE_SIDE) {
    const i = row * PIPE_SIDE + col;
    const [a, b] = ends(pipes[i]);
    if (wet.includes(i) || (a !== from && b !== from)) return { wet, out: false };
    wet.push(i);
    const to = a === from ? b : a;
    row += to === 2 ? 1 : to === 0 ? -1 : 0;
    col += to === 1 ? 1 : to === 3 ? -1 : 0;
    from = (to + 2) % 4;
  }
  return { wet, out: row === PIPE_SIDE - 1 && col === PIPE_SIDE };
}

/** A way from the top left to the bottom right is laid first (going right or down), the other squares get any pipe, then all are
 *  turned at random: so it can always be solved, and never starts solved. */
export function newPipes(rand: () => number): Pipe[] {
  const pipes: Pipe[] = Array.from({ length: PIPE_SIDE ** 2 }, () => ({ bend: rand() < 0.5, turn: pick(4, rand) }));
  let [row, col, from] = [0, 0, 3];
  while (col < PIPE_SIDE) {
    const down = row < PIPE_SIDE - 1 && (col === PIPE_SIDE - 1 || rand() < 0.5);
    const to = down ? 2 : 1;
    pipes[row * PIPE_SIDE + col].bend = (to + 2) % 4 !== from;
    if (down) row++; else col++;
    from = (to + 2) % 4;
  }
  // the first pipe turned so that it does not take the water: never solved from the start
  while (ends(pipes[0]).includes(3)) pipes[0].turn = (pipes[0].turn + 1) % 4;
  return pipes;
}

// ---------- the scales ----------

export const WEIGHTS = [1, 2, 3, 5, 8] as const;
export const SCALE_ROUNDS = 3;
/** What to weigh in each round: the sum of two, three and three or four of the weights, so it can always be matched. */
export function newTargets(rand: () => number): number[] {
  return [2, 3, 3 + pick(2, rand)].map((n) => shuffled(WEIGHTS, rand).slice(0, n).reduce<number>((a, b) => a + b, 0));
}
export const load = (on: readonly boolean[]): number => WEIGHTS.reduce<number>((sum, w, i) => (on[i] ? sum + w : sum), 0);
