// The rules of the one-puzzle rooms of the jail, one section a puzzle. No Phaser in here.

export type PuzzleKind =
  | 'odd' | 'pattern' | 'count' | 'order' | 'memory' | 'picture' | 'clock' | 'sums' | 'maze' | 'simon' | 'mirror' | 'pipes' | 'word'
  | 'scales' | 'jugs' | 'hanoi' | 'river';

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

// ---------- questions with a row of answers ----------

/** `choices[answer]` is right; the choices are all different. */
export interface Question { choices: number[]; answer: number }
const ROUNDS = [0, 1, 2];

/** Four different numbers near `right`, none below zero, `right` among them. */
function choicesFor(right: number, rand: () => number): Question {
  const near = shuffled([-3, -2, -1, 1, 2, 3].map((d) => right + d).filter((n) => n >= 0), rand).slice(0, 3);
  const choices = shuffled([right, ...near], rand);
  return { choices, answer: choices.indexOf(right) };
}

// ---------- the odd one out ----------

export const LOOKALIKES: readonly (readonly [string, string])[] = [['🐶', '🐺'], ['🍎', '🍅'], ['🌕', '🌝'], ['🐭', '🐹'], ['🍊', '🍑'], ['🚗', '🚕']];
/** A board of one picture with one lookalike among them: bigger every round. */
export interface Odd { cells: string[]; answer: number }
export function newOdds(rand: () => number): Odd[] {
  const pairs = shuffled(LOOKALIKES, rand);
  return [6, 9, 12].map((n, r) => {
    const answer = pick(n, rand);
    return { cells: Array.from({ length: n }, (_, i) => pairs[r][i === answer ? 1 : 0]), answer };
  });
}

// ---------- how many ----------

export const COUNT_KINDS = ['🐭', '🕷️', '🦇'] as const;
export interface Tally extends Question { cells: number[]; ask: number }
export function newTallies(rand: () => number): Tally[] {
  return ROUNDS.map((r) => {
    const counts = COUNT_KINDS.map(() => 2 + pick(3 + r, rand));
    const cells = shuffled(counts.flatMap((n, kind) => Array<number>(n).fill(kind)), rand);
    const ask = pick(COUNT_KINDS.length, rand);
    return { cells, ask, ...choicesFor(counts[ask], rand) };
  });
}

// ---------- smallest first ----------

/** Different numbers to tap from the smallest up: more of them every round. */
export function newOrders(rand: () => number): number[][] {
  const all = Array.from({ length: 30 }, (_, i) => i + 1);
  return [5, 7, 9].map((n) => shuffled(all, rand).slice(0, n));
}

// ---------- pairs ----------

export const CARD_FACES = ['🐴', '🌵', '🤠', '💰', '⭐', '🔔'] as const;
export const newDeck = (rand: () => number): number[] => shuffled(CARD_FACES.flatMap((_, i) => [i, i]), rand);

// ---------- what time is it ----------

/** `hour` 1 to 12, `minute` in quarters; `times` are the answers to choose from. */
export interface Clock { hour: number; minute: number; times: string[]; answer: number }
export const timeText = (hour: number, minute: number): string => `${hour}:${String(minute).padStart(2, '0')}`;
/** Whole hours first, then halves, then quarters. */
export function newClocks(rand: () => number): Clock[] {
  return [[0], [30], [15, 45]].map((minutes) => {
    const hour = 1 + pick(12, rand);
    const minute = minutes[pick(minutes.length, rand)];
    const right = timeText(hour, minute);
    const others = shuffled(Array.from({ length: 11 }, (_, i) => timeText(((hour + i) % 12) + 1, minute)), rand).slice(0, 3);
    const times = shuffled([right, ...others], rand);
    return { hour, minute, times, answer: times.indexOf(right) };
  });
}

// ---------- sums ----------

export interface Sum extends Question { text: string }
export function newSums(rand: () => number): Sum[] {
  const a = 2 + pick(8, rand), b = 2 + pick(8, rand);
  const c = 11 + pick(9, rand), d = 2 + pick(8, rand);
  const e = 5 + pick(10, rand), f = 3 + pick(8, rand), g = 2 + pick(6, rand);
  return [[`${a} + ${b}`, a + b], [`${c} − ${d}`, c - d], [`${e} + ${f} − ${g}`, e + f - g]]
    .map(([text, right]) => ({ text: `${text} = ?`, ...choicesFor(right as number, rand) }));
}

// ---------- the maze ----------

