import { describe, expect, it } from 'vitest';
import { grade1Words } from '../../../../../../i18n/lessons/grade1Slovene';
import { OPTIONS, ROUNDS, buildRounds, firstLetter } from './firstLetterLogic';

function seeded(seed: number): () => number {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

describe('first letter exercise', () => {
  it('every word is lower case with its own emoji', () => {
    expect(new Set(grade1Words.map((w) => w.emoji)).size).toBe(grade1Words.length);
    expect(new Set(grade1Words.map((w) => w.word)).size).toBe(grade1Words.length);
    for (const w of grade1Words) expect(w.word).toBe(w.word.toLowerCase());
  });

  it('builds rounds on different letters with exactly one right answer', () => {
    for (let seed = 1; seed < 60; seed++) {
      const rounds = buildRounds(grade1Words, ROUNDS, seeded(seed));
      expect(rounds).toHaveLength(ROUNDS);
      expect(new Set(rounds.map((r) => r.letter)).size).toBe(ROUNDS);
      for (const r of rounds) {
        expect(r.options).toHaveLength(OPTIONS);
        expect(firstLetter(r.options[r.answer])).toBe(r.letter);
        expect(r.options.filter((o) => firstLetter(o) === r.letter)).toHaveLength(1);
        expect(new Set(r.options.map(firstLetter)).size).toBe(OPTIONS);
      }
    }
  });
});
