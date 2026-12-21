import { describe, expect, it } from 'vitest';
import { grade1People, grade1Words } from '../../../../../../i18n/lessons/grade1Slovene';
import { seeded } from '../../../testUtil';
import { SORT_ROUNDS, buildSortCards, dropBin, lengthAnswer } from './binSortLogic';

describe('bin sort', () => {
  it('long is 3+ syllables, short is 1, two is never used', () => {
    for (const w of grade1Words) {
      const a = lengthAnswer(w);
      if (w.syl.length === 2) expect(a).toBeNull();
      else expect(a).toBe(w.syl.length === 1 ? 1 : 0);
    }
  });

  it('takes a card let go over a bin, and none above or between them', () => {
    expect(dropBin(-430, 1230)).toBe(0);
    expect(dropBin(430, 1000)).toBe(1);
    expect(dropBin(430, 640)).toBeNull();
    expect(dropBin(0, 1230)).toBeNull();
  });

  it('builds balanced cards for both kinds', () => {
    for (const kind of ['length', 'formal'] as const) {
      for (let s = 1; s < 30; s++) {
        const cards = buildSortCards(kind, grade1Words, seeded(s));
        expect(cards).toHaveLength(SORT_ROUNDS);
        expect(cards.filter((c) => c.answer === 0)).toHaveLength(SORT_ROUNDS / 2);
        expect(new Set(cards.map((c) => c.word)).size).toBe(SORT_ROUNDS);
      }
    }
  });

  it('has enough people of both kinds, with distinct emoji', () => {
    expect(grade1People.filter((p) => p.formal).length).toBeGreaterThanOrEqual(4);
    expect(grade1People.filter((p) => !p.formal).length).toBeGreaterThanOrEqual(4);
    expect(new Set(grade1People.map((p) => p.emoji)).size).toBe(grade1People.length);
  });
});
