// The random helpers of a simulation, over a source of 0..1 numbers that a test can replace.

export type Random = () => number;

/** A whole number from `min` to `max`, both included. */
export const between = (random: Random, min: number, max: number): number => Math.floor(random() * (max - min + 1)) + min;
/** A number from `min` to `max`. */
export const floatBetween = (random: Random, min: number, max: number): number => random() * (max - min) + min;
export const clamp = (v: number, min: number, max: number): number => Math.min(Math.max(v, min), max);
