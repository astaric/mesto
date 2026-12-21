import { describe, expect, it } from 'vitest';
import { grade1Words, type Word } from '../../../../../../i18n/lessons/grade1Slovene';
import { seeded } from '../../../testUtil';
import { CHAIN_LENGTH, MIN_LENGTH, TRAY, VALID, longestChain, nextStep, startWords, type LinkBy } from './wordChainLogic';

for (const by of ['syllable', 'letter'] as LinkBy[]) describe(`word chain by ${by}`, () => {
  const begin = (w: Word) => (by === 'letter' ? w.word[0] : w.syl[0]);
  const end = (w: Word) => (by === 'letter' ? w.word.at(-1) : w.syl.at(-1));

  it('offers different first words that allow a long enough chain', () => {
    for (let s = 1; s < 20; s++) {
      const starts = startWords(grade1Words, seeded(s), by);
      expect(new Set(starts).size).toBe(TRAY);
      for (const start of starts) {
        const chain = longestChain(grade1Words, start, seeded(s), by);
        expect(chain[0]).toBe(start);
        expect(chain.length).toBeGreaterThanOrEqual(MIN_LENGTH);
        expect(chain.length).toBeLessThanOrEqual(CHAIN_LENGTH);
        expect(new Set(chain).size).toBe(chain.length);
      }
    }
  });

  it('every right card leads on to a full chain, whichever is picked', () => {
    let branched = 0;
    for (let s = 1; s < 80; s++) {
      const rng = seeded(s);
      let path = longestChain(grade1Words, startWords(grade1Words, rng, by)[0], rng, by);
      const length = path.length;
      for (let done = 1; done < length; done++) {
        const { need, tray, plans } = nextStep(grade1Words, path, done, rng, by);
        const played = path.slice(0, done);
        expect(new Set(tray).size).toBe(TRAY);
        expect(need).toBe(end(played[done - 1]));
        expect(tray.some((w) => played.includes(w))).toBe(false);
        const right = plans.flatMap((p, i) => (p ? [i] : []));
        expect(right.length).toBeGreaterThanOrEqual(1);
        expect(right.length).toBeLessThanOrEqual(VALID);
        tray.forEach((w, i) => expect(begin(w) === need).toBe(right.includes(i)));
        for (const i of right) {
          const plan = plans[i]!;
          expect(plan).toHaveLength(length);
          expect(new Set(plan).size).toBe(length);
          expect(plan.slice(0, done + 1)).toEqual([...played, tray[i]]);
          plan.slice(1).forEach((w, j) => expect(begin(w)).toBe(end(plan[j])));
        }
        if (right.length > 1) branched++;
        path = plans[right[Math.floor(rng() * right.length)]]!;
      }
    }
    expect(branched).toBeGreaterThan(0);
  });
});
