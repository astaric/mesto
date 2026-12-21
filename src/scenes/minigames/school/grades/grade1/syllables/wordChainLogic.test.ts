import { describe, expect, it } from 'vitest';
import { grade1Words } from '../../../../../../i18n/lessons/grade1Slovene';
import { seeded } from '../../../testUtil';
import { CHAIN_LENGTH, TRAY, allChains, buildChain } from './wordChainLogic';

describe('word chain', () => {
  it('there are several chains of eight words with valid links', () => {
    const chains = allChains(grade1Words, CHAIN_LENGTH);
    expect(chains.length).toBeGreaterThanOrEqual(10);
    expect(new Set(chains.map((c) => c[0].word)).size).toBeGreaterThanOrEqual(4);
    for (const c of chains) {
      expect(new Set(c).size).toBe(CHAIN_LENGTH);
      for (let i = 0; i + 1 < c.length; i++) expect(c[i].syl.at(-1)).toBe(c[i + 1].syl[0]);
    }
  });

  it('each step has exactly one card starting with the needed syllable', () => {
    for (let s = 1; s < 80; s++) {
      const { chain, steps } = buildChain(grade1Words, seeded(s));
      expect(steps).toHaveLength(CHAIN_LENGTH - 1);
      steps.forEach((st, i) => {
        expect(st.tray).toHaveLength(TRAY);
        expect(st.need).toBe(chain[i].syl.at(-1));
        expect(st.tray.filter((w) => w.syl[0] === st.need)).toHaveLength(1);
        expect(st.tray[st.answer]).toBe(chain[i + 1]);
        expect(st.tray.some((w) => chain.slice(0, i + 1).includes(w))).toBe(false);
      });
    }
  });
});
