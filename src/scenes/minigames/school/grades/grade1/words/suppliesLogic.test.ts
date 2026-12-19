import { describe, expect, it } from 'vitest';
import { grade1Supplies } from '../../../../../../i18n/lessons/grade1Slovene';
import { seeded } from '../../../testUtil';
import { ROUNDS, buildSupplyRounds } from './suppliesLogic';

describe('school supplies', () => {
  it('has distinct emoji and words', () => {
    expect(new Set(grade1Supplies.map((t) => t.emoji)).size).toBe(grade1Supplies.length);
    expect(new Set(grade1Supplies.map((t) => t.word)).size).toBe(grade1Supplies.length);
  });

  it('names a different thing each round, all on the shelf', () => {
    for (let s = 1; s < 30; s++) {
      const rounds = buildSupplyRounds(grade1Supplies, seeded(s));
      expect(rounds).toHaveLength(ROUNDS);
      expect(new Set(rounds.map((r) => r.target.word)).size).toBe(ROUNDS);
      for (const r of rounds) {
        expect(r.shelf).toHaveLength(grade1Supplies.length);
        expect(r.shelf).toContain(r.target);
      }
    }
  });
});
