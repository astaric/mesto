import { grade1People, type Word } from '../../../../../../i18n/lessons/grade1Slovene';
import { shuffle } from '../../../schoolUtil';

export const SORT_ROUNDS = 8;
export type SortKind = 'length' | 'formal';

/** A card to sort into one of two bins: `answer` 0 = the left bin (long, vikaš), 1 = the right one (short, tikaš). */
export interface SortCard { emoji: string; word: string; answer: 0 | 1; syl?: string[] }

/** Short = 1 syllable, long = 3 or more; two-syllable words are never used, so there is no doubt. */
export function lengthAnswer(w: Word): 0 | 1 | null {
  if (w.syl.length === 1) return 1;
  return w.syl.length >= 3 ? 0 : null;
}

/** The bin a dragged card was let go over, from how far right of the middle and how far down its centre is; null
 *  above the bins or between them. */
export function dropBin(dx: number, y: number): 0 | 1 | null {
  if (y < 900 || Math.abs(dx) < 100) return null;
  return dx < 0 ? 0 : 1;
}

export function buildLengthCards(words: Word[], count: number, rng: () => number): SortCard[] {
  const long = shuffle(words.filter((w) => lengthAnswer(w) === 0), rng).slice(0, count / 2);
  const short = shuffle(words.filter((w) => lengthAnswer(w) === 1), rng).slice(0, count / 2);
  return shuffle([...long, ...short], rng).map((w) => ({ emoji: w.emoji, word: w.word, answer: lengthAnswer(w)!, syl: w.syl }));
}

export function buildFormalCards(count: number, rng: () => number): SortCard[] {
  const formal = shuffle(grade1People.filter((p) => p.formal), rng).slice(0, count / 2);
  const informal = shuffle(grade1People.filter((p) => !p.formal), rng).slice(0, count / 2);
  return shuffle([...formal, ...informal], rng).map((p) => ({ emoji: p.emoji, word: p.word, answer: p.formal ? 0 : 1 }));
}

export function buildSortCards(kind: SortKind, words: Word[], rng: () => number): SortCard[] {
  return kind === 'length' ? buildLengthCards(words, SORT_ROUNDS, rng) : buildFormalCards(SORT_ROUNDS, rng);
}
