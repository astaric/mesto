// Two-against-two basketball, seen from the side. No Phaser in here.
//
// The players sway to and fro on their own and lean the way they are going. A tap makes a whole team jump the way
// each of them leans; a second tap in the air makes the one with the ball throw it at the other team's basket.

export type Team = 0 | 1; // 0: the child, attacks the right basket; 1: the computer, attacks the left one

export interface Hooper {
  team: Team; x: number; h: number; // height of the feet above the floor
  vx: number; vy: number; phase: number; lean: number; air: boolean; doubled: boolean;
  think: number; // computer only: seconds until it next considers a tap
}
export interface HoopBall { x: number; y: number; vx: number; vy: number; holder: number | null; free: number; points: number } // `free`: seconds nobody may catch it; `points`: what it is worth if it goes in
export interface Court { players: Hooper[]; ball: HoopBall }
export type CourtEvent = 'score0' | 'score1' | 'catch' | 'shot' | 'steal' | 'jump';

export const WIDTH = 2048;
export const FLOOR = 1350;
export const RIM_Y = 660;
export const HOOP_X: [number, number] = [1808, 240]; // the basket each team shoots at
export const RIM_HALF = 100;
export const BALL_R = 55;
const GRAVITY = 2000;
const JUMP = 1150;
const DOUBLE = 750;
export const LEAN = 0.32; // radians
const MIN_X = 200, MAX_X = WIDTH - 200;
const SPACING = 230;
const START_X = [520, 880, 1528, 1168];

export function newCourt(): Court {
  const players = START_X.map((x, i): Hooper => ({
    team: i < 2 ? 0 : 1, x, h: 0, vx: 0, vy: 0, phase: i * 1.7, lean: 0, air: false, doubled: false, think: 1.5 + i * 0.3,
  }));
  return { players, ball: dropBall() };
}

/** A new ball thrown in from above the middle. */
export function dropBall(): HoopBall { return { x: WIDTH / 2, y: 420, vx: 0, vy: 0, holder: null, free: 0, points: 2 }; }

/** A throw from the far half of the court is worth three, from the basket's half two. */
export function pointsFrom(team: Team, x: number): number {
  return Math.abs(HOOP_X[team] - x) > Math.abs(HOOP_X[team] - WIDTH / 2) ? 3 : 2;
}

/** Where a player holds the ball: up in front of the head, following the lean. */
export function handsOf(p: Hooper): { x: number; y: number } {
  const forward = p.team === 0 ? 1 : -1;
  return { x: p.x + Math.sin(p.lean) * 300 + forward * 60, y: FLOOR - p.h - 330 };
}

/** The velocity that takes a ball from `from` to the basket at `hoopX`, missing by `miss` px. */
export function throwAt(from: { x: number; y: number }, hoopX: number, miss: number): { vx: number; vy: number } {
  const dx = hoopX + miss - from.x, dy = RIM_Y - from.y;
  const time = 0.95 + Math.abs(dx) / 3000;
  return { vx: dx / time, vy: (dy - 0.5 * GRAVITY * time * time) / time };
}

/** One tap of a team: those on the floor jump; those already in the air jump again, or throw. */
export function tap(c: Court, team: Team, random: () => number): CourtEvent[] {
  const events: CourtEvent[] = [];
  c.players.forEach((p, i) => { if (p.team === team) events.push(...hop(c, i, random)); });
  return events;
}

function hop(c: Court, i: number, random: () => number): CourtEvent[] {
  const p = c.players[i];
  if (!p.air) {
    p.air = true;
    p.vy = JUMP;
    p.vx = (p.lean / LEAN) * 430;
    return ['jump'];
  }
  if (p.doubled) return [];
  p.doubled = true;
  if (c.ball.holder !== i) { p.vy = DOUBLE; return ['jump']; }
  const from = handsOf(p);
  // the further the throw, the less sure it is
  const miss = (random() * 2 - 1) * Math.abs(HOOP_X[p.team] - from.x) * 0.14;
  Object.assign(c.ball, from, throwAt(from, HOOP_X[p.team], miss), { holder: null, free: 0.25, points: pointsFrom(p.team, p.x) });
  return ['shot'];
}

