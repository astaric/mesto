// Eight-a-side football seen from above. No Phaser in here.
//
// A player who reaches the ball holds it. The child tells the holder what to do with a tap: a teammate = pass, the
// other goal = shoot, anywhere else = run there. The rest of both teams plays by itself.

import { ROOKIE, TEAM, type Spec } from './leagueData';

export type Team = 0 | 1; // 0: the child, attacks the right goal; 1: the computer, attacks the left one
export interface Point { x: number; y: number }
export interface Footballer extends Point, Spec { team: Team; keeper: boolean; home: Point; face: Point; stun: number }
export interface Ball extends Point { vx: number; vy: number; holder: number | null; kicker: number | null; free: number }
export interface Match {
  players: Footballer[]; ball: Ball;
  held: number; // seconds the holder has had the ball
  order: Point | null; // where the child sent their active player
}
export type MatchEvent = 'catch' | 'pass' | 'shot' | 'steal' | 'goal0' | 'goal1';

export const PITCH = { x0: 144, y0: 320, x1: 1904, y1: 1250 }; // the two buttons are below
export const MID: Point = { x: (PITCH.x0 + PITCH.x1) / 2, y: (PITCH.y0 + PITCH.y1) / 2 };
export const MOUTH = 380;
export const PLAYER_R = 46;
export const BALL_R = 28;
/** Index of the player who kicks off, by team. */
export const KICKER: [number, number] = [7, 15];
export const STUN = 1.5; // seconds a player who lost the ball stands dazed
export const SAFE = 1; // seconds after getting the ball in which it cannot be taken away
const PASS_SPEED = 1350;
const SHOT_SPEED = 1700;
const SHOOT_FROM = 1100; // how close to my goal line the computer shoots from
const KICKER_WAIT = 0.35;
const PRESS = 260; // the computer's players this close to a ball that is not theirs all go for it
const SPEED = { mine: 370, mineBall: 330, his: 320, hisBall: 310, keeper: [170, 190] };

const ROOKIES: Spec[] = Array.from({ length: TEAM }, () => ROOKIE);
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
const dist = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

/** Kick-off: everybody home, the ball with the forward of team `to`. */
export function kickOff(to: Team, mine: Spec[] = ROOKIES, theirs: Spec[] = ROOKIES): Match {
  // keeper, three at the back, three in midfield, one up front
  const places: [number, number][] = [
    [PITCH.x0 + 70, MID.y], [430, MID.y - 270], [430, MID.y], [430, MID.y + 270],
    [700, MID.y - 330], [700, MID.y - 120], [700, MID.y + 250], [MID.x - 90, MID.y],
  ];
  const players: Footballer[] = [mine, theirs].flatMap((squad, team) => places.map(([x, y], i) => {
    const hx = team === 0 ? x : PITCH.x0 + PITCH.x1 - x;
    return { ...squad[i], team: team as Team, keeper: i === 0, x: hx, y, home: { x: hx, y }, face: { x: team === 0 ? 1 : -1, y: 0 }, stun: 0 };
  }));
  const holder = KICKER[to];
  players[holder].x = MID.x + (to === 0 ? -1 : 1) * players[holder].r;
  return { players, ball: { x: MID.x, y: MID.y, vx: 0, vy: 0, holder, kicker: null, free: 0 }, held: 0, order: null };
}

/** The player of a human team who does what the next tap says: the holder, else the one closest to the ball. */
export function active(m: Match, team: Team = 0): number {
  const h = m.ball.holder;
  if (h !== null && m.players[h].team === team) return h;
  return nearest(m, team, m.ball);
}

function nearest(m: Match, team: Team, to: Point): number {
  let best = -1;
  m.players.forEach((p, i) => {
    if (p.team === team && !p.keeper && p.stun <= 0 && (best < 0 || dist(p, to) < dist(m.players[best], to))) best = i;
  });
  return best;
}

/** The teammate worth passing to: far up the pitch, with room, and nobody standing in the way. */
export function bestMate(m: Match, i: number): number {
  const p = m.players[i];
  const forward = p.team === 0 ? 1 : -1;
  const rivals = m.players.filter(o => o.team !== p.team);
  let best = -1, top = -Infinity;
  m.players.forEach((q, j) => {
    if (j === i || q.team !== p.team || q.keeper) return;
    const room = Math.min(300, ...rivals.map(o => dist(o, q)));
    const blocked = rivals.some(o => offLine(o, p, q) < o.r + BALL_R);
    const score = forward * (q.x - p.x) + room * 1.5 - (blocked ? 1000 : 0);
    if (score > top) { top = score; best = j; }
  });
  return best;
}

