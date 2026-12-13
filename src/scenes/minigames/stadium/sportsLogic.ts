// The rules of the stadium's sports. No Phaser in here.

import type { Power } from './fighters';

export interface Body { x: number; y: number; vx: number; vy: number }
export interface Box { x0: number; y0: number; x1: number; y1: number }

export const clamp = (v: number, min: number, max: number): number => Math.max(min, Math.min(max, v));

/** Move `x` towards `target` by at most `step`. */
export function follow(x: number, target: number, step: number): number {
  return x + clamp(target - x, -step, step);
}

/** Keep a ball of radius `r` between the side walls, bouncing off them. */
export function bounceSides(b: Body, x0: number, x1: number, r: number): void {
  if (b.x < x0 + r) { b.x = x0 + r; b.vx = Math.abs(b.vx); }
  if (b.x > x1 - r) { b.x = x1 - r; b.vx = -Math.abs(b.vx); }
}

// ---------- table tennis ----------

export const RALLY_MAX_SPEED = 1300;

/** Did the ball cross the paddle's line between `prevY` and now, within reach? Then send it back: a bit faster, and
 *  sideways by where it hit the paddle. `dir` is the way it leaves: -1 up (the player), 1 down (the opponent). */
export function paddleHit(b: Body, prevY: number, paddleX: number, lineY: number, half: number, r: number, dir: 1 | -1): boolean {
  const crossed = dir === -1 ? prevY <= lineY && b.y >= lineY : prevY >= lineY && b.y <= lineY;
  if (!crossed || b.vy * dir > 0 || Math.abs(b.x - paddleX) > half + r) return false;
  b.y = lineY;
  b.vy = dir * Math.min(RALLY_MAX_SPEED, Math.abs(b.vy) * 1.05);
  b.vx = clamp((b.x - paddleX) / half, -1, 1) * 650;
  return true;
}

// ---------- hockey ----------

export const PUCK_MAX_SPEED = 1700;

export interface Mallet extends Body { r: number }

/** A player's stick blade (a heavy disc that the puck cannot move) knocks the puck away. */
export function strike(puck: Body, r: number, m: Mallet): boolean {
  const dx = puck.x - m.x, dy = puck.y - m.y;
  const d = Math.hypot(dx, dy);
  if (d >= r + m.r) return false;
  const nx = d > 0 ? dx / d : 0, ny = d > 0 ? dy / d : -1;
  puck.x = m.x + nx * (r + m.r);
  puck.y = m.y + ny * (r + m.r);
  const closing = (puck.vx - m.vx) * nx + (puck.vy - m.vy) * ny;
  if (closing < 0) {
    puck.vx -= 1.8 * closing * nx;
    puck.vy -= 1.8 * closing * ny;
  }
  const speed = Math.hypot(puck.vx, puck.vy);
  if (speed > PUCK_MAX_SPEED) { puck.vx *= PUCK_MAX_SPEED / speed; puck.vy *= PUCK_MAX_SPEED / speed; }
  return true;
}

/** Boards around the rink, with a goal mouth `mouth` wide in the middle of both ends. Returns the end whose goal the
 *  puck went into, or null. */
export function rinkBounce(p: Body, rink: Box, mouth: number, r: number): 'top' | 'bottom' | null {
  bounceSides(p, rink.x0, rink.x1, r);
  const inMouth = Math.abs(p.x - (rink.x0 + rink.x1) / 2) < mouth / 2;
  if (p.y < rink.y0 + r) {
    if (inMouth) return p.y < rink.y0 ? 'top' : null;
    p.y = rink.y0 + r; p.vy = Math.abs(p.vy);
  }
  if (p.y > rink.y1 - r) {
    if (inMouth) return p.y > rink.y1 ? 'bottom' : null;
    p.y = rink.y1 - r; p.vy = -Math.abs(p.vy);
  }
  return null;
}

// ---------- martial arts: a free fight ----------

export const STRIKES = ['punch', 'kick', 'chop'] as const;
export type Strike = typeof STRIKES[number];
export type Move = Strike | 'block' | 'super';

export const CHARGE = 6; // damage dealt (and blows parried) until the superpower is ready
export const FREEZE = 4; // seconds the ice holds them
export const SHOCK = 2.5; // and the lightning
export const SHIELD = 7; // seconds nothing hurts

