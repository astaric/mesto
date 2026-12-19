import { describe, expect, it } from 'vitest';
import { grade1Words } from '../../../../../../i18n/lessons/grade1Slovene';
import { sylOf, type Part } from '../../../schoolUtil';
import { seeded } from '../../../testUtil';
import { CARDS, MATCHES, ROUNDS, buildMatchRounds, sharedSyllables } from './syllableMatchLogic';

describe('same start / same end', () => {
  it('every word splits back into itself', () => {
    for (const w of grade1Words) {
      expect(w.syl.join(''), w.word).toBe(w.word);
      expect(w.syl.every((s) => /[aeiou]|r/.test(s)), w.word).toBe(true);
    }
  });

  for (const part of ['start', 'end'] as Part[]) {
    it(`has enough shared syllables at the ${part}`, () => {
      expect(sharedSyllables(grade1Words, part).size).toBeGreaterThanOrEqual(ROUNDS + 2);
    });

    it(`builds rounds with exactly the right cards at the ${part}`, () => {
      for (let s = 1; s < 80; s++) {
        const rounds = buildMatchRounds(grade1Words, part, seeded(s));
        expect(rounds).toHaveLength(ROUNDS);
        expect(new Set(rounds.map((r) => r.target)).size).toBe(ROUNDS);
        for (const r of rounds) {
          expect(r.cards).toHaveLength(CARDS);
          expect(r.answers).toHaveLength(MATCHES);
          const found = r.cards.map((c, i) => (sylOf(c, part) === r.target ? i : -1)).filter((i) => i >= 0);
          expect(found).toEqual(r.answers);
          expect(new Set(r.cards).size).toBe(CARDS);
          expect(r.cards.every((c) => c.syl.length >= 2)).toBe(true);
        }
      }
    });
  }
});
