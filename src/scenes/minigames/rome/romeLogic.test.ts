import { describe, expect, it } from 'vitest';
import {
  ARMY_COUNT, ARMY_MAX, ARMY_START, BATTLE_R, CIVILIANS, FIELD, START, START_SOLDIERS, camps, civilians, fight, march, nearestBeatable, nextGoal,
} from './romeLogic';
import { parseRome } from './romeSave';

describe('the Roman war', () => {
  it('has twenty armies of ten, all beatable without recruiting anybody', () => {
    expect(camps()).toHaveLength(ARMY_COUNT);
    let soldiers = START_SOLDIERS;
    for (let i = 0; i < ARMY_COUNT; i++) {
      const r = fight(soldiers, ARMY_START);
      expect(r.won).toBe(true);
      soldiers = r.soldiers;
    }
    expect(soldiers).toBeGreaterThan(ARMY_MAX);
  });

  it('a stronger army sends you back with nothing lost', () => {
    expect(fight(10, 12)).toEqual({ won: false, soldiers: 10 });
  });

  it('camps are inside the field and do not reach each other or the start', () => {
    const all = camps();
    all.forEach((a, i) => {
      expect(a.x).toBeGreaterThan(BATTLE_R);
      expect(a.x).toBeLessThan(FIELD.w - BATTLE_R);
      expect(a.y).toBeGreaterThan(BATTLE_R);
      expect(Math.hypot(a.x - START.x, a.y - START.y)).toBeGreaterThan(BATTLE_R);
      all.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(2 * BATTLE_R));
    });
  });

  it('has people to recruit', () => {
    expect(civilians()).toHaveLength(CIVILIANS);
  });

  it('armies march to their goal, which stays on the field', () => {
    for (const r of [0, 0.999]) {
      const g = nextGoal({ x: 0, y: 0 }, () => r);
      expect(g.x).toBeGreaterThan(0);
      expect(g.x).toBeLessThan(FIELD.w);
      expect(g.y).toBeGreaterThan(0);
      expect(g.y).toBeLessThan(FIELD.h);
    }
    const pos = { x: 0, y: 0 };
    expect(march(pos, { x: 300, y: 400 }, 1)).toBe(false);
    expect(pos.x).toBeGreaterThan(0);
    expect(march(pos, { x: 300, y: 400 }, 100)).toBe(true);
    expect(pos).toEqual({ x: 300, y: 400 });
  });

  it('points at the nearest army that can be beaten', () => {
    const all = camps().map((c) => ({ ...c, size: ARMY_START }));
    expect(nearestBeatable(START, START_SOLDIERS, [], all)).toBe(0);
    expect(nearestBeatable(START, START_SOLDIERS, [0], all)).toBe(1);
    expect(nearestBeatable(START, START_SOLDIERS - 1, [], all)).toBe(-1);
  });

  it('a broken save starts a new war', () => {
    const fresh = parseRome('x');
    expect(fresh.soldiers).toBe(START_SOLDIERS);
    expect(fresh.beaten).toEqual([]);
    expect(fresh.sizes).toEqual(Array(ARMY_COUNT).fill(ARMY_START));
    const r = parseRome({ soldiers: 30, beaten: [0, 0, 99], sizes: [12, 999, 1] });
    expect([r.soldiers, r.beaten, r.sizes.slice(0, 4)]).toEqual([30, [0], [12, ARMY_MAX, ARMY_START, ARMY_START]]);
  });
});
