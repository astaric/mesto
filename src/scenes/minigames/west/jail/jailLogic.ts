// The escape from the jail: what a tap on each thing in the cell does, and the puzzles on the way. No Phaser in here.

export type Thing = 'pillow' | 'brick' | 'chest' | 'vent' | 'cupboard' | 'key' | 'door';
export interface Escape { spoon: boolean; note: boolean; screwdriver: boolean; vent: boolean; string: boolean; magnet: boolean; key: boolean; out: boolean }
export const newEscape = (): Escape => ({ spoon: false, note: false, screwdriver: false, vent: false, string: false, magnet: false, key: false, out: false });

/** `code`, `lamps`, `colors`: that puzzle opens. `no`: something is missing still (or it is done already). */
export type Result = 'spoon' | 'note' | 'code' | 'lamps' | 'colors' | 'key' | 'out' | 'no';

/** Tap `thing`; the state changes when something is gained without a puzzle. */
export function use(e: Escape, thing: Thing): Result {
  if (thing === 'pillow' && !e.spoon) { e.spoon = true; return 'spoon'; }
  if (thing === 'brick' && e.spoon && !e.note) { e.note = true; return 'note'; }
  if (thing === 'chest' && !e.screwdriver) return 'code';
  if (thing === 'vent' && e.screwdriver && !e.string) { e.vent = true; return 'lamps'; }
  if (thing === 'cupboard' && !e.magnet) return 'colors';
  // the key is fished for: a magnet on a string
  if (thing === 'key' && e.magnet && e.string && !e.key) { e.key = true; return 'key'; }
  if (thing === 'door' && e.key) { e.out = true; return 'out'; }
  return 'no';
}

const shuffle = (n: number, rand: () => number): number[] => {
  const pool = Array.from({ length: n }, (_, i) => i);
  return Array.from({ length: n }, () => pool.splice(Math.floor(rand() * pool.length), 1)[0]);
};
const same = (a: readonly number[], b: readonly number[]): boolean => a.length === b.length && a.every((v, i) => v === b[i]);

// ---------- the chest: count what the note says ----------

/** Creatures and things in the cell. The note names three of them, in the order of the chest's wheels; the rest are there to confuse. */
export const COUNTED = ['🐭', '🕯️', '🕷️', '🦇'] as const;
export interface Count { counts: number[]; order: number[] }
export const newCount = (rand: () => number): Count => ({ counts: COUNTED.map(() => 2 + Math.floor(rand() * 5)), order: shuffle(COUNTED.length, rand).slice(0, 3) });
export const chestCode = (c: Count): number[] => c.order.map((k) => c.counts[k]);

export function openChest(e: Escape, c: Count, entered: readonly number[]): boolean {
  if (!same(chestCode(c), entered)) return false;
  e.screwdriver = true;
  return true;
}

// ---------- behind the vent: all the lamps on ----------

export const LAMPS = 5;
/** Each switch turns its own lamp and the two beside it. */
export const toggle = (lamps: readonly boolean[], i: number): boolean[] => lamps.map((on, k) => (Math.abs(k - i) <= 1 ? !on : on));

/** All on, then some switches flipped: so it can always be solved, and never starts solved. */
export function newLamps(rand: () => number): boolean[] {
  const flips = shuffle(LAMPS, rand).slice(0, 3);
  return flips.reduce(toggle, Array<boolean>(LAMPS).fill(true));
}

export function lightsOn(e: Escape, lamps: readonly boolean[]): boolean {
  if (!lamps.every(Boolean)) return false;
  e.string = true;
  return true;
}

// ---------- the cupboard: colours in the order of the chalk marks ----------

export const CHALK = 4;
/** `order[k]` is the colour of the mark with k + 1 strokes, chalked somewhere in the cell. */
export const newColors = (rand: () => number): number[] => shuffle(CHALK, rand);

export function openCupboard(e: Escape, order: readonly number[], entered: readonly number[]): boolean {
  if (!same(order, entered)) return false;
  e.magnet = true;
  return true;
}
