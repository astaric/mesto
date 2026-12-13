// Batting in baseball. No Phaser in here.

export type Swing = 'homerun' | 'hit' | 'strike';
export const PERFECT_MS = 70;
export const GOOD_MS = 180;

/** A swing `offset` ms before (negative) or after the ball is over the plate. */
export function judgeSwing(offset: number): Swing {
  const off = Math.abs(offset);
  return off <= PERFECT_MS ? 'homerun' : off <= GOOD_MS ? 'hit' : 'strike';
}

/** Time of a pitch: faster as runs come in, with a little surprise. */
export const pitchMs = (runs: number, random: number): number => Math.max(850, 1450 - runs * 90) + random * 300;

/** Runners on first, second and third. */
export type Bases = [boolean, boolean, boolean];

/** A hit moves everybody one base on (the batter to first); a home run brings everybody home. */
export function advance(bases: Bases, swing: 'homerun' | 'hit'): { bases: Bases; runs: number } {
  if (swing === 'homerun') return { bases: [false, false, false], runs: 1 + bases.filter(Boolean).length };
  return { bases: [true, bases[0], bases[1]], runs: bases[2] ? 1 : 0 };
}
