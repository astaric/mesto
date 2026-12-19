import { describe, expect, it } from 'vitest';
import { ARMY_SIZES, BATTLE_R, CIVILIANS, FIELD, START, START_SOLDIERS, armies, civilians, fight, nearestBeatable } from './romeLogic';
import { parseRome } from './romeSave';

describe('the Roman war', () => {
  it('has twenty armies, all beatable in order even without recruiting anybody', () => {
    expect(ARMY_SIZES).toHaveLength(20);
    let soldiers = START_SOLDIERS;
    for (const size of ARMY_SIZES) {
      const r = fight(soldiers, size);
      expect(r.won, `army of ${size} with ${soldiers}`).toBe(true);
      expect(r.soldiers).toBe(soldiers + size);
      soldiers = r.soldiers;
    }
  });

  it('a stronger army sends you back with nothing lost', () => {
    expect(fight(10, 12)).toEqual({ won: false, soldiers: 10 });
  });

  it('camps are inside the field and do not reach each other or the start', () => {
    const all = armies();
    all.forEach((a, i) => {
      expect(a.x).toBeGreaterThan(BATTLE_R);
      expect(a.x).toBeLessThan(FIELD.w - BATTLE_R);
      expect(a.y).toBeGreaterThan(BATTLE_R);
      expect(Math.hypot(a.x - START.x, a.y - START.y)).toBeGreaterThan(BATTLE_R);
      all.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(2 * BATTLE_R));
    });
  });

  it('has people to recruit, the same ones every time', () => {
    expect(civilians()).toHaveLength(CIVILIANS);
    expect(civilians()).toEqual(civilians());
  });

  it('points at the nearest army that can be beaten', () => {
    const camps = armies();
    expect(nearestBeatable(START, START_SOLDIERS, [], camps)).toBe(0);
    expect(nearestBeatable(START, START_SOLDIERS, [0], camps)).toBe(-1);
  });

  it('a broken save starts a new war', () => {
    expect(parseRome('x')).toEqual({ soldiers: START_SOLDIERS, beaten: [], joined: [] });
    expect(parseRome({ soldiers: 30, beaten: [0, 0, 99], joined: [2] })).toEqual({ soldiers: 30, beaten: [0], joined: [2] });
  });
});
