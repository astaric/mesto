// The Roman army's rules and the battlefield's layout. No Phaser in here.

export const START_SOLDIERS = 10;
export const FIELD = { w: 5200, h: 3900 };
export const START = { x: 2600, y: 3640 };
/** The twenty enemy armies, weakest first. Winning adds all their soldiers to yours, so taken in this order each one can be beaten. */
export const ARMY_SIZES = [8, 12, 20, 30, 45, 65, 90, 120, 160, 210, 270, 340, 420, 520, 640, 780, 950, 1150, 1400, 1700];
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

const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
/** A fixed pseudo-random number in [0, 1) for each n: the field is the same every time, so a saved game fits it. */
const noise = (n: number): number => { const v = Math.sin(n * 91.7 + 13.3) * 43758.5453; return v - Math.floor(v); };

/** A 5 x 4 grid of camps with a little jitter; the further from the start, the bigger the army. */
export function armies(): Army[] {
  const spots: Point[] = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 5; c++) {
      spots.push({ x: 600 + c * 1000 + (noise(r * 5 + c) - 0.5) * 240, y: 500 + r * 800 + (noise(r * 5 + c + 40) - 0.5) * 200 });
    }
  }
  spots.sort((a, b) => dist(a, START) - dist(b, START));
  return spots.map((p, i) => ({ ...p, size: ARMY_SIZES[i] }));
}

/** The people on the field, clear of the camps and of where the player starts. */
export function civilians(): Point[] {
  const camps = armies();
  const out: Point[] = [];
  for (let n = 0; out.length < CIVILIANS; n++) {
    const p = { x: 150 + noise(n * 2 + 100) * (FIELD.w - 300), y: 250 + noise(n * 2 + 101) * (FIELD.h - 400) };
    if (dist(p, START) < 250 || camps.some((c) => dist(p, c) < BATTLE_R + 120)) continue;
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
