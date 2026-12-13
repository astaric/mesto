// Batting and fielding in baseball. No Phaser in here.

export type Swing = 'homerun' | 'hit' | 'strike';
export const PERFECT_MS = 90;
export const GOOD_MS = 250;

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

// ---------- fielding ----------

export const OUTS = 6; // catches that end the computer's turn
export const CATCH_R = 150;
export const FIELD = { x0: 220, y0: 720, x1: 1830, y1: 1200 }; // where the computer's balls come down
export const RUN_SPEED = 900;

export interface Spot { x: number; y: number }

export const landing = (rx: number, ry: number): Spot => ({ x: FIELD.x0 + rx * (FIELD.x1 - FIELD.x0), y: FIELD.y0 + ry * (FIELD.y1 - FIELD.y0) });

/** Flight time of a fly ball: a fielder starting anywhere on the field can get there. */
export const flightMs = (outs: number, random: number): number => Math.max(1900, 2400 - outs * 150) + random * 300;

export const caught = (fielder: Spot, ball: Spot): boolean => Math.hypot(fielder.x - ball.x, fielder.y - ball.y) <= CATCH_R;
