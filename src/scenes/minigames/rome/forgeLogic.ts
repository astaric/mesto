// Forging a sword: the hot blade is hammered piece by piece; it cools with every blow and goes back into the fire.

export const SEGMENTS = 5;
export const HITS = 3;       // blows each piece of the blade needs
export const HEAT = 6;       // blows one heating is good for
export const SWORDS = 3;

export interface Blade { hits: number[]; heat: number }

/** A blank from the pile is cold. */
export const newBlade = (): Blade => ({ hits: Array(SEGMENTS).fill(0), heat: 0 });
export const heatUp = (b: Blade): void => { b.heat = HEAT; };
export const forged = (b: Blade): boolean => b.hits.every((h) => h >= HITS);

/** 'cold': nothing happens, heat it first. 'done': this piece is ready already. */
export function strike(b: Blade, i: number): 'hit' | 'cold' | 'done' {
  if (b.hits[i] >= HITS) return 'done';
  if (b.heat <= 0) return 'cold';
  b.hits[i]++;
  b.heat--;
  return 'hit';
}
