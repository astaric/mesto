import { describe, expect, it } from 'vitest';
import { grade1Words, type Word } from '../../../../../../i18n/lessons/grade1Slovene';
import { seeded } from '../../../testUtil';
import { CHAIN_LENGTH, MIN_LENGTH, TRAY, buildChain, startWords, type LinkBy } from './wordChainLogic';

for (const by of ['syllable', 'letter'] as LinkBy[]) describe(`word chain by ${by}`, () => {
  const begin = (w: Word) => (by === 'letter' ? w.word[0] : w.syl[0]);
  const end = (w: Word) => (by === 'letter' ? w.word.at(-1) : w.syl.at(-1));

  it('offers different first words that allow a long enough chain', () => {
    for (let s = 1; s < 20; s++) {
      const starts = startWords(grade1Words, seeded(s), by);
      expect(new Set(starts).size).toBe(TRAY);
      for (const start of starts) {
        const { chain } = buildChain(grade1Words, start, seeded(s), by);
        expect(chain[0]).toBe(start);
        expect(chain.length).toBeGreaterThanOrEqual(MIN_LENGTH);
        expect(chain.length).toBeLessThanOrEqual(CHAIN_LENGTH);
        expect(new Set(chain).size).toBe(chain.length);
      }
    }
  });

  it('each step has exactly one card starting with the needed syllable', () => {
    for (let s = 1; s < 80; s++) {
      const { chain, steps } = buildChain(grade1Words, startWords(grade1Words, seeded(s), by)[0], seeded(s), by);
      expect(steps).toHaveLength(chain.length - 1);
      steps.forEach((st, i) => {
        expect(st.tray).toHaveLength(TRAY);
        expect(st.need).toBe(end(chain[i]));
        expect(st.tray.filter((w) => begin(w) === st.need)).toEqual([chain[i + 1]]);
        expect(st.tray[st.answer]).toBe(chain[i + 1]);
        expect(st.tray.some((w) => chain.slice(0, i + 1).includes(w))).toBe(false);
      });
    }
  });
});
