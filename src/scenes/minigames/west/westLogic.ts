// The rules of the Wild West games (gold, oil, bandits, bank). No Phaser in here. `rand` gives numbers in [0, 1).

const pick = (n: number, count: number, rand: () => number): number[] => {
  const all = Array.from({ length: n }, (_, i) => i);
  return Array.from({ length: count }, () => all.splice(Math.floor(rand() * all.length), 1)[0]);
};

// ---------- gold ----------

export const MINE = { cols: 6, rows: 4 };
export const NUGGETS = 8;
export const ROCK_HITS = 3;

export interface Rock { hits: number; gold: boolean }

/** A wall of rocks, `NUGGETS` of them hiding gold; each takes 2 to `ROCK_HITS` blows. */
export function newMine(rand: () => number): Rock[] {
  const n = MINE.cols * MINE.rows;
  const gold = new Set(pick(n, NUGGETS, rand));
  return Array.from({ length: n }, (_, i) => ({ hits: 2 + Math.floor(rand() * (ROCK_HITS - 1)), gold: gold.has(i) }));
}

// ---------- oil ----------

export const FIELD = { cols: 5, rows: 3 };
export const WELLS = 3;

export const hideOil = (rand: () => number): number[] => pick(FIELD.cols * FIELD.rows, WELLS, rand);

/** How close a dry hole is to the nearest oil still hidden: 'hot' next to it (also diagonally), 'warm' two away, else 'cold'. */
export function heat(i: number, hidden: readonly number[]): 'hot' | 'warm' | 'cold' {
  const at = (k: number): [number, number] => [k % FIELD.cols, Math.floor(k / FIELD.cols)];
  const [x, y] = at(i);
  const d = Math.min(...hidden.map((h) => { const [hx, hy] = at(h); return Math.max(Math.abs(hx - x), Math.abs(hy - y)); }));
  return d <= 1 ? 'hot' : d === 2 ? 'warm' : 'cold';
}

// ---------- bandits ----------

export const BANDITS = 12;
/** One in this share of those who look out is a townsperson, who must be left alone. */
export const TOWNSFOLK_SHARE = 0.25;
export const isBandit = (rand: () => number): boolean => rand() >= TOWNSFOLK_SHARE;

// ---------- bank ----------

export const LOCKS = 3;
export const BAGS = 8;
/** The safe's needle goes round; a tap while it is this close (degrees) to the top opens a lock. */
export const LOCK_WINDOW = 25;
export const lockOpens = (angle: number): boolean => {
  const a = ((angle % 360) + 360) % 360;
  return Math.min(a, 360 - a) <= LOCK_WINDOW;
};

/** The guard sleeps, stirs (a warning: stop now) and wakes up, over and over. */
export type Guard = 'asleep' | 'stirring' | 'awake';
export const GUARD_MS: Record<Guard, [number, number]> = { asleep: [2500, 4500], stirring: [900, 900], awake: [1500, 2500] };
export const nextGuard = (g: Guard): Guard => (g === 'asleep' ? 'stirring' : g === 'stirring' ? 'awake' : 'asleep');
export const guardMs = (g: Guard, rand: () => number): number => GUARD_MS[g][0] + rand() * (GUARD_MS[g][1] - GUARD_MS[g][0]);
