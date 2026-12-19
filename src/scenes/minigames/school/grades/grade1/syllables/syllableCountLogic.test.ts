import { describe, expect, it } from 'vitest';
import { grade1Words } from '../../../../../../i18n/lessons/grade1Slovene';
import { seeded } from '../../../testUtil';
import { CLAP_COUNTS, buildClapRounds, buildDieRounds } from './syllableCountLogic';

describe('syllable counting', () => {
  it('has words of every length from 1 to 4 syllables', () => {
    for (const n of [1, 2, 3, 4]) expect(grade1Words.filter((w) => w.syl.length === n).length).toBeGreaterThanOrEqual(4);
  });

  it('clap rounds grow in length and never repeat a word', () => {
    for (let s = 1; s < 40; s++) {
      const rounds = buildClapRounds(grade1Words, seeded(s));
      expect(rounds.map((r) => r.word.syl.length)).toEqual(CLAP_COUNTS);
      expect(new Set(rounds.map((r) => r.word)).size).toBe(rounds.length);
    }
  });

  it('die rounds have exactly one option with the die count', () => {
    for (let s = 1; s < 60; s++) {
      for (const r of buildDieRounds(grade1Words, seeded(s))) {
        expect(r.options).toHaveLength(3);
        expect(r.options.filter((o) => o.syl.length === r.die)).toHaveLength(1);
        expect(r.options[r.answer].syl.length).toBe(r.die);
        expect(new Set(r.options.map((o) => o.syl.length)).size).toBe(3);
      }
    }
  });
});