/** A stronger strike takes longer to recover from. */
export const ATTACK: Record<Strike, { damage: number; recover: number }> = {
  punch: { damage: 1, recover: 0.45 },
  chop: { damage: 2, recover: 0.85 },
  kick: { damage: 3, recover: 1.3 },
};
export const HIS_HEALTH = 20;
export const MY_HEALTH = 5;
export const GUARD = 0.9; // seconds a block is held
export const WINDUP = 0.8; // the opponent's warning before their blow lands: shorter than a block lasts

export interface Fight {
  mine: number; his: number; // health
  busy: number; guard: number; // seconds until the child may move again / is still blocking
  stance: 'ready' | 'guard' | 'windup'; // the opponent's
  left: number; // seconds left in that stance
  taken: number; // blows the child did not block
  power: Power;
  charge: number; // towards CHARGE
  frozen: number; shield: number; // seconds left
}
/** `hit` / `stopped`: the child's strike lands / meets the opponent's guard. `ouch` / `parried`: the same for theirs.
 *  `down`: the child is out of health and gets up again (the fight cannot be lost). */
export type FightEvent = 'hit' | 'stopped' | 'block' | 'windup' | 'guard' | 'ready' | 'ouch' | 'parried' | 'down' | 'won' | 'super';

export const newFight = (power: Power = 'fire'): Fight => ({
  mine: MY_HEALTH, his: HIS_HEALTH, busy: 0, guard: 0, stance: 'ready', left: 1.5, taken: 0, power, charge: 0, frozen: 0, shield: 0,
});

function hurt(f: Fight, damage: number): FightEvent[] {
  f.his = Math.max(0, f.his - damage);
  return f.his === 0 ? ['won'] : [];
}

/** The superpower: it goes through any guard. */
function unleash(f: Fight): FightEvent[] {
  if (f.charge < CHARGE) return [];
  f.charge = 0;
  f.busy = 0.8;
  if (f.power === 'heal') { f.mine = MY_HEALTH; return ['super']; }
  if (f.power === 'shield') { f.shield = SHIELD; return ['super']; }
  if (f.power === 'fire') return ['super', ...hurt(f, 7)];
  // ice and lightning stop them in their tracks
  f.frozen = f.power === 'ice' ? FREEZE : SHOCK;
  f.stance = 'ready';
  f.left = 1;
  return ['super', ...hurt(f, f.power === 'ice' ? 3 : 5)];
}

export function act(f: Fight, move: Move): FightEvent[] {
  if (f.busy > 0 || f.his <= 0) return [];
  if (move === 'super') return unleash(f);
  if (move === 'block') {
    f.guard = GUARD;
    f.busy = GUARD;
    return ['block'];
  }
  f.busy = ATTACK[move].recover;
  if (f.stance === 'guard') return ['stopped'];
  f.charge = Math.min(CHARGE, f.charge + ATTACK[move].damage);
  return ['hit', ...hurt(f, ATTACK[move].damage)];
}

/** The opponent: waits, then either raises their guard or winds up and strikes. */
export function stepFight(f: Fight, dt: number, random: () => number): FightEvent[] {
  if (f.his <= 0) return [];
  f.busy = Math.max(0, f.busy - dt);
  f.shield = Math.max(0, f.shield - dt);
  const events: FightEvent[] = [];
  if (f.frozen > 0) {
    f.frozen = Math.max(0, f.frozen - dt);
    f.guard = Math.max(0, f.guard - dt);
    if (f.frozen === 0) events.push('ready');
    return events;
  }
  f.left -= dt;
  if (f.left <= 0) {
    if (f.stance === 'ready') {
      f.stance = random() < 0.3 ? 'guard' : 'windup';
      f.left = f.stance === 'guard' ? 1 : WINDUP;
      events.push(f.stance);
    } else {
      if (f.stance === 'windup') {
        if (f.guard > 0 || f.shield > 0) {
          f.charge = Math.min(CHARGE, f.charge + 1);
          events.push('parried');
        }
        else {
          f.mine -= 1;
          f.taken += 1;
          events.push('ouch');
          if (f.mine <= 0) { f.mine = MY_HEALTH; events.push('down'); }
        }
      }
      f.stance = 'ready';
      f.left = 0.8 + random() * 1.2;
      events.push('ready');
    }
  }
  f.guard = Math.max(0, f.guard - dt);
  return events;
}
