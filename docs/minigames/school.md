# School

A city building (the south row, on the second street below the bottom row; `SOUTH_BASE` in `city/town.ts`), entered like the stadium: stage `school`
(`series: 'school'`), scene `School`, journey `school` with `hub: 'School'`.

## Structure (`src/scenes/minigames/school/`)

```
curriculum.ts                 Grade / Course types, `grades`, `allExercises()`, coins (`schoolCoins`), `schoolNav`
School.ts                     the lobby: grades -> courses -> exercises, ◀ goes one level up (out of the grades: the town)
grades/<grade>/index.ts       a Grade { id, label, courses }
grades/<grade>/<course>/      index.ts (a Course with its exercises, each a normal Stage) + the exercise scenes and their logic/tests
src/i18n/lessons/*.ts         lesson material (words), not translated
```

`journeys.school.stages` is `allExercises()`, so an exercise has stars (`starsEarned('school', id)`), and finishing or ◀ returns to
`School`. `schoolNav` (module state) remembers the grade and course so the way back from an exercise lands on its list.

## Rules

- Each exercise pays up to 5 coins: `win(stars, { pay: schoolCoins(stars) })` -> 0/1/3/5 coins for 0/1/2/3 stars.
  (`win`'s `pay` takes a number as well as `true`.)
- Instructions and labels are translated (`school.*` in `en.ts` and `sl.ts`); lesson words are always Slovene and live in
  `src/i18n/lessons/`. A grade for English later is a separate grade with its own lesson file.

## Exercises so far

- Grade 1, Slovene, **First letter** (`FirstLetter`): a letter on the board, three emoji, tap the one whose word starts with it.
  5 rounds on different letters, a wrong tap is a miss (`starsFor(misses)`); the word shows under the right picture.
  Logic and word pool: `firstLetterLogic.ts`, `i18n/lessons/grade1Slovene.ts`.

Adding material: the `school` skill (`.claude/skills/school/SKILL.md`).
