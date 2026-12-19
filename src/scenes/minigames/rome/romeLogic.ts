// The Roman army's rules and the battlefield's layout. No Phaser in here.

export const START_SOLDIERS = 10;
export const FIELD = { w: 5200, h: 3900 };
export const START = { x: 2600, y: 3640 };
export const ARMY_COUNT = 20;
/** Every enemy army starts this big and grows by one with each person it walks over, up to `ARMY_MAX`
 *  (so none of them ever gets too big to be caught up with). */
export const ARMY_START = 10;
export const ARMY_MAX = 60;
/** How fast an army marches (the commander is much faster) and how close a person must be to be taken along. */
export const ARMY_SPEED = 110;
export const PICKUP_R = 140;
/** While fewer than `CIVILIANS` are on the field, another person arrives this often, so there are always more to recruit. */
export const NEW_PERSON_MS = 2500;
export const CIVILIANS = 60;
/** How close the commander must get to an army to start a battle, and to a person to recruit them. */
export const BATTLE_R = 230;
export const RECRUIT_R = 80;
/** Coins for every army beaten. */
export const ARMY_COINS = 5;
/** At most this many soldiers of one army are drawn; the number above them says how many there really are. */
export const SHOWN_MAX = 30;

export interface Point { x: number; y: number }
export interface Army extends Point { size: number }

const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
/** A fixed pseudo-random number in [0, 1) for each n: the camps and the first people are in the same places every time. */
const noise = (n: number): number => { const v = Math.sin(n * 91.7 + 13.3) * 43758.5453; return v - Math.floor(v); };

/** Where the armies set out from: a 5 x 4 grid with a little jitter, the nearest to the start first. */
export function camps(): Point[] {
  const spots: Point[] = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 5; c++) {
      spots.push({ x: 600 + c * 1000 + (noise(r * 5 + c) - 0.5) * 240, y: 500 + r * 800 + (noise(r * 5 + c + 40) - 0.5) * 200 });
    }
  }
  return spots.sort((a, b) => dist(a, START) - dist(b, START));
}

/** Where an army marches next: somewhere not too far off, well inside the field. `rand` gives numbers in [0, 1). */
export function nextGoal(from: Point, rand: () => number): Point {
  return {
    x: clamp(from.x + (rand() - 0.5) * 1600, 250, FIELD.w - 250),
    y: clamp(from.y + (rand() - 0.5) * 1600, 350, FIELD.h - 200),
  };
}

/** One step of a march towards `goal`; true once it is there. Moves `pos`. */
export function march(pos: Point, goal: Point, dt: number): boolean {
  const d = dist(pos, goal), step = ARMY_SPEED * dt;
  if (d <= step) { pos.x = goal.x; pos.y = goal.y; return true; }
  pos.x += ((goal.x - pos.x) / d) * step;
  pos.y += ((goal.y - pos.y) / d) * step;
  return false;
}

/** The people on the field, clear of the camps and of where the player starts. */
export function civilians(): Point[] {
  const taken = camps();
  const out: Point[] = [];
  for (let n = 0; out.length < CIVILIANS; n++) {
    const p = { x: 150 + noise(n * 2 + 100) * (FIELD.w - 300), y: 250 + noise(n * 2 + 101) * (FIELD.h - 400) };
    if (dist(p, START) < 250 || taken.some((c) => dist(p, c) < BATTLE_R + 120)) continue;
    out.push(p);
  }
  return out;
}

/** A battle is won with at least as many soldiers as the enemy, and then all of theirs join. Otherwise nothing is lost. */
export function fight(soldiers: number, enemy: number): { won: boolean; soldiers: number } {
  return soldiers >= enemy ? { won: true, soldiers: soldiers + enemy } : { won: false, soldiers };
}

/** The closest army that is still standing and can be beaten now (its index), or -1. */
export function nearestBeatable(from: Point, soldiers: number, beaten: readonly number[], camps: readonly Army[]): number {
  let best = -1;
  camps.forEach((c, i) => {
    if (beaten.includes(i) || c.size > soldiers) return;
    if (best < 0 || dist(from, c) < dist(from, camps[best])) best = i;
  });
  return best;
}
