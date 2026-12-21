import { describe, expect, it } from 'vitest';
import { groups } from '../../../core/stages';
import '../../games';
import { en } from '../../../i18n/en';
import { sl } from '../../../i18n/sl';
import { artKeys } from '../../../test/art';
import { MAX_COINS, allExercises, grades, schoolCoins } from './curriculum';

describe('school curriculum', () => {
  it('has unique ids and every exercise is a stage of the school group', () => {
    const ids = allExercises().map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(groups.school.stages.map((s) => s.id)).toEqual(ids);
    expect(groups.school.lobby).toBe('School');
    for (const g of grades) expect(new Set(g.courses.map((c) => c.id)).size).toBe(g.courses.length);
  });

  it('every grade, course and exercise has a translation and art', () => {
    for (const g of grades) {
      expect(g.courses.length, g.id).toBeGreaterThan(0);
      expect(en[g.label], g.id).toBeTruthy();
      expect(sl[g.label], g.id).toBeTruthy();
      for (const c of g.courses) {
        expect(c.exercises.length, c.id).toBeGreaterThan(0);
        expect(artKeys.has(c.icon), c.icon).toBe(true);
        expect(en[c.label]).toBeTruthy();
        for (const e of c.exercises) {
          expect(artKeys.has(e.icon), e.icon).toBe(true);
          expect(en[e.label]).toBeTruthy();
          expect(sl[e.label]).toBeTruthy();
        }
      }
    }
  });

  it('pays up to 5 coins, more for more stars', () => {
    expect(MAX_COINS).toBe(5);
    expect(schoolCoins(3)).toBe(5);
    expect([0, 1, 2, 3].map(schoolCoins)).toEqual([...[0, 1, 2, 3].map(schoolCoins)].sort((a, b) => a - b));
    expect(schoolCoins(9)).toBe(5);
  });
});
