# School: Slovene exercise ideas (grade 1)

Ideas 1-8 are built (see `school.md`: 3+4 merged into `SyllableMatch`, 6 into `SyllableCount`, 2 and 8 share `BinSort`); the "more ideas" list is not. Original brainstorm: Each idea is meant to be implemented in its own session, so each one lists
what it needs. Source: the official grade 1 workbook (pages 8, 15, 32, 34, 38, 39, 40, 41) plus a few extras.
Conventions to follow when implementing: `docs/minigames/school.md` and the `school` skill (an exercise = a `Stage`
in the course, 5 rounds, `starsFor(misses)`, `win(stars, { pay: schoolCoins(stars) })`, texts in `school.*`, words in
`src/i18n/lessons/`).

## What the workbook does (and what we can borrow)

The pages are almost all **phonological awareness**: hearing the sounds inside a spoken word, with pictures and no
reading. Four skills, in the order the book teaches them:

1. Syllable count (p. 34, 38): clap the word, colour as many circles as syllables.
2. Long and short words (p. 32): sort pictures by how long the word sounds.
3. Initial syllable (p. 39, 41): same start (ZAJEC / ZASTAVA), colour the circles of matching words alike.
4. Final syllable (p. 40): same end (KAPA / PIPA), underline the matching pictures. Then the word chain (p. 41):
   each word starts with the syllable the previous one ended on (JABOLKO -> KO-LO -> LO-PAR ...).

Plus vocabulary pages: school supplies (p. 8, "name what you see") and people you address formally or
informally (p. 15, vikaš/tikaš, a real Slovene grammar point).

Paper mechanics (colour a circle, underline, stick a sticker, draw) become taps, drags and tapping-along. A
phonological exercise shows the syllables as upper case text, which the kids can read (see "Decisions").

## Shared groundwork (do once, first)

- **Syllable data.** Extend `Word` in `lessons/grade1Slovene.ts` with `syl: string[]` (`['ja','bol','ko']`). Almost every
  idea below needs it. Syllabification is by hand, in one test that checks `syl.join('') === word`. Slovene watch-outs:
  syllabic **r** counts as a vowel (`krt`, `prst`, `smrt` = 1 syllable), `pes`, `miš`, `lev`, `nos`, `vlak`, `volk`, `šal` are 1.
- **Bigger word pool with a `tags`/`group` field** (animal, food, clothes, school, family, ...) for the sorting ideas.
  The existing list is ~50 words picked for first letters; the new ideas want ~120.
- **Emoji ambiguity rule stays** (see the header of `grade1Words`): a picture must have exactly one fitting word.
  Fox 🦊 is fine (lisica), "bird" is not. Where emoji run out (schoolbag, ruler, sharpener) draw SVGs in `src/art`,
  or leave the idea out of the first pass.
- **Pictures as a component.** Every idea shows cards. One shared `WordCard` (emoji on a rounded card, optional
  label, tappable, can shake/bounce/flip) saves a lot of repeated code; extract it with the first idea built.
- **Audio.** `sfx.ts` is synth only. Speech via `speechSynthesis` with `lang: 'sl-SI'` is possible but iPad voice
  availability is uncertain; since the kids read capitals, every idea is built to play by eye and speech is a bonus.

## The ideas

Order is the suggested build order (easy and highest value first). Difficulty is for a 6-7 year old.

### 1. Clap the syllables  (`SyllableCount`, p. 34, 38)

- **Play:** one big picture; below it a row of 4 empty circles. The kid taps a drum/clap button once per syllable
  (each tap lights a circle and plays a pop); a "Done" tick checks it. The word is shown after, split `JA - BOL - KO`
  with a bounce per chunk.
- **Rounds:** 5 words, mix of 1 to 4 syllables, growing in length across rounds. Wrong count = miss.
- **Variant (p. 38, second task):** a die of 1-4 pips is shown; the kid picks the picture (of 3) whose word has that
  many syllables.
- **Needs:** `syl`; a clapping sfx. No speech required if the chunks are shown after the answer.
- **Difficulty:** easy. Lowest risk, and the foundation for 2, 3, 4, 5.

### 2. Long or short word  (`LongShort`, p. 32)

- **Play:** a conveyor (or a stack) of picture cards; two bins, a long caterpillar and a short worm. Drag or tap each
  card into the right bin. 8 to 10 cards per play.
