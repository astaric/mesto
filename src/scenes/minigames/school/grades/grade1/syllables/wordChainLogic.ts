import type { Word } from '../../../../../../i18n/lessons/grade1Slovene';
import { shuffle } from '../../../schoolUtil';

/** The longest chain played, and the shortest a picture must allow to be offered as the first one. */
export const CHAIN_LENGTH = 8;
export const MIN_LENGTH = 4;
/** How many boxes of the chain are on screen at most: the last pictures and the empty box to fill. */
export const VIEW = 5;
/** The number of pictures offered, both as first word and as next one. */
export const TRAY = 6;

/** One coin on top of the school pay for every word the chain has beyond five. */
export const bonusCoins = (length: number): number => Math.max(0, length - 5);
/** The first box on screen while `filled` pictures are in a chain of `length`. */
export const viewStart = (filled: number, length: number): number => Math.max(0, Math.min(filled - (VIEW - 1), length - VIEW));

/** The last picks of a chain: after `chain[i]` the child picks `chain[i + 1]` out of `tray`, the only card in it that
 *  starts with the syllable (or letter) `chain[i]` ends on. */
export interface ChainStep { need: string; tray: Word[]; answer: number }
export interface Chain { chain: Word[]; steps: ChainStep[] }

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

/** A random one of the longest chains found from `start`, up to `CHAIN_LENGTH` different words. */
export function longestChain(words: Word[], start: Word, rng: () => number, by: LinkBy): Word[] {
  const { pool, first, last } = LINKS[by];
  if (!pool(start)) return [];
  const next = words.filter(pool);
  let best: Word[] = [];
  let tried = 0;
  const walk = (path: Word[]): void => {
    if (path.length > best.length) best = path;
    const need = last(path[path.length - 1]);
    for (const w of shuffle(next.filter((x) => first(x) === need && !path.includes(x)), rng)) {
      if (best.length === CHAIN_LENGTH || tried++ > SEARCH_LIMIT) return;
      walk([...path, w]);
    }
  };
  walk([start]);
  return best;
}

/** The pictures to choose the first word from: each allows a chain of at least `MIN_LENGTH`. */
export function startWords(words: Word[], rng: () => number, by: LinkBy): Word[] {
  const out: Word[] = [];
  for (const w of shuffle(words, rng)) {
    if (out.length < TRAY && longestChain(words, w, rng, by).length >= MIN_LENGTH) out.push(w);
  }
  return out;
}

export function buildChain(words: Word[], start: Word, rng: () => number, by: LinkBy): Chain {
  const { first, last } = LINKS[by];
  const chain = longestChain(words, start, rng, by);
  if (chain.length === 0) throw new Error('no word chains');
  const steps: ChainStep[] = [];
  for (let i = 0; i + 1 < chain.length; i++) {
    const need = last(chain[i]);
    const wrong = shuffle(words.filter((w) => first(w) !== need && !chain.includes(w)), rng).slice(0, TRAY - 1);
    const tray = shuffle([chain[i + 1], ...wrong], rng);
    steps.push({ need, tray, answer: tray.indexOf(chain[i + 1]) });
  }
  return { chain, steps };
}
