// Batting and fielding in baseball, and its league. No Phaser in here.

import { FOOTBALLERS, ROOKIE, type Spec } from './leagueData';

export type Swing = 'homerun' | 'hit' | 'strike';
export const PERFECT_MS = 90;
export const GOOD_MS = 250;

/** A swing `offset` ms before (negative) or after the ball is over the plate. */
export function judgeSwing(offset: number, power = 1): Swing {
  const off = Math.abs(offset);
  // a stronger batter is forgiven more
  return off <= PERFECT_MS * power ? 'homerun' : off <= GOOD_MS * power ? 'hit' : 'strike';
}

/** Runners on first, second and third. */
export type Bases = [boolean, boolean, boolean];

/** A hit moves everybody one base on (the batter to first); a home run brings everybody home. */
export function advance(bases: Bases, swing: 'homerun' | 'hit'): { bases: Bases; runs: number } {
  if (swing === 'homerun') return { bases: [false, false, false], runs: 1 + bases.filter(Boolean).length };
  return { bases: [true, bases[0], bases[1]], runs: bases[2] ? 1 : 0 };
}

// ---------- fielding ----------

export const ROUNDS = 3;
export const PITCHES = 6; // in each batting half
export const BALLS = 4; // fly balls in each fielding half
export const CATCH_R = 130; // of an ordinary player
export const FIELD = { x0: 220, y0: 720, x1: 1830, y1: 1200 }; // where the computer's balls come down
export const RUN_SPEED = 650;
/** Where the three fielders wait. */
export const STARTS: Spot[] = [{ x: 500, y: 900 }, { x: 1024, y: 1100 }, { x: 1550, y: 900 }];

export interface Spot { x: number; y: number }

/** How a club plays in baseball, `level` 1 being the weakest (names and prizes are the league's): time of a pitch, of
 *  a fly ball, and what a ball the child drops is worth to them. */
export function baseballClub(level: number): { pitch: number; flight: number; drop: 'hit' | 'homerun' } {
  return { pitch: 1700 - (level - 1) * 55, flight: 2600 - (level - 1) * 75, drop: level > 8 ? 'homerun' : 'hit' };
}

export const pitchMs = (level: number, random: number): number => baseballClub(level).pitch + random * 300;
export const flightMs = (level: number, random: number): number => baseballClub(level).flight + random * 300;

export const landing = (rx: number, ry: number): Spot => ({ x: FIELD.x0 + rx * (FIELD.x1 - FIELD.x0), y: FIELD.y0 + ry * (FIELD.y1 - FIELD.y0) });

export const caught = (fielder: Spot, ball: Spot, r = ROOKIE.r): boolean =>
  Math.hypot(fielder.x - ball.x, fielder.y - ball.y) <= CATCH_R * r / ROOKIE.r;

/** The child's three: the bought players, dearest first, filled up with rookies. */
export function lineUp(owned: readonly string[]): Spec[] {
  const bought: Spec[] = FOOTBALLERS.filter(f => owned.includes(f.id)).sort((a, b) => b.price - a.price);
  return [...bought, ROOKIE, ROOKIE, ROOKIE].slice(0, STARTS.length);
}

/** How big a player of size `r` is drawn. */
export const playerScale = (r: number): number => r / ROOKIE.r;
