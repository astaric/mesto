import { describe, expect, it } from 'vitest';
import { KICKER, MID, PITCH, PLAYER_R, SAFE, bestMate, kickOff, order, pass, shoot, step, type Match, type MatchEvent } from './footballLogic';

const half = (): number => 0.5;
/** Step until `event` happens (at most `secs`). */
function until(m: Match, event: MatchEvent, secs = 4): boolean {
  for (let t = 0; t < secs; t += 0.016) if (step(m, 0.016, half).includes(event)) return true;
  return false;
}

describe('football from above', () => {
  it('eight a side, and the kick-off team holds the ball', () => {
    const m = kickOff(0);
    expect(m.players.filter((p) => p.team === 0)).toHaveLength(8);
    expect(m.players[m.ball.holder!].team).toBe(0);
    expect(m.players[kickOff(1).ball.holder!].team).toBe(1);
  });

  it('a tap on a teammate passes to them, and they hold the ball', () => {
    const m = kickOff(0);
    const mate = m.players[4];
    expect(order(m, mate)).toEqual(['pass']);
    expect(m.ball.holder).toBeNull();
    expect(until(m, 'catch')).toBe(true);
    expect(m.ball.holder).toBe(4);
  });

  it('a tap elsewhere makes the holder run there with the ball', () => {
    const m = kickOff(0);
    order(m, { x: 900, y: 500 });
    step(m, 0.3, half);
    const p = m.players[m.ball.holder!];
    expect(p.y).toBeLessThan(MID.y);
    expect(Math.hypot(m.ball.x - p.x, m.ball.y - p.y)).toBeLessThan(PLAYER_R * 2);
  });

  it('a shot into an unguarded goal scores', () => {
    const m = kickOff(0);
    m.players = m.players.filter((p) => p.team === 0);
    m.ball.holder = KICKER[0];
    expect(order(m, { x: PITCH.x1, y: MID.y })).toEqual(['shot']);
    expect(until(m, 'goal0')).toBe(true);
  });

  it('the pass button finds a teammate who is not marked', () => {
    const m = kickOff(0);
    const to = bestMate(m, KICKER[0]);
    expect(m.players[to]).toMatchObject({ team: 0, keeper: false });
    expect(pass(m)).toEqual(['pass']);
    expect(until(m, 'catch')).toBe(true);
    expect(m.ball.holder).not.toBe(KICKER[0]);
  });

  it('the buttons do nothing without the ball', () => {
    const m = kickOff(1);
    expect(pass(m)).toEqual([]);
    expect(shoot(m)).toEqual([]);
  });

  it('the shoot button scores past an empty goal', () => {
    const m = kickOff(0);
    m.players = m.players.filter((p) => p.team === 0);
    expect(shoot(m)).toEqual(['shot']);
    expect(until(m, 'goal0')).toBe(true);
  });

  it('an opponent takes the ball, but not at once', () => {
    const m = kickOff(0);
    const me = m.players[KICKER[0]], him = m.players[KICKER[1]];
    him.x = me.x + PLAYER_R; him.y = me.y;
    expect(step(m, 0.016, half)).not.toContain('steal');
    m.held = SAFE + 0.1;
    him.x = me.x + PLAYER_R; him.y = me.y;
    expect(step(m, 0.016, half)).toContain('steal');
    expect(m.ball.holder).toBe(KICKER[1]);
  });

  it('left alone, the computer scores', () => {
    let seed = 7;
    const random = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    let m = kickOff(1);
    let goals = 0;
    for (let t = 0; t < 180 && !goals; t += 0.016) if (step(m, 0.016, random).includes('goal1')) goals++;
    expect(goals).toBe(1);
  });

  it('players bring their own size and speed', () => {
    const big = Array.from({ length: 8 }, () => ({ r: 60, speed: 0.5, power: 1 }));
    const m = kickOff(0, big);
    expect(m.players[0].r).toBe(60);
    expect(m.players[8].r).toBe(PLAYER_R - 2);
    order(m, { x: 1500, y: MID.y });
    const slow = m.players[KICKER[0]].x;
    step(m, 0.5, half);
    expect(m.players[KICKER[0]].x - slow).toBeCloseTo(330 * 0.5 * 0.5);
  });

  it('a second child plays the other team: pass and shoot work for team 1 and the computer leaves it alone', () => {
    const m = kickOff(1);
    expect(pass(m, 0)).toEqual([]);
    expect(shoot(m, 1)).toEqual(['shot']);
    expect(m.ball.vx).toBeLessThan(0);
    const n = kickOff(1);
    for (let t = 0; t < 4; t += 0.016) step(n, 0.016, half, [0, 1]);
    // nobody passed or shot for team 1 (a human's holder only gives up the ball after a keeper's 2.5 s)
    expect(n.ball.holder === null || n.players[n.ball.holder].team === 1 || n.held < 1).toBe(true);
  });
});
