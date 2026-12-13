import { describe, expect, it } from 'vitest';
import {
  ATTACK, CHARGE, FREEZE, HIS_HEALTH, MY_HEALTH, PUCK_MAX_SPEED, STRIKES, WINDUP, act, follow, newFight, paddleHit,
  rinkBounce, stepFight, strike,
} from './sportsLogic';

describe('table tennis', () => {
  it('a paddle under the ball sends it back and sideways', () => {
    const b = { x: 1100, y: 1310, vx: 0, vy: 800 };
    expect(paddleHit(b, 1280, 1024, 1300, 130, 28, -1)).toBe(true);
    expect(b.vy).toBeLessThan(-800);
    expect(b.vx).toBeGreaterThan(0);
  });
  it('a ball beside the paddle, or already leaving, is not hit', () => {
    expect(paddleHit({ x: 1500, y: 1310, vx: 0, vy: 800 }, 1280, 1024, 1300, 130, 28, -1)).toBe(false);
    expect(paddleHit({ x: 1024, y: 1310, vx: 0, vy: -800 }, 1280, 1024, 1300, 130, 28, -1)).toBe(false);
  });
  it('the opponent only moves so fast', () => expect(follow(0, 100, 30)).toBe(30));
});

describe('hockey', () => {
  const rink = { x0: 0, y0: 0, x1: 1000, y1: 1200 };
  it('a moving stick knocks the puck away, never faster than the limit', () => {
    const puck = { x: 500, y: 500, vx: 0, vy: 0 };
    expect(strike(puck, 45, { x: 500, y: 600, vx: 0, vy: -5000, r: 90 })).toBe(true);
    expect(puck.y).toBe(465);
    expect(puck.vy).toBeCloseTo(-PUCK_MAX_SPEED);
  });
  it('bounces off the boards, but goes through the goal mouth', () => {
    const wide = { x: 100, y: 10, vx: 0, vy: -500 };
    expect(rinkBounce(wide, rink, 400, 45)).toBeNull();
    expect(wide.vy).toBeGreaterThan(0);
    expect(rinkBounce({ x: 500, y: -5, vx: 0, vy: -500 }, rink, 400, 45)).toBe('top');
    expect(rinkBounce({ x: 500, y: 1205, vx: 0, vy: 500 }, rink, 400, 45)).toBe('bottom');
  });
});

describe('martial arts', () => {
  const never = (): number => 0.9; // the opponent always winds up

  it('three strikes, the stronger ones slower', () => {
    expect(STRIKES).toHaveLength(3);
    expect(ATTACK.kick.damage).toBeGreaterThan(ATTACK.chop.damage);
    expect(ATTACK.kick.recover).toBeGreaterThan(ATTACK.punch.recover);
  });

  it('any strike any time, but not again until recovered', () => {
    const f = newFight();
    expect(act(f, 'kick')).toEqual(['hit']);
    expect(f.his).toBe(HIS_HEALTH - 3);
    expect(act(f, 'punch')).toEqual([]);
    stepFight(f, ATTACK.kick.recover, never);
    expect(act(f, 'punch')).toEqual(['hit']);
  });

  it('a guard stops the strike', () => {
    const f = newFight();
    f.stance = 'guard';
    expect(act(f, 'chop')).toEqual(['stopped']);
    expect(f.his).toBe(HIS_HEALTH);
  });

  it('blocking during the wind-up parries the blow', () => {
    const f = newFight();
    f.stance = 'windup'; f.left = WINDUP;
    act(f, 'block');
    expect(stepFight(f, WINDUP, never)).toContain('parried');
    expect(f.mine).toBe(MY_HEALTH);
  });

  it('an unblocked blow hurts, and a child who is down gets up again', () => {
    const f = newFight();
    f.mine = 1; f.stance = 'windup'; f.left = 0.1;
    expect(stepFight(f, 0.1, never)).toEqual(['ouch', 'down', 'ready']);
    expect(f).toMatchObject({ mine: MY_HEALTH, taken: 1 });
  });

  it('the fight is won when the opponent has no health left', () => {
    const f = newFight();
    f.his = 2;
    expect(act(f, 'kick')).toEqual(['hit', 'won']);
    expect(act(f, 'punch')).toEqual([]);
  });

  it('the superpower needs charging, and goes through a guard', () => {
    const f = newFight('fire');
    expect(act(f, 'super')).toEqual([]);
    f.charge = CHARGE; f.stance = 'guard';
    expect(act(f, 'super')).toEqual(['super']);
    expect(f).toMatchObject({ his: HIS_HEALTH - 7, charge: 0 });
  });

  it('strikes charge it, ice freezes them, the heart heals and the shield protects', () => {
    const ice = newFight('ice');
    act(ice, 'kick');
    expect(ice.charge).toBe(3);
    ice.charge = CHARGE; ice.busy = 0;
    act(ice, 'super');
    expect(stepFight(ice, FREEZE - 0.1, never)).toEqual([]);
    const heal = newFight('heal');
    heal.mine = 1; heal.charge = CHARGE;
    act(heal, 'super');
    expect(heal.mine).toBe(MY_HEALTH);
    const shield = newFight('shield');
    shield.charge = CHARGE;
    act(shield, 'super');
    shield.stance = 'windup'; shield.left = 0.1;
    expect(stepFight(shield, 0.1, never)).toContain('parried');
    expect(shield.mine).toBe(MY_HEALTH);
  });
});
