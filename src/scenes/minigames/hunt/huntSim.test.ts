import { describe, expect, it } from 'vitest';
import { fakeInput, fingerAt } from '../../../test/input';
import { profile } from '../../../core/profile';
import { CARRY_GOAL, SHOOT_GOAL } from './huntLogic';
import { huntWeaponById, type HuntWeaponId } from './huntWeapons';
import {
  COINS_PER_DEER, COINS_PER_DELIVERY, DEER_ART, DEER_K, LADDER, HuntSim, sc, type Deer, type HuntEvent, type HuntOptions,
} from './huntSim';

/** The same numbers every run. */
function seeded(seed: number): () => number {
  return () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x80000000; };
}

function hunt(weapon: HuntWeaponId = 'double', opts: Partial<HuntOptions> = {}) {
  const events: HuntEvent[] = [];
  const { input, emit } = fakeInput();
  const sim = new HuntSim({ weapon: huntWeaponById(weapon), emit: (e) => events.push(e), random: seeded(1), ...opts });
  sim.listen(input);
  sim.start();
  const run = (ms: number, stick?: { x: number; y: number }): void => { for (let t = 0; t < ms; t += 20) sim.update(20, stick); };
  /** The middle of a deer's body, where a finger aims. */
  const body = (d: Deer): { x: number; y: number } => {
    const sy = sim.sy(d.y);
    return { x: d.x, y: sy - d.bob - DEER_ART.h * DEER_K * sc(sy) * 0.45 };
  };
  const tap = (x: number, y: number, over: unknown[] = []): void => {
    emit('pointerdown', fingerAt(1, x, y), over);
    emit('pointerup', fingerAt(1, x, y));
  };
  const count = (type: HuntEvent['type']): number => events.filter((e) => e.type === type).length;
  /** Shoot deer until `n` are down. */
  const shoot = (n: number): void => {
    for (let i = 0; sim.state.shot < n; i++) {
      if (i > 3000) throw new Error('no deer to shoot');
      const d = sim.deer.find((deer) => !deer.entering);
      if (d) { const at = body(d); tap(at.x, at.y); }
      run(500);
    }
  };
  /** Walk towards (x, z) until `there`. */
  const walk = (to: () => { x: number; z: number }, there: () => boolean): void => {
    for (let i = 0; !there(); i++) {
      if (i > 2000) throw new Error('did not get there');
      const { x, z } = to();
      const push = (d: number): number => (Math.abs(d) < 20 ? 0 : Math.sign(d));
      sim.update(20, { x: push(x - sim.hx), y: push(z - sim.hz) });
    }
  };
  /** Walk to a deer on the meadow and take it back to the ladder. */
  const fetch = (): void => {
    const carried = sim.state.carried;
    walk(() => { const c = sim.carcasses[0]; return c ? { x: c.x, z: c.y } : { x: sim.hx, z: sim.hz }; },
      () => sim.state.carrying || sim.state.carried > carried);
    walk(() => ({ x: LADDER.x, z: LADDER.y }), () => sim.state.carried > carried);
  };
  return { sim, events, emit, run, body, tap, count, shoot, fetch, walk };
}

describe('the lookout hunt, played', () => {
  it('is won by shooting sixty deer and carrying ten of them back', () => {
    const h = hunt();
    const coins = profile.coins;
    h.shoot(5);
    expect(h.sim.button).toBe('down');
    h.sim.climb();
    expect(h.sim.mode).toBe('ground');
    h.run(8000);
    expect(h.sim.deer).toEqual([]);             // the herd ran off
    expect(h.sim.prompt).toBe('fetch');
    for (let i = 0; i < 5; i++) h.fetch();
    expect(h.sim.button).toBe('up');
    h.sim.climb();
    h.run(10_000);                              // the herd walks in again
    expect(h.sim.deer.length).toBeGreaterThan(0);
    h.shoot(SHOOT_GOAL);
    expect(h.count('won')).toBe(0);
    h.sim.climb();
    for (let i = 5; i < CARRY_GOAL; i++) h.fetch();
    expect(h.sim.done).toBe(true);
    expect(h.count('over')).toBe(1);
    h.run(1000);
    expect(h.events.filter((e) => e.type === 'won')).toEqual([{ type: 'won', stars: 3 }]);
    expect(profile.coins - coins).toBe(SHOOT_GOAL * COINS_PER_DEER + CARRY_GOAL * COINS_PER_DELIVERY);
  });

  it('wounds with one hit of the plain rifle, and a miss is counted', () => {
    const h = hunt('rifle');
    const d = h.sim.deer[0];
    const at = h.body(d);
    h.tap(at.x, at.y);
    expect(h.count('wounded')).toBe(1);
    expect(h.sim.state.shot).toBe(0);
    h.run(600);
    h.tap(20, 20);
    expect(h.sim.state.misses).toBe(1);
    h.run(600);
    const again = h.body(d);
    h.tap(again.x, again.y);
    expect(h.sim.state.shot).toBe(1);
    expect(h.sim.carcasses).toHaveLength(1);
  });

  it('does not shoot for a tap on a button, or on the ground', () => {
    const h = hunt('rifle', { preShot: 5 });
    h.tap(300, 900, [{}]);
    expect(h.count('shot')).toBe(0);
    h.sim.climb();
    h.tap(300, 900);
    expect(h.count('shot')).toBe(0);
  });

  it('keeps an automatic rifle firing while the finger is down, where the finger is', () => {
    const h = hunt('repeater');
    h.emit('pointerdown', fingerAt(1, 100, 100), []);
    h.run(1000);
    expect(h.count('shot')).toBeGreaterThan(3);
    h.emit('pointermove', fingerAt(1, 500, 100));
    h.run(3000);
    const last = h.events.filter((e) => e.type === 'shot').at(-1);
    expect(last).toMatchObject({ x: 500, y: 100 });
    h.emit('pointerup', fingerAt(1, 500, 100));
    const shots = h.count('shot');
    h.run(3000);
    expect(h.count('shot')).toBe(shots);
  });

  it('has the dog fetch the deer while the hunter stays up', () => {
    const h = hunt('double', { dog: true });
    h.shoot(3);
    h.run(15_000);
    expect(h.sim.state.carried).toBe(3);
    expect(h.sim.carcasses).toEqual([]);
    expect(h.sim.prompt).toBeNull();
  });
});
