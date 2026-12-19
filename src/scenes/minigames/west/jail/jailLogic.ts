// The escape from the jail: what a tap on each thing in the cell does, and the puzzles on the way. No Phaser in here.

export type Thing = 'pillow' | 'brick' | 'chest' | 'vent' | 'cupboard' | 'key' | 'door';
export interface Escape { spoon: boolean; note: boolean; screwdriver: boolean; vent: boolean; string: boolean; magnet: boolean; rod: boolean; key: boolean; out: boolean }
export const newEscape = (): Escape => ({ spoon: false, note: false, screwdriver: false, vent: false, string: false, magnet: false, rod: false, key: false, out: false });

/** What can be in the bag. `rod` is the magnet tied to the string. */
export type Item = 'spoon' | 'note' | 'screwdriver' | 'string' | 'magnet' | 'rod' | 'key';

/** The things in the bag now: what was found and not used up. */
export function held(e: Escape): Item[] {
  const has: [Item, boolean][] = [
    ['spoon', e.spoon && !e.note], ['note', e.note && !e.screwdriver], ['screwdriver', e.screwdriver && !e.vent],
    ['string', e.string && !e.rod], ['magnet', e.magnet && !e.rod], ['rod', e.rod && !e.key], ['key', e.key && !e.out],
  ];
  return has.filter(([, inBag]) => inBag).map(([item]) => item);
}

/** The item a thing has to be used with (the vent only until its screws are out). */
export const NEEDS: Partial<Record<Thing, Item>> = { brick: 'spoon', vent: 'screwdriver', key: 'rod', door: 'key' };

/** `code`, `lamps`, `colors`: that puzzle opens. `no`: nothing happens. */
export type Result = 'note' | 'spoon' | 'code' | 'lamps' | 'colors' | 'key' | 'out' | 'no';

/** Tap `thing`, or use `item` from the bag on it; the state changes when something is gained without a puzzle. */
export function use(e: Escape, thing: Thing, item: Item | null = null): Result {
  const has = item !== null && item === NEEDS[thing] && held(e).includes(item);
  if (thing === 'pillow' && !e.spoon) { e.spoon = true; return 'spoon'; }
  if (thing === 'brick' && has) { e.note = true; return 'note'; }
  if (thing === 'chest' && !e.screwdriver) return 'code';
  if (thing === 'vent' && !e.string && (e.vent || has)) { e.vent = true; return 'lamps'; }
  if (thing === 'cupboard' && !e.magnet) return 'colors';
  if (thing === 'key' && has) { e.key = true; return 'key'; }
  if (thing === 'door' && has) { e.out = true; return 'out'; }
  return 'no';
}

/** Put two things from the bag together: the magnet on the string makes a rod to fish with. */
export function combine(e: Escape, a: Item, b: Item): boolean {
  const bag = held(e);
  if (!bag.includes(a) || !bag.includes(b) || [a, b].sort().join() !== 'magnet,string') return false;
  e.rod = true;
  return true;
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
