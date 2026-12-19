// Shaping a pot on the wheel: the pot is a stack of slices (top first), each with its own half-width.

export const START_WIDTH = 150;
export const MIN_WIDTH = 40;
export const MAX_WIDTH = 300;
/** Closer than this to the wanted width, a slice snaps into place and stays. */
export const TOLERANCE = 28;

export const POTS: readonly (readonly number[])[] = [
  [130, 100, 90, 170, 230, 250, 220, 170, 110], // amphora
  [270, 260, 240, 220, 190, 160, 110, 90, 130], // wide cup on a foot
  [90, 70, 80, 150, 210, 250, 270, 240, 190],   // jug
];

export interface Pot { widths: number[]; set: boolean[] }

export const newPot = (slices: number): Pot => ({ widths: Array(slices).fill(START_WIDTH), set: Array(slices).fill(false) });

/** The finger is at half-width `toward` on slice `i`: the clay follows it by at most `step`. True if the slice just got its shape. */
export function shape(pot: Pot, target: readonly number[], i: number, toward: number, step: number): boolean {
  if (i < 0 || i >= target.length || pot.set[i]) return false;
  const to = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, toward));
  const d = Math.max(-step, Math.min(step, to - pot.widths[i]));
  pot.widths[i] += d;
  if (Math.abs(pot.widths[i] - target[i]) > TOLERANCE) return false;
  pot.widths[i] = target[i];
  pot.set[i] = true;
  return true;
}

export const finished = (pot: Pot): boolean => pot.set.every(Boolean);
