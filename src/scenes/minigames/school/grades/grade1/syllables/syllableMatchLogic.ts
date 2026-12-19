import type { Word } from '../../../../../../i18n/lessons/grade1Slovene';
import { shuffle, sylOf, type Part } from '../../../schoolUtil';

export const ROUNDS = 5;
export const CARDS = 6;
export const MATCHES = 2;

/** `target` is the syllable on the board; `cards` are 6 words, those at `answers` have it at the start (or end). */
export interface MatchRound { target: string; cards: Word[]; answers: number[] }

/** Words usable here: a one-syllable word is its own start and end, which would blur the lesson. */
export function matchPool(words: Word[]): Word[] { return words.filter((w) => w.syl.length >= 2); }

/** Syllables (at the start or the end) that at least `MATCHES` words share. */
export function sharedSyllables(words: Word[], part: Part): Map<string, Word[]> {
  const groups = new Map<string, Word[]>();
  for (const w of matchPool(words)) {
    const s = sylOf(w, part);
    groups.set(s, [...(groups.get(s) ?? []), w]);
  }
  for (const [s, ws] of groups) if (ws.length < MATCHES) groups.delete(s);
  return groups;
}

export function buildMatchRounds(words: Word[], part: Part, rng: () => number): MatchRound[] {
  const groups = sharedSyllables(words, part);
  const targets = shuffle([...groups.keys()], rng);
  if (targets.length < ROUNDS) throw new Error('not enough shared syllables');
  return targets.slice(0, ROUNDS).map((target) => {
    const right = shuffle(groups.get(target)!, rng).slice(0, MATCHES);
    const wrong: Word[] = [];
    for (const w of shuffle(matchPool(words).filter((x) => sylOf(x, part) !== target), rng)) {
      if (wrong.length < CARDS - MATCHES && !wrong.some((o) => sylOf(o, part) === sylOf(w, part))) wrong.push(w);
    }
    const cards = shuffle([...right, ...wrong], rng);
    return { target, cards, answers: right.map((r) => cards.indexOf(r)).sort((a, b) => a - b) };
  });
}
