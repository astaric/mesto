// Phaser-free helpers shared by the school's exercise logic. `rng` returns [0, 1) and is injected so tests are deterministic.
import type { Word } from '../../../i18n/lessons/grade1Slovene';

export function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export type Part = 'start' | 'end';

/** The first or last (written) syllable of a word. */
export function sylOf(w: Word, part: Part): string { return part === 'start' ? w.syl[0] : w.syl[w.syl.length - 1]; }

/** `JA - BOL - KO`: the syllables shown in capitals. */
export function sylLabel(w: Word): string { return w.syl.join(' - ').toUpperCase(); }
