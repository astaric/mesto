# School

A city building (the south row, on the second street below the bottom row; `SOUTH_BASE` in `city/town.ts`), entered like the stadium: stage `school`
(`inside: ['school']`), scene `School`, group `school` with `lobby: 'School'`.

## Structure (`src/scenes/minigames/school/`)

```
curriculum.ts                 Grade / Course types, `grades`, `allExercises()`, coins (`schoolCoins`), `schoolNav`
School.ts                     the lobby: grades -> courses -> exercises, ◀ goes one level up (out of the grades: the town)
grades/<grade>/index.ts       a Grade { id, label, courses }
grades/<grade>/<course>/      index.ts (a Course with its exercises, each a normal Stage) + the exercise scenes and their logic/tests
src/i18n/lessons/*.ts         lesson material (words), not translated
```

`groups.school.stages` is `allExercises()`, so an exercise has stars (`starsEarned('school', id)`), and finishing or ◀ returns to
`School`. `schoolNav` (module state) remembers the grade and course so the way back from an exercise lands on its list.

## Rules

- Each exercise pays up to 5 coins: `win(stars, { pay: schoolCoins(stars) })` -> 0/1/3/5 coins for 0/1/2/3 stars. The word chain adds one coin for each word beyond five (`bonusCoins`).
  (`win`'s `pay` takes a number as well as `true`.)
- Instructions and labels are translated (`school.*` in the school folder's `en.ts` and `sl.ts`); lesson words are always Slovene and live in
  `src/i18n/lessons/`. A grade for English later is a separate grade with its own lesson file.

## Exercises so far

Grade 1 has three courses (folders under `grades/grade1/`). Word data (`i18n/lessons/grade1Slovene.ts`): `Word { emoji, word, syl }`
with a hand-made syllable split (a test checks it joins to the word), school supplies, and people for vikaš/tikaš. Shared Phaser-free helpers:
`schoolUtil.ts` (`shuffle`, `sylOf`, `sylLabel`), `testUtil.ts` (`seeded` rng for tests); the shared picture card is `WordCard.ts`.
Every exercise is 5 rounds (the sorts 8), a wrong tap is a miss (`starsFor(misses)`), and syllables show as `JA - BOL - KO` after an answer (not in the word chain or same start / ending).

- **Letters** (`letters/`), **First letter** (`FirstLetter`): a letter, three emoji, tap the one whose word starts with it (`firstLetterLogic.ts`). **Letter chain** (`WordChain`, `by: 'letter'`): the word chain below, linked by the last and first letter.
- **Syllables** (`syllables/`), from the workbook (see `school-ideas.md`):
  - **Clap the syllables** and **Syllable dice** (`SyllableCount`, `data.mode` `clap`|`die`): clap once per syllable and tick;
    or pick the word whose syllable count equals a die (`syllableCountLogic.ts`).
  - **Long or short word** (`BinSort`, `kind: 'length'`): sort cards into two bins; short = 1 syllable, long = 3+, two-syllable words never appear;
    tap a bin or drag the picture onto it (vikaš/tikaš is tap only) (`binSortLogic.ts`).
  - **Same start** / **Same ending** (`SyllableMatch`, `part: 'start'|'end'`): six pictures, pictures only (no letters), find the two that start (end)
    with the same syllable: the first tap marks a picture, the second judges the pair; groups are by the written syllable, one-syllable words are left out (`syllableMatchLogic.ts`).
  - **Word chain** (`WordChain`): the child first picks the first word out of six (each allows a chain of 4 or more); the chain's length is that of the longest one from that word, up to 8 different words, at most five boxes on screen (earlier ones slide out to the left); the child picks, from six pictures, a word that
    starts with the last syllable of the last picture. Up to three cards are right and the pick decides how the chain goes on; a word that fits but cannot reach the full length is not shown. Pictures only, no words or syllables written. Chains are found by search over the word list (`longestChain`), so adding words adds chains
    (`wordChainLogic.ts`, `nextStep` builds each tray after the previous pick).
- **Words** (`words/`): **School supplies** (`SchoolSupplies`, a named thing on the board, tap it among six; only the six that have an emoji)
  and **Vikaš or tikaš** (`BinSort`, `kind: 'formal'`: people cards into the red VIKAŠ / green TIKAŠ bin).

Not built from `school-ideas.md`: the "more ideas" list (odd one out, syllable builder, memory, hunt, rhyme monster, count the sounds).
A new word needs an unambiguous emoji and a checked `syl`; the data tests cover the rest.

Adding material: the `school` skill (`.claude/skills/school/SKILL.md`).
