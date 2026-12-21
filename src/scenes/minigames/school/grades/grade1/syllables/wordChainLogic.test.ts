import { describe, expect, it } from 'vitest';
import { grade1Words } from '../../../../../../i18n/lessons/grade1Slovene';
import { seeded } from '../../../testUtil';
import { CHAIN_LENGTH, MIN_LENGTH, TRAY, buildChain, startWords } from './wordChainLogic';

describe('word chain', () => {
  it('offers different first words that allow a long enough chain', () => {
    for (let s = 1; s < 20; s++) {
      const starts = startWords(grade1Words, seeded(s));
      expect(new Set(starts).size).toBe(TRAY);
      for (const start of starts) {
        const { chain } = buildChain(grade1Words, start, seeded(s));
        expect(chain[0]).toBe(start);
        expect(chain.length).toBeGreaterThanOrEqual(MIN_LENGTH);
        expect(chain.length).toBeLessThanOrEqual(CHAIN_LENGTH);
        expect(new Set(chain).size).toBe(chain.length);
      }
    }
  });

  it('each step has exactly one card starting with the needed syllable', () => {
    for (let s = 1; s < 80; s++) {
      const { chain, steps } = buildChain(grade1Words, startWords(grade1Words, seeded(s))[0], seeded(s));
      expect(steps).toHaveLength(chain.length - 1);
      steps.forEach((st, i) => {
        expect(st.tray).toHaveLength(TRAY);
        expect(st.need).toBe(chain[i].syl.at(-1));
        expect(st.tray.filter((w) => w.syl[0] === st.need)).toEqual([chain[i + 1]]);
        expect(st.tray[st.answer]).toBe(chain[i + 1]);
        expect(st.tray.some((w) => chain.slice(0, i + 1).includes(w))).toBe(false);
      });
    }
  });
});
