import type { Word } from '../../../../../../i18n/lessons/grade1Slovene';
import { shuffle } from '../../../schoolUtil';

/** The longest chain played, and the shortest a picture must allow to be offered as the first one. */
export const CHAIN_LENGTH = 8;
export const MIN_LENGTH = 4;
/** How many boxes of the chain are on screen at most: the last pictures and the empty box to fill. */
export const VIEW = 5;
/** The number of pictures offered, both as first word and as next one. */
export const TRAY = 6;
/** The most right cards in a tray. */
export const VALID = 3;

/** One coin on top of the school pay for every word the chain has beyond five. */
export const bonusCoins = (length: number): number => Math.max(0, length - 5);
/** The first box on screen while `filled` pictures are in a chain of `length`. */
export const viewStart = (filled: number, length: number): number => Math.max(0, Math.min(filled - (VIEW - 1), length - VIEW));

/** What links two words: the next starts with the syllable, or the letter, the previous one ends on. */
export type LinkBy = 'syllable' | 'letter';

interface Link { pool: (w: Word) => boolean; first: (w: Word) => string; last: (w: Word) => string }

const LINKS: Record<LinkBy, Link> = {
  // only words of 2+ syllables, so a link is a real syllable of both
  syllable: { pool: (w) => w.syl.length >= 2, first: (w) => w.syl[0], last: (w) => w.syl[w.syl.length - 1] },
  letter: { pool: () => true, first: (w) => w.word[0], last: (w) => w.word[w.word.length - 1] },
};

/** Letters link so many words that not every chain can be tried: the search gives up here with the best so far. */
const SEARCH_LIMIT = 20000;

/** A random one of the longest chains found that begins with `head`, up to `CHAIN_LENGTH` different words. */
function extend(words: Word[], head: Word[], rng: () => number, by: LinkBy): Word[] {
  const { pool, first, last } = LINKS[by];
  const next = words.filter(pool);
  let best = head;
  let tried = 0;
  const walk = (path: Word[]): void => {
    if (path.length > best.length) best = path;
    const need = last(path[path.length - 1]);
    for (const w of shuffle(next.filter((x) => first(x) === need && !path.includes(x)), rng)) {
      if (best.length === CHAIN_LENGTH || tried++ > SEARCH_LIMIT) return;
      walk([...path, w]);
    }
  };
  walk(head);
  return best;
}

/** The chain planned from the first word: its length is the length the game is played to. */
export function longestChain(words: Word[], start: Word, rng: () => number, by: LinkBy): Word[] {
  return LINKS[by].pool(start) ? extend(words, [start], rng, by) : [];
}

/** The pictures to choose the first word from: each allows a chain of at least `MIN_LENGTH`. */
export function startWords(words: Word[], rng: () => number, by: LinkBy): Word[] {
  const out: Word[] = [];
  for (const w of shuffle(words, rng)) {
    if (out.length < TRAY && longestChain(words, w, rng, by).length >= MIN_LENGTH) out.push(w);
  }
  return out;
}

/** One pick: `plans[i]` is the chain the game goes on with if `tray[i]` is picked, `null` for a wrong card. */
export interface ChainStep { need: string; tray: Word[]; plans: (Word[] | null)[] }

/** The pick after the first `done` words of the planned chain `path`. Up to `VALID` cards start with the syllable
 *  (or letter) the last picture ends on, and each of them still allows a chain as long as `path`; the other cards
 *  do not start with it. A word that does but leads to a shorter chain is not shown. */
export function nextStep(words: Word[], path: Word[], done: number, rng: () => number, by: LinkBy): ChainStep {
  const { pool, first, last } = LINKS[by];
  const played = path.slice(0, done);
  const need = last(played[done - 1]);
  const free = words.filter((w) => !played.includes(w));
  // the planned word is known to work, so there is always a right card even if the search gives up on the others
  const right = [{ word: path[done], plan: path }];
  for (const word of shuffle(free.filter((w) => pool(w) && first(w) === need && w !== path[done]), rng)) {
    if (right.length === VALID) break;
    const plan = extend(words, [...played, word], rng, by);
    if (plan.length >= path.length) right.push({ word, plan: plan.slice(0, path.length) });
  }
  const wrong = shuffle(free.filter((w) => first(w) !== need), rng).slice(0, TRAY - right.length);
  const cards = shuffle([...right, ...wrong.map((word) => ({ word, plan: null }))], rng);
  return { need, tray: cards.map((c) => c.word), plans: cards.map((c) => c.plan) };
}