/** Distance of `o` from the straight way between `a` and `b`. */
function offLine(o: Point, a: Point, b: Point): number {
  const dx = b.x - a.x, dy = b.y - a.y;
  const t = clamp(((o.x - a.x) * dx + (o.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return dist(o, { x: a.x + dx * t, y: a.y + dy * t });
}

/** The PASS button: to the best teammate. Nothing without the ball. */
export function pass(m: Match, team: Team = 0): MatchEvent[] {
  const h = m.ball.holder;
  if (h === null || m.players[h].team !== team) return [];
  kick(m, m.players[bestMate(m, h)], PASS_SPEED);
  return ['pass'];
}

/** The SHOOT button: at the corner of the goal the keeper is further from. */
export function shoot(m: Match, team: Team = 0): MatchEvent[] {
  const h = m.ball.holder;
  if (h === null || m.players[h].team !== team) return [];
  const keeper = m.players.find(p => p.team !== team && p.keeper);
  const side = keeper && keeper.y > MID.y ? -1 : 1;
  kick(m, { x: team === 0 ? PITCH.x1 + 60 : PITCH.x0 - 60, y: MID.y + side * (MOUTH / 2 - BALL_R * 2) }, SHOT_SPEED);
  return ['shot'];
}

/** Let the holder send the ball towards `at`. */
export function kick(m: Match, at: Point, speed: number): void {
  const b = m.ball;
  if (b.holder === null) return;
  const p = m.players[b.holder];
  const d = dist(p, at) || 1;
  const nx = (at.x - p.x) / d, ny = (at.y - p.y) / d;
  Object.assign(b, {
    x: p.x + nx * (p.r + BALL_R), y: p.y + ny * (p.r + BALL_R),
    vx: nx * speed * p.power, vy: ny * speed * p.power, kicker: b.holder, holder: null, free: KICKER_WAIT,
  });
  m.order = null;
}

/** A tap of the child. */
export function order(m: Match, at: Point): MatchEvent[] {
  const h = m.ball.holder;
  if (h !== null && m.players[h].team === 0) {
    const mate = m.players.findIndex((p, i) => i !== h && p.team === 0 && dist(p, at) < p.r * 2);
    if (mate >= 0) { kick(m, m.players[mate], PASS_SPEED); return ['pass']; }
    if (at.x > PITCH.x1 - 90 && Math.abs(at.y - MID.y) < MOUTH) {
      kick(m, { x: PITCH.x1 + 60, y: clamp(at.y, MID.y - MOUTH / 2 + BALL_R, MID.y + MOUTH / 2 - BALL_R) }, SHOT_SPEED);
      return ['shot'];
    }
  }
  m.order = { ...at };
  return [];
}

function run(p: Footballer, to: Point, speed: number, dt: number): void {
  const d = dist(p, to);
  if (d < 4) return;
  const s = Math.min(d, speed * p.speed * dt);
  p.face = { x: (to.x - p.x) / d, y: (to.y - p.y) / d };
  p.x = clamp(p.x + p.face.x * s, PITCH.x0 + p.r, PITCH.x1 - p.r);
  p.y = clamp(p.y + p.face.y * s, PITCH.y0 + p.r, PITCH.y1 - p.r);
}

/** `humans`: the teams played by a child (the other plays by itself); two players on one iPad: both. */
export function step(m: Match, dt: number, random: () => number, humans: readonly Team[] = [0]): MatchEvent[] {
  const events: MatchEvent[] = [];
  const b = m.ball;
  const holder = b.holder === null ? null : m.players[b.holder];
  if (holder) m.held += dt;
  const act = [active(m, 0), active(m, 1)];

  m.players.forEach((p, i) => {
    p.stun = Math.max(0, p.stun - dt);
    if (p.stun > 0) return;
    if (p.keeper) {
      // along the goal line, after the ball; a keeper with the ball stands still
      if (i === b.holder) return;
      const x = p.team === 0 ? PITCH.x0 + 70 : PITCH.x1 - 70;
      run(p, { x, y: clamp(b.y, MID.y - MOUTH / 2, MID.y + MOUTH / 2) }, SPEED.keeper[p.team], dt);
    } else if (p.team === 0 && i === act[0] && m.order) {
      run(p, m.order, i === b.holder ? SPEED.mineBall : SPEED.mine, dt);
      if (dist(p, m.order) < 10) m.order = null;
    } else if (i === b.holder) {
      // a holder who was not sent anywhere dribbles towards the other goal
      const goalX = p.team === 0 ? PITCH.x1 - 300 : PITCH.x0 + 250;
      run(p, { x: goalX, y: MID.y + (p.home.y - MID.y) * 0.4 }, humans.includes(p.team) ? SPEED.mineBall : SPEED.hisBall, dt);
    } else if (holder?.team !== p.team && (i === act[p.team] || (p.team === 1 && !humans.includes(1) && dist(p, b) < PRESS))) {
      run(p, b, humans.includes(p.team) ? SPEED.mine : SPEED.his, dt);
    } else {
      // hold the shape, moving up and down the pitch with the ball; the team that has it pushes up
      const owner = holder ?? (b.kicker === null ? null : m.players[b.kicker]);
      const human = humans.includes(p.team);
      const push = owner?.team === p.team ? (p.team === 0 ? 420 : human ? -420 : -300) : 0;
      run(p, { x: p.home.x + (b.x - MID.x) * 0.5 + push, y: p.home.y + (b.y - MID.y) * 0.2 }, human ? 260 : 210, dt);
    }
  });

  if (b.holder !== null) {
    const p = m.players[b.holder];
    Object.assign(b, { x: p.x + p.face.x * (p.r + 8), y: p.y + p.face.y * (p.r + 8), vx: 0, vy: 0 });
    // a big player holds on to it longer
    const thief = m.held > SAFE * p.r / PLAYER_R ? m.players.findIndex(o => o.team !== p.team && o.stun <= 0 && dist(o, p) < o.r + p.r) : -1;
    if (thief >= 0) {
      p.stun = STUN;
      b.holder = thief; m.held = 0; m.order = null;
      events.push('steal');
    } else events.push(...decide(m, random, humans));
    return events;
  }

  b.free = Math.max(0, b.free - dt);
  const drag = Math.pow(0.45, dt);
  b.vx *= drag; b.vy *= drag;
  b.x += b.vx * dt; b.y += b.vy * dt;

  // a hard ball is not easy to get in the way of, except for a keeper
  const catcher = m.players.findIndex((p, i) => (i !== b.kicker || b.free <= 0) && p.stun <= 0 && dist(p, b) < (b.kicker !== null && m.players[b.kicker].team !== p.team && !p.keeper && Math.hypot(b.vx, b.vy) > 700 ? p.r * 0.7 : p.r) + BALL_R);
  if (catcher >= 0) {
    b.holder = catcher; m.held = 0; m.order = null;
    events.push('catch');
    return events;
  }

  if (b.y < PITCH.y0 + BALL_R) { b.y = PITCH.y0 + BALL_R; b.vy = Math.abs(b.vy); }
  if (b.y > PITCH.y1 - BALL_R) { b.y = PITCH.y1 - BALL_R; b.vy = -Math.abs(b.vy); }
  const inMouth = Math.abs(b.y - MID.y) < MOUTH / 2;
  if (b.x < PITCH.x0) {
    if (inMouth) events.push('goal1');
    else { b.x = PITCH.x0; b.vx = Math.abs(b.vx); }
  }
  if (b.x > PITCH.x1) {
    if (inMouth) events.push('goal0');
    else { b.x = PITCH.x1; b.vx = -Math.abs(b.vx); }
  }
  return events;
}

/** What a holder does without being told: the computer passes and shoots; the child's keeper does not keep the ball for ever. */
function decide(m: Match, random: () => number, humans: readonly Team[]): MatchEvent[] {
  const i = m.ball.holder!;
  const p = m.players[i];
  if (humans.includes(p.team)) {
    if (!p.keeper || m.held < 2.5) return [];
    kick(m, m.players[bestMate(m, i)], PASS_SPEED);
    return ['pass'];
  }
  if (m.held < 0.7) return [];
  if (p.x < PITCH.x0 + SHOOT_FROM) {
    // at the corner the keeper is further from, not always exactly
    const keeper = m.players.find(o => o.team === 0 && o.keeper);
    const side = keeper && keeper.y > MID.y ? -1 : 1;
    kick(m, { x: PITCH.x0 - 60, y: MID.y + side * random() * (MOUTH / 2 - BALL_R) }, SHOT_SPEED * 0.85);
    return ['shot'];
  }
  const pressed = m.players.some(o => o.team === 0 && dist(o, p) < 220);
  if (p.keeper || (pressed && m.held > 1.2) || m.held > 3.5) {
    kick(m, m.players[bestMate(m, i)], PASS_SPEED * 0.85);
    return ['pass'];
  }
  return [];
}
