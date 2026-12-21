// Lesson material for the school, grade 1 Slovene. Unlike `sl.ts` this is not translated UI text: the words are
// always Slovene, whatever language the game is in (an English grade would get its own file). Only this folder
// may hold Slovene besides `sl.ts`.
//
// A word is shown as its emoji, so an emoji must be unambiguous: two words that could both be named by the
// other's emoji (a flower and a rose, a bird and an owl, a car and a taxi) must not both be here.
// `syl` is the hand-made split into syllables (a syllabic r counts as a vowel; the written last syllable counts
// for endings, so `pes` and `les` are not a rhyme by sound but by letters). A test checks `syl.join('') === word`.

export interface Word { emoji: string; word: string; syl: string[] }

function w(emoji: string, split: string): Word {
  const syl = split.split('-');
  return { emoji, word: syl.join(''), syl };
}

export const grade1Words: Word[] = [
  w('🚗', 'av-to'), w('🍍', 'a-na-nas'),
  w('🍌', 'ba-na-na'), w('🎈', 'ba-lon'), w('🔋', 'ba-te-ri-ja'),
  w('🎪', 'cir-kus'),
  w('🐝', 'če-be-la'), w('🍫', 'čo-ko-la-da'), w('🧅', 'če-bu-la'), w('👞', 'če-velj'),
  w('🌳', 'dre-vo'), w('🦖', 'di-no-za-ver'), w('🎁', 'da-ri-lo'),
  w('⛰️', 'go-ra'), w('🍄', 'go-ba'),
  w('🏠', 'hi-ša'),
  w('🍎', 'ja-bol-ko'), w('🥚', 'jaj-ce'), w('🍓', 'ja-go-da'),
  w('🐍', 'ka-ča'), w('🐄', 'kra-va'), w('🎩', 'klo-buk'), w('🚲', 'ko-lo'), w('🐐', 'ko-za'), w('🌽', 'ko-ru-za'),
  w('🐪', 'ka-me-la'), w('☕', 'ka-va'), w('🧢', 'ka-pa'), w('🎸', 'ki-ta-ra'),
  w('🦁', 'lev'), w('🌙', 'lu-na'), w('🦊', 'li-si-ca'), w('🍋', 'li-mo-na'), w('🦙', 'la-ma'),
  w('🐱', 'mač-ka'), w('🐭', 'miš'), w('🦋', 'me-tulj'), w('🐻', 'med-ved'), w('🥩', 'me-so'), w('🧲', 'ma-gnet'),
  w('🥭', 'man-go'), w('🏍️', 'mo-tor'),
  w('👃', 'nos'),
  w('👁️', 'o-ko'), w('🐑', 'ov-ca'), w('☁️', 'ob-lak'),
  w('🐶', 'pes'), w('🍕', 'pi-ca'), w('🕷️', 'pa-jek'), w('🦜', 'pa-pi-ga'), w('🍅', 'pa-ra-diž-nik'),
  w('🐟', 'ri-ba'), w('🌹', 'ro-ža'), w('🦆', 'ra-ca'), w('🚀', 'ra-ke-ta'), w('🤖', 'ro-bot'), w('✋', 'ro-ka'),
  w('☀️', 'son-ce'), w('🦉', 'so-va'), w('🍦', 'sla-do-led'), w('🐘', 'slon'),
  w('⛺', 'šo-tor'), w('🧣', 'šal'),
  w('🎂', 'tor-ta'), w('🎒', 'tor-ba'), w('🐯', 'ti-ger'), w('☎️', 'te-le-fon'), w('📺', 'te-le-vi-zor'),
  w('🕒', 'u-ra'), w('👂', 'u-ho'),
  w('🚂', 'vlak'), w('🐺', 'volk'),
  w('🦢', 'la-bod'), w('🎭', 'ma-ska'), w('🧱', 'o-pe-ka'), w('🫑', 'pa-pri-ka'),
  w('📻', 'ra-di-o'), w('🪓', 'se-ki-ra'), w('🏺', 'va-za'), w('🚩', 'za-sta-va'),
  // animals
  w('🦘', 'ken-gu-ru'), w('🐔', 'ko-koš'), w('🦌', 'je-len'), w('🦏', 'no-so-rog'), w('🦝', 'ra-kun'),
  w('🐼', 'pan-da'), w('🐨', 'ko-a-la'), w('🐬', 'del-fin'), w('🐙', 'ho-bot-ni-ca'), w('🐢', 'žel-va'),
  w('🐊', 'kro-ko-dil'), w('🐿️', 've-ve-ri-ca'), w('🐹', 'hr-ček'), w('🦇', 'ne-to-pir'), w('🐜', 'mrav-lja'),
  w('🦩', 'fla-min-go'), w('🐧', 'pin-gvin'), w('🐒', 'o-pi-ca'), w('🦫', 'bo-ber'), w('🐛', 'go-se-ni-ca'),
  w('🦟', 'ko-mar'),
  // fruit
  w('🍐', 'hruš-ka'), w('🍒', 'češ-nja'), w('🍑', 'bres-kev'), w('🍇', 'groz-dje'), w('🍉', 'lu-be-ni-ca'),
w('🥝', 'ki-vi'), w('🥥', 'ko-kos'), w('🍊', 'po-ma-ran-ča'), w('🫐', 'bo-rov-ni-ca'),
  // vegetables
  w('🥕', 'ko-re-nje'), w('🥒', 'ku-ma-ra'), w('🥔', 'krom-pir'), w('🧄', 'če-sen'), w('🥦', 'bro-ko-li'),
  w('🥬', 'so-la-ta'), w('🎃', 'bu-ča'),
  w('⭐', 'zvez-da'), w('🐰', 'za-jec'), w('🦓', 'ze-bra'), w('🐉', 'zmaj'),
  w('🐸', 'ža-ba'), w('🦒', 'ži-ra-fa'), w('⚽', 'žo-ga'), w('🥄', 'žli-ca'),
  // more words to link in the chains, many for the letters few words start with (a, o, e, i)
  w('🚌', 'av-to-bus'), w('🥑', 'a-vo-ka-do'), w('🧑‍🚀', 'as-tro-navt'), w('👼', 'an-gel'),
  w('🦅', 'o-rel'), w('🪟', 'ok-no'), w('🔥', 'o-genj'), w('👓', 'o-ča-la'),
  w('🦄', 'sa-mo-rog'), w('🪡', 'i-gla'), w('1️⃣', 'e-na'),
  w('🔪', 'nož'), w('🧀', 'sir'), w('🧂', 'sol'), w('🪑', 'stol'), w('🍚', 'riž'), w('☂️', 'dež-nik'),
  w('👅', 'je-zik'), w('🔑', 'ključ'), w('⚓', 'si-dro'),
  w('🛣️', 'ce-sta'), w('🧙', 'ča-rov-nik'), w('👨‍🚒', 'ga-si-lec'), w('🍭', 'li-zi-ka'),
];

