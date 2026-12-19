// The escape from the jail: what a tap on each thing in the cell does, given what has been done already. No Phaser in here.

export type Thing = 'pillow' | 'brick' | 'chest' | 'key' | 'door';
export interface Escape { spoon: boolean; note: boolean; magnet: boolean; key: boolean; out: boolean }
export const newEscape = (): Escape => ({ spoon: false, note: false, magnet: false, key: false, out: false });

/** `code`: the chest asks for its number. `no`: something is missing still (or it is done already). */
export type Result = 'spoon' | 'note' | 'code' | 'key' | 'out' | 'no';

/** Tap `thing`; the state changes when something is gained. */
export function use(e: Escape, thing: Thing): Result {
  if (thing === 'pillow' && !e.spoon) { e.spoon = true; return 'spoon'; }
  if (thing === 'brick' && e.spoon && !e.note) { e.note = true; return 'note'; }
  if (thing === 'chest' && !e.magnet) return 'code';
  if (thing === 'key' && e.magnet && !e.key) { e.key = true; return 'key'; }
  if (thing === 'door' && e.key) { e.out = true; return 'out'; }
  return 'no';
}

/** The code is how many mice, candles and spiders there are in the cell (the note shows which to count, in order). */
export const COUNTED = ['🐭', '🕯️', '🕷️'] as const;
export const newCode = (rand: () => number): number[] => COUNTED.map(() => 1 + Math.floor(rand() * 4));

export function tryCode(e: Escape, code: readonly number[], entered: readonly number[]): boolean {
  if (!code.every((d, i) => d === entered[i])) return false;
  e.magnet = true;
  return true;
}