/** `ai`: team 1 plays by itself (off when a second child plays it with `tap(c, 1, …)`). */
export function step(c: Court, dt: number, random: () => number, ai = true): CourtEvent[] {
  const events: CourtEvent[] = [];
  const b = c.ball;
  c.players.forEach((p, i) => {
    if (p.air) {
      p.vy -= GRAVITY * dt;
      p.h += p.vy * dt;
      p.x += p.vx * dt;
      if (p.h <= 0) { p.h = 0; p.vy = 0; p.vx = 0; p.air = false; p.doubled = false; }
    } else {
      p.phase += dt * 2.6;
      p.lean = Math.sin(p.phase) * LEAN;
      p.x += Math.sin(p.phase) * 230 * dt;
    }
    p.x = Math.max(MIN_X, Math.min(MAX_X, p.x));
    if (ai && p.team === 1) events.push(...think(c, i, dt, random));
  });

  // teammates keep a little apart, so both can be seen
  for (const i of [0, 2]) {
    const a = c.players[i], z = c.players[i + 1];
    if (!a || !z || a.team !== z.team) continue;
    const gap = z.x - a.x, push = Math.min(SPACING - Math.abs(gap), 300 * dt);
    if (push <= 0) continue;
    const side = gap < 0 ? -1 : 1;
    a.x = Math.max(MIN_X, a.x - side * push);
    z.x = Math.min(MAX_X, z.x + side * push);
  }

  if (b.holder !== null) {
    const holder = c.players[b.holder];
    Object.assign(b, handsOf(holder), { vx: 0, vy: 0 });
    // an opponent jumping into the ball knocks it loose
    const thief = c.players.find(p => p.team !== holder.team && p.air && touches(p, b));
    if (thief) {
      Object.assign(b, { holder: null, free: 0.35, points: 2, vx: (random() * 2 - 1) * 600, vy: -700 });
      events.push('steal');
    }
    return events;
  }

  b.free = Math.max(0, b.free - dt);
  const prevY = b.y;
  b.vy += GRAVITY * dt;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  if (b.x < BALL_R) { b.x = BALL_R; b.vx = Math.abs(b.vx) * 0.7; }
  if (b.x > WIDTH - BALL_R) { b.x = WIDTH - BALL_R; b.vx = -Math.abs(b.vx) * 0.7; }
  if (b.y > FLOOR - BALL_R) {
    b.y = FLOOR - BALL_R;
    b.vy = -Math.abs(b.vy) * 0.65;
    b.vx *= 0.85;
    // a dead ball hops up again, so it never lies out of the standing players' reach for long
    if (Math.abs(b.vy) < 450) b.vy = -900;
  }
  for (const team of [0, 1] as const) {
    if (prevY < RIM_Y && b.y >= RIM_Y && Math.abs(b.x - HOOP_X[team]) < RIM_HALF) {
      events.push(team === 0 ? 'score0' : 'score1');
      return events;
    }
  }
  if (b.free <= 0) {
    const i = c.players.findIndex(p => touches(p, b));
    if (i >= 0) { b.holder = i; b.points = 2; events.push('catch'); }
  }
  return events;
}

function touches(p: Hooper, b: HoopBall): boolean {
  const feet = FLOOR - p.h;
  return Math.abs(b.x - p.x) < 110 && b.y > feet - 390 && b.y < feet;
}

/** The computer's players: now and then they jump when they lean towards the ball, and throw when they have it. */
function think(c: Court, i: number, dt: number, random: () => number): CourtEvent[] {
  const p = c.players[i];
  p.think -= dt;
  if (p.think > 0) return [];
  if (c.ball.holder === i) {
    p.think = p.air ? 1 : 0.35; // jump first, throw a moment later
    return hop(c, i, random);
  }
  if (p.air) return [];
  p.think = 0.8 + random() * 1.4;
  const towards = Math.sign(c.ball.x - p.x) === Math.sign(p.lean);
  return towards || random() < 0.2 ? hop(c, i, random) : [];
}