/** School things (the school supplies exercise): the word as the child should say it. */
export interface Thing { emoji: string; word: string }

export const grade1Supplies: Thing[] = [
  { emoji: '✂️', word: 'škarje' }, { emoji: '✏️', word: 'svinčnik' }, { emoji: '🎒', word: 'šolska torba' },
  { emoji: '📓', word: 'zvezek' }, { emoji: '📏', word: 'ravnilo' }, { emoji: '🖌️', word: 'čopič' },
];

/** People for "vikaš or tikaš": `formal` = an adult you do not know well (vikaš), else family and friends (tikaš). */
export interface Person { emoji: string; word: string; formal: boolean }

export const grade1People: Person[] = [
  { emoji: '👩‍🏫', word: 'učiteljica', formal: true }, { emoji: '👩‍⚕️', word: 'zdravnica', formal: true },
  { emoji: '👮', word: 'policist', formal: true }, { emoji: '👨‍🚒', word: 'gasilec', formal: true },
  { emoji: '👩‍🍳', word: 'kuharica', formal: true }, { emoji: '👨‍🔧', word: 'mehanik', formal: true },
  { emoji: '👬', word: 'prijatelja', formal: false }, { emoji: '👦', word: 'brat', formal: false },
  { emoji: '👧', word: 'sestra', formal: false }, { emoji: '👵', word: 'babica', formal: false },
  { emoji: '👴', word: 'dedek', formal: false }, { emoji: '👶', word: 'dojenček', formal: false },
];

/** The two bins of "vikaš or tikaš". */
export const grade1Forms = { formal: 'VIKAŠ', informal: 'TIKAŠ' } as const;
