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
 *  starts with the syllable `chain[i]` ends on. */
export interface ChainStep { need: string; tray: Word[]; answer: number }
export interface Chain { chain: Word[]; steps: ChainStep[] }

const first = (w: Word): string => w.syl[0];
const last = (w: Word): string => w.syl[w.syl.length - 1];

/** The longest chains starting with `start`, up to `CHAIN_LENGTH`: different words, each starting with the syllable
 *  the previous one ends on (only words of 2+ syllables, so a link is a real syllable of both). */
export function longestChains(words: Word[], start: Word): Word[][] {
  if (start.syl.length < 2) return [];
  const pool = words.filter((w) => w.syl.length >= 2);
  let out: Word[][] = [];
  const walk = (path: Word[]): void => {
    if (!out.length || path.length > out[0].length) out = [path];
    else if (path.length === out[0].length) out.push(path);
    if (path.length === CHAIN_LENGTH) return;
    for (const w of pool) if (first(w) === last(path[path.length - 1]) && !path.includes(w)) walk([...path, w]);
  };
  walk([start]);
  return out;
}

/** The pictures to choose the first word from: each allows a chain of at least `MIN_LENGTH`. */
export function startWords(words: Word[], rng: () => number): Word[] {
  const good = words.filter((w) => (longestChains(words, w)[0]?.length ?? 0) >= MIN_LENGTH);
  return shuffle(good, rng).slice(0, TRAY);
}

export function buildChain(words: Word[], start: Word, rng: () => number): Chain {
  const chains = longestChains(words, start);
  if (chains.length === 0) throw new Error('no word chains');
  const chain = shuffle(chains, rng)[0];
  const steps: ChainStep[] = [];
  for (let i = 0; i + 1 < chain.length; i++) {
    const need = last(chain[i]);
    const wrong = shuffle(words.filter((w) => first(w) !== need && !chain.includes(w)), rng).slice(0, TRAY - 1);
    const tray = shuffle([chain[i + 1], ...wrong], rng);
    steps.push({ need, tray, answer: tray.indexOf(chain[i + 1]) });
  }
  return { chain, steps };
}
