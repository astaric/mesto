import type { Word } from '../../../../../../i18n/lessons/grade1Slovene';
import { shuffle } from '../../../schoolUtil';

export const ROUNDS = 5;
export type CountMode = 'clap' | 'die';

/** One round: a word whose syllables are counted (`clap`), or a die and three words to choose from (`die`). */
export interface ClapRound { word: Word; count: number }
export interface DieRound { die: number; options: Word[]; answer: number }

/** Words of 1, 2, 3, 3 and 4 syllables (growing); each a different word. */
export const CLAP_COUNTS = [1, 2, 3, 3, 4];

export function buildClapRounds(words: Word[], rng: () => number): ClapRound[] {
  const used = new Set<Word>();
  return CLAP_COUNTS.map((count) => {
    const word = shuffle(words.filter((w) => w.syl.length === count && !used.has(w)), rng)[0];
    used.add(word);
    return { word, count };
  });
}

/** Five dice of 1 to 4 pips (every value that is not repeated more than twice); the options have three different
 *  syllable counts, one of them the die. */
export function buildDieRounds(words: Word[], rng: () => number): DieRound[] {
  const dice = shuffle([1, 2, 3, 4, ...shuffle([1, 2, 3, 4], rng).slice(0, 1)], rng);
  return dice.map((die) => {
    const right = shuffle(words.filter((w) => w.syl.length === die), rng)[0];
    const others = shuffle([1, 2, 3, 4].filter((n) => n !== die), rng).slice(0, 2);
    const wrong = others.map((n) => shuffle(words.filter((w) => w.syl.length === n), rng)[0]);
    const options = shuffle([right, ...wrong], rng);
    return { die, options, answer: options.indexOf(right) };
  });
}
