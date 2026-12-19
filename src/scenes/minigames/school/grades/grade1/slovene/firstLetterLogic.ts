import type { Word } from '../../../../../../i18n/lessons/grade1Slovene';

export const ROUNDS = 5;
export const OPTIONS = 3;

export interface Round { letter: string; options: Word[]; answer: number }

export function firstLetter(w: Word): string { return w.word.charAt(0).toUpperCase(); }

function shuffle<T>(items: T[], rng: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** `count` rounds, each on another letter: the letter, `OPTIONS` words (one starts with it, the others start with
 *  two other, different letters) and the index of the right one. `rng` returns [0, 1). */
export function buildRounds(words: Word[], count: number, rng: () => number): Round[] {
  const letters = [...new Set(words.map(firstLetter))];
  if (letters.length < Math.max(count, OPTIONS)) throw new Error('not enough different letters');
  return shuffle(letters, rng).slice(0, count).map((letter) => {
    const right = shuffle(words.filter((w) => firstLetter(w) === letter), rng)[0];
    const wrong: Word[] = [];
    for (const w of shuffle(words.filter((x) => firstLetter(x) !== letter), rng)) {
      if (wrong.length < OPTIONS - 1 && !wrong.some((o) => firstLetter(o) === firstLetter(w))) wrong.push(w);
    }
    const options = shuffle([right, ...wrong], rng);
    return { letter, options, answer: options.indexOf(right) };
  });
}