export const MAZE_SIDE = 7;
/** The ways open from each square (0 up, 1 right, 2 down, 3 left). */
export type Maze = number[][];
const STEP = [-MAZE_SIDE, 1, MAZE_SIDE, -1];
/** The square next to `i` on side `side`, or -1 off the edge. */
export function neighbour(i: number, side: number): number {
  const n = i + STEP[side];
  const sameRow = Math.floor(n / MAZE_SIDE) === Math.floor(i / MAZE_SIDE);
  return n < 0 || n >= MAZE_SIDE ** 2 || (side % 2 === 1 && !sameRow) ? -1 : n;
}
/** Where a step from `i` to that side ends: `i` itself when there is a wall. */
export const walk = (maze: Maze, i: number, side: number): number => (maze[i].includes(side) ? neighbour(i, side) : i);
/** Dug from the top left, backing up out of dead ends: every square can be reached. */
export function newMaze(rand: () => number): Maze {
  const maze: Maze = Array.from({ length: MAZE_SIDE ** 2 }, () => []);
  const path = [0];
  const seen = new Set(path);
  while (path.length) {
    const i = path[path.length - 1];
    const ways = [0, 1, 2, 3].filter((side) => neighbour(i, side) >= 0 && !seen.has(neighbour(i, side)));
    if (!ways.length) { path.pop(); continue; }
    const side = ways[pick(ways.length, rand)];
    const next = neighbour(i, side);
    maze[i].push(side);
    maze[next].push((side + 2) % 4);
    seen.add(next);
    path.push(next);
  }
  return maze;
}

// ---------- repeat after me ----------

export const SIMON_COLOURS = 4;
export const newTunes = (rand: () => number): number[][] => [3, 4, 5].map((n) => Array.from({ length: n }, () => pick(SIMON_COLOURS, rand)));

// ---------- the mirror ----------

/** A half is MIRROR_W squares wide and MIRROR_H high, numbered row by row. */
export const MIRROR_W = 3;
export const MIRROR_H = 4;
export const mirrored = (i: number): number => Math.floor(i / MIRROR_W) * MIRROR_W + (MIRROR_W - 1 - (i % MIRROR_W));
export function newDrawings(rand: () => number): number[][] {
  const all = Array.from({ length: MIRROR_W * MIRROR_H }, (_, i) => i);
  return [4, 6].map((n) => shuffled(all, rand).slice(0, n));
}
export const isMirror = (left: readonly number[], right: ReadonlySet<number>): boolean =>
  right.size === left.length && left.every((i) => right.has(mirrored(i)));

// ---------- spell it ----------

export const WORD_PICTURES = ['🐭', '🗝️', '🐴'] as const;
/** The letters of a word in a new order, never already spelled. */
export function scramble(word: string, rand: () => number): string[] {
  const letters = [...word];
  const mixed = shuffled(letters, rand);
  return mixed.join('') === word ? [...letters.slice(1), letters[0]] : mixed;
}

// ---------- two jugs ----------

export const JUG_SIZES = [5, 3] as const;
export const JUG_TARGETS = [2, 4] as const;
export type Jugs = readonly [number, number];
export const fillJug = (j: Jugs, i: 0 | 1): Jugs => (i === 0 ? [JUG_SIZES[0], j[1]] : [j[0], JUG_SIZES[1]]);
export const emptyJug = (j: Jugs, i: 0 | 1): Jugs => (i === 0 ? [0, j[1]] : [j[0], 0]);
/** Pour jug `i` into the other one, as much as fits. */
export function pour(j: Jugs, i: 0 | 1): Jugs {
  const other = 1 - i;
  const amount = Math.min(j[i], JUG_SIZES[other] - j[other]);
  const next: [number, number] = [j[0], j[1]];
  next[i] -= amount;
  next[other] += amount;
  return next;
}

// ---------- the tower ----------

export const DISCS = 3;
/** Three pegs, each with its discs from the bottom up (bigger number, bigger disc). */
export type Pegs = number[][];
export const newPegs = (): Pegs => [Array.from({ length: DISCS }, (_, i) => DISCS - i), [], []];
/** The pegs after moving the top disc, or null when that is not allowed. */
export function move(pegs: Pegs, from: number, to: number): Pegs | null {
  const disc = pegs[from].at(-1);
  if (disc === undefined || from === to || (pegs[to].at(-1) ?? Infinity) < disc) return null;
  return pegs.map((p, i) => (i === from ? p.slice(0, -1) : i === to ? [...p, disc] : p));
}
export const towerDone = (pegs: Pegs): boolean => pegs[2].length === DISCS;

// ---------- the river ----------

/** The wolf, the goat and the cabbage. */
export const PASSENGERS = ['🐺', '🐐', '🥬'] as const;
/** Which bank everyone is on (0 where they start, 1 across); `boat` is the bank of the boat and the one who rows. */
export interface River { banks: number[]; boat: number }
export const newRiver = (): River => ({ banks: [0, 0, 0], boat: 0 });
/** Cross with one passenger (or none, -1). null: the passenger is not there, or someone left alone would be eaten. */
export function cross(r: River, who: number): River | null {
  if (who >= 0 && r.banks[who] !== r.boat) return null;
  const boat = 1 - r.boat;
  const banks = r.banks.map((b, i) => (i === who ? boat : b));
  const alone = (a: number, b: number): boolean => banks[a] === banks[b] && banks[a] !== boat;
  return alone(0, 1) || alone(1, 2) ? null : { banks, boat };
}
export const riverDone = (r: River): boolean => r.banks.every((b) => b === 1);
