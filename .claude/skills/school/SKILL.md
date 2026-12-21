---
name: school
description: Use when adding or changing material in the school building of this game (a new grade, course or exercise, the lesson words, the school's lobby). Gives the layout of src/scenes/minigames/school and the steps to add each level.
---

# Adding school material

Read `docs/minigames/school.md` first (structure, rules, coins). The school is a stage group (`groups.school`) with its own lobby
scene `School`: grade, then course, then the exercises of that course. An exercise is an ordinary stage scene.

## Add an exercise to an existing course (the usual job)

1. Scene `src/scenes/minigames/school/grades/<grade>/<course>/<Name>.ts`: `class Name extends StageScene`, key = class name.
   Copy the shape of `grades/grade1/letters/FirstLetter.ts` (rounds, `counter`, `hudTitle`, `starsFor(misses)`).
   End with `this.win(stars, { pay: schoolCoins(stars) })` (`curriculum.ts`): up to 5 coins, 5 for 3 stars. Do not use `pay: true`.
2. Rules and randomness in a Phaser-free `<name>Logic.ts` next to it, with `<name>Logic.test.ts` (inject `rng`, as `firstLetterLogic.ts`).
3. Add the class to `school/scenes.ts`, and its name to `Scenes` and `art` (`[]`) in `school/game.ts`.
4. Add `{ id: '<grade>-<course>-<name>', scene, icon, label }` to the course's `exercises` in `grades/<grade>/<course>/index.ts`.
   Ids are unique in the whole school (a test checks). `icon` is a texture key from `src/art` (English file name).
5. Text: `label` (`school.<g>.<course>.<name>`) and the scene's instruction (`school.<name>.title`) in **both** `school/en.ts` and `school/sl.ts`.
6. Lesson material (words, sentences, numbers shown to the child) is **not** translated: it lives in `src/i18n/lessons/<grade><Course>.ts`
   (the only Slovene allowed besides the `sl.ts` files), never in `en.ts`/`sl.ts`. Only instructions and button text go through `t()`.
   When picking emoji, make sure no two words in a pool could be named by the other's emoji.
7. `npm run build`, `npm test`, play it (`preview_start` `dev`, walk into the school, or use the Minigames list), commit.

## Add a course to a grade

New folder `grades/<grade>/<course>/` with `index.ts` exporting a `Course` (`id`, `label`, `icon`, `exercises`); add it to the
grade's `courses` in `grades/<grade>/index.ts`; text `school.course.<id>` in both languages; art for the icon. The lobby lists
courses by itself.

## Add a grade

New folder `grades/<grade>/` with `index.ts` exporting a `Grade` (`id`, `label`, `courses`); add it to `grades` in
`curriculum.ts`; text `school.<grade>` in both languages. The lobby shows one card per grade (three per row; a fourth grade
needs no code but check the layout). A grade in another language (English) is a new grade with its own lesson file.

## Do not

- Do not touch `town.ts`: the school's stages come from `curriculum.ts` by themselves.
- Do not reset per-play state in `create()`: set it in field initialisers (every play is a new scene object).
- Keep the doc `docs/minigames/school.md` current in the same commit.
