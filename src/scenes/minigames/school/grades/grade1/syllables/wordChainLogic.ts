import type { Word } from '../../../../../../i18n/lessons/grade1Slovene';
import { shuffle } from '../../../schoolUtil';

export const CHAIN_LENGTH = 8;
/** One coin on top of the school pay for every word the chain has beyond five. */
export const BONUS_COINS = CHAIN_LENGTH - 5;
/** How many boxes of the chain are on screen: the last pictures and the empty box to fill. */
export const VIEW = 5;
/** The first box on screen while `filled` pictures are in the chain. */
export const viewStart = (filled: number): number => Math.max(0, Math.min(filled - (VIEW - 1), CHAIN_LENGTH - VIEW));
export const TRAY = 6;

/** The last picks of a chain: after `chain[i]` the child picks `chain[i + 1]` out of `tray`, the only card in it that
 *  starts with the syllable `chain[i]` ends on. */
export interface ChainStep { need: string; tray: Word[]; answer: number }
export interface Chain { chain: Word[]; steps: ChainStep[] }

const first = (w: Word): string => w.syl[0];
const last = (w: Word): string => w.syl[w.syl.length - 1];

/** Every chain of `length` different words in which each starts with the syllable the previous one ends on
 *  (only words of 2+ syllables, so a link is a real syllable of both). */
export function allChains(words: Word[], length: number): Word[][] {
  const pool = words.filter((w) => w.syl.length >= 2);
  const out: Word[][] = [];
  const walk = (path: Word[]): void => {
    if (path.length === length) { out.push(path); return; }
    for (const w of pool) if (first(w) === last(path[path.length - 1]) && !path.includes(w)) walk([...path, w]);
  };
  for (const w of pool) walk([w]);
  return out;
}

export function buildChain(words: Word[], rng: () => number): Chain {
  const chains = allChains(words, CHAIN_LENGTH);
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