- **Rule to settle with the teacher:** the book's grey lines suggest long = 3+ syllables, short = 1 to 2, but it is
  fuzzier on paper. Safest rule for the game: **short = 1 syllable, long = 3 or more, and never use 2-syllable words.**
- **Needs:** `syl`. Sorting scene with two drop zones (use the dragging helpers in `core/touch.ts`).
- **Difficulty:** easy-medium.

### 3. Same start  (`SameStart`, p. 39, "povej besedo ki ima enak začetni zlog kot SOVA")

- **Play:** the owl says "SO-va", a card shows the syllable `SO`. Three pictures: tap the one that starts with the same
  syllable (`SO-nce`, not `ZE-bra`, `ZA-jec`).
- **Rounds:** 5, then a harder mode: 6 cards in a grid, tap **all** that start with the target syllable
  (the page's colour-matching, as "which cards belong to the same colour group").
- **Needs:** `syl`, and word groups that share a first syllable. Candidate groups (all with unambiguous emoji):
  `ZA` (zajec, zastava, zaboj), `KO` (kolo, koruza, kokoš), `SO` (sova, sonce), `PA` (pajek, palica), `RA` (raca, raketa),
  `ME` (medved, metulj), `KA` (kača, kapa), `MA` (mačka, maska), `BA` (banana, balon), `ŽI` (žirafa), `LI` (lisica, limona).
  Distractors must start with a different syllable but possibly the same **letter** (`ZEbra` vs `ZAjec`) since that
  is the whole lesson.
- **Difficulty:** medium. It is the "first letter" exercise one level up (sound -> syllable).

### 4. Same ending / rhyme  (`SameEnd`, p. 40, KAPA / PIPA)

- **Play:** two example cards at top (`KAPA`, `PIPA`) with the shared `PA` highlighted red. Below, 6 pictures: tap
  those whose word ends on the same syllable as the highlighted target. Each found one flies up and snaps beside the
  example. (The book underlines in colour; a fish swimming in is not needed, a simple snap + sound is.)
- **Rounds:** 5 targets, each with 2 matches among 6 cards.
- **Needs:** `syl`, end-syllable groups. Candidates: `-PA` (kapa, pipa), `-CA` (raca, ovca, žlica), `-BA` (riba, žaba),
  `-VA` (sova, krava), `-LA` (čebela, vila). Pick and **verify each by syllable split** when building, not by sound.
  Note Slovene spelling vs sound (`pes` / `les` rhyme, `kapa` / `žaba` do not): group by the **written last syllable**.
- **Difficulty:** medium. Do after 3 (same engine, other end of the word): build 3 and 4 as one
  `SyllableMatch` scene with a `{ part: 'start' | 'end' }` data field, as the CLAUDE.md note about reusing scenes
  with different `data` suggests.

### 5. Word chain  (`WordChain`, p. 41, the apple)

- **Play:** a chain of 5 boxes, the first filled (apple, `JA-BOL-KO`). The last syllable `KO` pulses. The kid picks,
  from a tray of 6 pictures, the one that **starts** with `KO` (`KO-lo`) and drops it in the next box; then continues
  from `LO`... until 5 boxes are full. Dead-end cards in the tray are the distractors; a wrong drop is a miss.
- **Needs:** `syl`, and an authored set of **chains** (a word list + the tray), not generated, so there is always a
  valid solution: e.g. `ja-BOL-ko -> KO-lo -> LO-pa-ta` and so on. Needs ~6 hand-built chains, each starting from a
  different word, checked in a unit test (every link: `last(prev) === first(next)`, tray has exactly one valid pick).
- **Difficulty:** hard, the capstone of the syllable line. Good as a "boss" exercise.

### 6. Count and match to a die  (`DieSyllables`, p. 38, task 2)

- **Play:** a die with 1 to 3 pips; a drawing space (3 boxes). Instead of drawing, the kid **picks** from a shelf of
  cards the one with that syllable count, one box per die. (Drawing is the paper activity; a pick is the digital one.)
- **Maybe merged into 1 as its variant**, because they share all data and scene code. Keep separate only if 1 gets too
  busy.

### 7. School supplies bingo  (`SchoolSupplies`, p. 8)

- **Play:** 3x3 board of supplies (škarje, lepilo, radirka, čopič, barvice, svinčnik, torba, zvezek, ...). The game
  names one ("Poišči ŠKARJE"); tap it. Three in a row = round done. 5 rounds with smaller sets, then add words.
- **Needs:** new tag `school`; **art is the blocker**: the emoji for scissors ✂️, pencil ✏️, backpack 🎒, notebook 📓, ruler 📏,
  paintbrush 🖌️ exist, but eraser, glue stick, sharpener, palette, crayons do not, so either draw SVGs
  (`school-glue.svg`, `school-eraser.svg`, ...) or restrict the first version to the 6 emoji above.
- **Variant:** "Kaj še imaš?" (what do you still have): tick a checklist of what is in your bag. This one is a
  conversation prompt, not worth an exercise.
- **Difficulty:** easy, but the vocabulary is the content, so add words with the article: `svinčnik`, `šolska torba`.

### 8. Vikaš or tikaš  (`FormalInformal`, p. 15)

- **Play:** people cards (učiteljica, natakarica, zdravnica, hišnik, pleskar = **VIKAŠ**; prijatelja, brat, sestra, babica,
  dojenček = **TIKAŠ**). Two big circles, red and green; drop each card on its circle. The book's rule: a person you
  *vikaš* gets red, a person you *tikaš* gets green.
- **Needs:** emoji for people are fine (👩‍🏫 👩‍🍳 👩‍⚕️ 👨‍🔧 🧑‍🎨 👬 👦 👧 👵 👶). Need a one-line, translated explanation
  on the scene: "Vikaš odrasle, ki jih ne poznaš dobro. Tikaš družino in prijatelje." Careful with **babica**: the book
  has green (tikaš); keep that.
- **Difficulty:** easy. Cultural/grammar value, not phonological; a good change of pace in the course.

## More ideas (not from the book, same skills)

Smaller ideas that reuse the groundwork above; only worth a session after the main ones exist.

- **Odd one out** (`OddOneOut`): four pictures, three start (or end) with the same syllable, tap the intruder.
  Generated from the same data as 3 and 4 (no new content). Quick to add.
- **Syllable builder:** the word `JA-BOL-KO` split into scrambled tiles over a picture; drag the tiles in order.
  Teaches ordering of syllables, a step towards reading. Needs `syl` only.
- **Syllable memory:** pairs of cards, one a picture and one the first (or last) syllable; flip two, match them.
  Memory-game feel, replayable, great for a spare 5 coins.
- **Hunt for the sound:** a scrolling scene of ~12 objects; "Najdi vse, kar se začne na ZA": tap them all in time.
  An action cousin of 3, fits the town's arcade feel.
- **Rhyme the monster:** a monster throws a word; the kid shoots (taps) the rhymes out of a falling set. Same data as 4,
  different shell, a good optional course.
- **Count the sounds:** one level deeper (how many sounds in `MIŠ`: 3). Only when the syllable line works; Slovene letters
  mostly equal sounds, but `lj`, `nj`, `dž` digraphs need care, so low priority.

## Content checklist for each build

- [ ] Words used have an unambiguous emoji (or an SVG) and a hand-checked `syl` split.
- [ ] A unit test next to the logic: syllable split joins to the word; group membership (start/end) is correct;
      chain links are valid; every round has exactly the expected number of right answers.
- [ ] Instruction text in `school.*` in `en.ts` and `sl.ts`; lesson words only in `i18n/lessons/`.
- [ ] Show the syllables after an answer (`JA - BOL - KO`) so the exercise teaches even when audio is off.
- [ ] Update `docs/minigames/school.md` ("Exercises so far") in the same commit.

## Decisions

- **Reading level:** the kids read UPPER CASE letters. Words, syllables and instructions are shown in upper case
  (`JA - BOL - KO`, `SO`), so a text-only exercise works with no speech at all; speech stays an optional extra.
  Render lesson words with `toUpperCase()` (careful: `č š ž` upper-case fine, no special cases in Slovene).
- **Pictures:** emoji wherever one is unambiguous, otherwise an SVG in `src/art` (`school-<word>.svg`, English file
  names). A word with neither is left out of the pool. Idea 7 (school supplies) therefore needs a small SVG set:
  eraser, glue stick, sharpener, palette, crayons, ruler, pencil case; scissors, pencil, backpack, notebook, brush have emoji.

## Open questions (ask before building)

1. **Long vs short rule** (idea 2): the book's definition is not on the pages we have. Ask the teacher, or use the
   1-vs-3+ rule above.
2. **Order of courses.** Suggested course split inside Grade 1 Slovene: *Letters* (existing First letter), *Syllables*
   (1, 2, 3, 4, 5, odd one out), *Words* (7, 8). Confirm before the first course file is made.
