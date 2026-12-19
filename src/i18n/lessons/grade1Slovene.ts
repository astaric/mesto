// Lesson material for the school, grade 1 Slovene. Unlike `sl.ts` this is not translated UI text: the words are
// always Slovene, whatever language the game is in (an English grade would get its own file). Only this folder
// may hold Slovene besides `sl.ts`.
//
// A word is shown as its emoji, so an emoji must be unambiguous: two words that could both be named by the
// other's emoji (a flower and a rose, a bird and an owl) must not both be here.

export interface Word { emoji: string; word: string }

export const grade1Words: Word[] = [
  { emoji: '🚗', word: 'avto' }, { emoji: '🍍', word: 'ananas' },
  { emoji: '🍌', word: 'banana' }, { emoji: '🎈', word: 'balon' },
  { emoji: '🎪', word: 'cirkus' },
  { emoji: '🐝', word: 'čebela' }, { emoji: '🍫', word: 'čokolada' },
  { emoji: '🌳', word: 'drevo' }, { emoji: '🦖', word: 'dinozaver' },
  { emoji: '⛰️', word: 'gora' }, { emoji: '🎸', word: 'gitara' },
  { emoji: '🏠', word: 'hiša' },
  { emoji: '🍎', word: 'jabolko' }, { emoji: '🥚', word: 'jajce' },
  { emoji: '🐍', word: 'kača' }, { emoji: '🐄', word: 'krava' }, { emoji: '🎩', word: 'klobuk' }, { emoji: '🚲', word: 'kolo' },
  { emoji: '🦁', word: 'lev' }, { emoji: '🌙', word: 'luna' },
  { emoji: '🐱', word: 'mačka' }, { emoji: '🐭', word: 'miš' }, { emoji: '🦋', word: 'metulj' }, { emoji: '🐻', word: 'medved' },
  { emoji: '👃', word: 'nos' },
  { emoji: '👁️', word: 'oko' }, { emoji: '🐑', word: 'ovca' }, { emoji: '☁️', word: 'oblak' },
  { emoji: '🐶', word: 'pes' }, { emoji: '🍕', word: 'pica' }, { emoji: '🕷️', word: 'pajek' },
  { emoji: '🐟', word: 'riba' }, { emoji: '🌹', word: 'roža' }, { emoji: '🦆', word: 'raca' },
  { emoji: '☀️', word: 'sonce' }, { emoji: '🦉', word: 'sova' }, { emoji: '🍦', word: 'sladoled' }, { emoji: '🐘', word: 'slon' },
  { emoji: '⛺', word: 'šotor' }, { emoji: '🧣', word: 'šal' },
  { emoji: '🎂', word: 'torta' }, { emoji: '🐯', word: 'tiger' }, { emoji: '☎️', word: 'telefon' },
  { emoji: '🕒', word: 'ura' }, { emoji: '👂', word: 'uho' },
  { emoji: '🚂', word: 'vlak' }, { emoji: '🐺', word: 'volk' },
  { emoji: '⭐', word: 'zvezda' }, { emoji: '🐰', word: 'zajec' }, { emoji: '🦓', word: 'zebra' }, { emoji: '🐉', word: 'zmaj' },
  { emoji: '🐸', word: 'žaba' }, { emoji: '🦒', word: 'žirafa' }, { emoji: '⚽', word: 'žoga' }, { emoji: '🥄', word: 'žlica' },
];
