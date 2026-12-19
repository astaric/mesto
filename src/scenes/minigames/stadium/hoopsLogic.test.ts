import { describe, expect, it } from 'vitest';
import { HOOP_X, LEAN, RIM_Y, newCourt, pointsFrom, step, tap, throwAt, type CourtEvent } from './hoopsLogic';

const never = (): number => 0.5; // a throw with no miss

describe('team basketball', () => {
  it('two players a side, swaying and leaning', () => {
    const c = newCourt();
    expect(c.players.map((p) => p.team)).toEqual([0, 0, 1, 1]);
    const x = c.players[0].x;
    step(c, 0.3, never);
    expect(c.players[0].x).not.toBe(x);
    expect(c.players[0].lean).not.toBe(0);
  });

  it('a tap makes the whole team jump the way each leans', () => {
    const c = newCourt();
    c.players[0].lean = LEAN; c.players[1].lean = -LEAN;
    tap(c, 0, never);
    expect(c.players[0]).toMatchObject({ air: true });
    expect(c.players[0].vx).toBeGreaterThan(0);
    expect(c.players[1].vx).toBeLessThan(0);
    expect(c.players[2].air).toBe(false);
  });

  it('a second tap in the air throws the ball at the other basket, and it goes in', () => {
    const c = newCourt();
    c.players = c.players.slice(0, 1); // alone on the court
    c.ball.holder = 0;
    tap(c, 0, never);
    expect(tap(c, 0, never)).toContain('shot');
    expect(c.ball.holder).toBeNull();
    const events: CourtEvent[] = [];
    for (let i = 0; i < 200 && !events.includes('score0'); i++) events.push(...step(c, 0.016, never));
    expect(events).toContain('score0');
  });

  it('a throw from the far half is worth three, from the near half two', () => {
    expect(pointsFrom(0, 400)).toBe(3);
    expect(pointsFrom(0, 1500)).toBe(2);
    expect(pointsFrom(1, 1500)).toBe(3);
    expect(pointsFrom(1, 400)).toBe(2);
  });

  it('a throw aims at the rim', () => {
    const from = { x: 600, y: 900 };
    const v = throwAt(from, HOOP_X[0], 0);
    const time = (HOOP_X[0] - from.x) / v.vx;
    expect(from.y + v.vy * time + 1000 * time * time).toBeCloseTo(RIM_Y);
  });

  it('the computer gets to the ball and scores sooner or later', () => {
    let seed = 1;
    const random = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const c = newCourt();
    c.players = c.players.filter((p) => p.team === 1);
    const events: CourtEvent[] = [];
    for (let i = 0; i < 60 * 120 && !events.includes('score1'); i++) events.push(...step(c, 0.016, random));
    expect(events).toContain('score1');
  });

  it('without the computer team 1 never jumps by itself, only on its own tap', () => {
    const c = newCourt();
    for (let i = 0; i < 600; i++) step(c, 0.016, () => 0.5, false);
    expect(c.players.filter(p => p.team === 1).every(p => !p.air)).toBe(true);
    expect(tap(c, 1, () => 0.5)).toEqual(['jump', 'jump']);
  });
});
