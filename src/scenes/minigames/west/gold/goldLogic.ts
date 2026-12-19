// The rules of the four ways to get gold. No Phaser in here. `rand` gives numbers in [0, 1).

const shuffle = <T>(a: T[], rand: () => number): T[] => {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

// ---------- digging under ground ----------

export const DIG = { cols: 14, rows: 8, start: 7, gold: 12, rocks: 14, goal: 8, bag: 3 };
export type Cell = 'empty' | 'dirt' | 'gold' | 'rock';

/** How much gold can be dug to from the entrance (rocks cannot be passed). */
export function reachableGold(cells: readonly Cell[]): number {
  const seen = new Set([DIG.start]);
  const queue = [DIG.start];
  let gold = 0;
  while (queue.length) {
    const i = queue.pop()!;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const j = digStep(i, dx, dy);
      if (j === null || seen.has(j) || cells[j] === 'rock') continue;
      seen.add(j);
      queue.push(j);
      if (cells[j] === 'gold') gold++;
    }
  }
  return gold;
}

/** The cell next to `i` in that direction, or null past the edge. */
export function digStep(i: number, dx: number, dy: number): number | null {
  const x = (i % DIG.cols) + dx, y = Math.floor(i / DIG.cols) + dy;
  return x < 0 || x >= DIG.cols || y < 0 || y >= DIG.rows ? null : y * DIG.cols + x;
}

/** The top row is the open surface; below it dirt, with gold and rocks from the third row down. */
export function newDig(rand: () => number): Cell[] {
  const cells: Cell[] = Array.from({ length: DIG.cols * DIG.rows }, (_, i) => (i < DIG.cols ? 'empty' : 'dirt'));
  const deep = shuffle(Array.from({ length: DIG.cols * (DIG.rows - 2) }, (_, i) => i + DIG.cols * 2), rand);
  deep.slice(0, DIG.gold).forEach((i) => { cells[i] = 'gold'; });
  deep.slice(DIG.gold, DIG.gold + DIG.rocks).forEach((i) => { cells[i] = 'rock'; });
  // rocks that would wall the gold in are no rocks at all
  return reachableGold(cells) >= DIG.goal ? cells : cells.map((c) => (c === 'rock' ? 'dirt' : c));
}

// ---------- the mine cart ----------

export const LANES = 3;
export const CART_GOAL = 15;
export const ROCK_SHARE = 0.35;
export const moveLane = (lane: number, dir: number): number => Math.min(LANES - 1, Math.max(0, lane + Math.sign(dir)));
export const nextItem = (rand: () => number): { lane: number; gold: boolean } => ({ lane: Math.floor(rand() * LANES), gold: rand() >= ROCK_SHARE });

// ---------- panning ----------

/** Nuggets in each of the three scoops, and how far (px) the pan is shaken until the sand is gone. */
export const SCOOPS = [2, 3, 4];
export const SHAKE = 5000;
export const sandLeft = (shaken: number): number => Math.max(0, 1 - shaken / SHAKE);

// ---------- the claw ----------

export const CLAW = { gold: 8, rocks: 6, swing: 68, maxLength: 1150, grab: 75 };
export interface Find { angle: number; length: number; gold: boolean }

/** Each thing lies at its own angle from the winch, so every one can be aimed at. */
export function clawFinds(rand: () => number): Find[] {
  const kinds = shuffle([...Array(CLAW.gold).fill(true), ...Array(CLAW.rocks).fill(false)] as boolean[], rand);
  const span = 124 / (kinds.length - 1);
  return kinds.map((gold, i) => ({ gold, angle: -62 + i * span, length: 480 + ((i % 2) * 300) + rand() * 220 }));
}
