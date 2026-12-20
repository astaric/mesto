# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — Vite dev server on port 5173 (strict port, exposed on the LAN so an iPad can connect). Also configured as `dev` in `.claude/launch.json`.
- `npm run build` — `tsc --noEmit && vite build`. Type-checking is the only static check; there is no linter.
- `npm test` — Vitest (jsdom), `src/**/*.test.ts`, next to the code they cover. Only logic without Phaser is tested (rules, data tables, saves, journey flow, translations): whatever you add of that kind gets a test next to it. Data-integrity tests check that every texture key a table names is a file in `src/art` (`src/test/art.ts`), so a typo in a `DEFS`/`biomes`/`stages` row fails a test, not the player. Logic that should be tested goes in a module that does not import Phaser (that is why `motion.ts`, `director.ts`, `quests.ts`, `town.ts` and `pizzaData.ts` are separate); keep Phaser out of them.
- `npm run preview` — serve the production build (also `preview` in `.claude/launch.json`, port 4173).
- The latest commit's date/time and subject are injected at build/dev-start as `__BUILD_COMMIT__` (`define` in `vite.config.ts`, typed in `src/build-info.d.ts`) and shown faintly at the bottom of `Title`. In dev it only updates when the dev server restarts.
- Dev-only helpers: `?scene=<SceneKey>` in the URL (e.g. `?scene=PizzaMaker`) opens that scene straight away, `window.__game` exposes the Phaser game instance, `?debug` shows an FPS counter.
- **Scene check:** after changing a scene, shared UI, art keys or translations, open the dev server with `?check` (a few minutes) and expect `problems: 0`. It opens every scene with only its own pictures loaded, runs each for 3 s of game time and lists what threw or was logged (`src/dev/`). It does not tap anything and does not run on deploy.

## Workflow

- **Start of work:** always pull the latest `main` (`git pull`) before starting new work, so you do not build on a stale checkout and end up with merge conflicts.
- **Ownership:** all code and docs here are written by Claude; there are no manual edits to preserve. When a design is getting in the way, restructuring or rewriting it is on the table: don't work around it just to keep the diff small. Keep what players rely on (their saves and how the games play) unless the task changes it, and keep the tests passing. Propose a large rewrite before starting it.
- **Shared checkout:** other sessions may be working in the same folder. Changes you did not make are theirs: do not commit, stash, revert or overwrite them, and do not merge or rebase while they are uncommitted; say what is in the way and ask. Commit only your own files, by name. Sessions that change code side by side should each have their own worktree.
- **Edit files with the edit tools**, not with `sed` or Python one-offs in the shell, so each change shows as a diff. Scripts are for generating files (art) and for the same mechanical change across many files.
- Adding a minigame, stage or town building: follow `docs/new-minigame.md` (the `new-minigame` skill) instead of surveying the existing scenes.
- Always commit when you are done with a task (after `npm run build` and `npm test` pass). Don't wait to be asked.
- **One task per session:** when a request starts work that does not build on this session (another game area or a new batch after a finished one), or the session has finished several separate pieces, say so before starting and offer a new session with a handoff prompt that stands on its own: goal, files, decisions made, what done looks like. Use a fresh session, not a fork (a fork keeps the old context). If the user wants to stay, carry on and do not ask again for that request.
- **Record decisions in the repo:** preferences, taste and decisions that should outlast a session go into the docs, skills or this file, not into Claude's own memory, so everyone working on the game shares them. Art preferences: `docs/art-style.md`.
- **Language rule:** all code is English, always, even though the game's player-facing text is Slovene and the conversation may be too. That covers identifiers, comments, file names, scene keys, journey ids, enum/union values, texture keys and `src/art/*.svg` file names, storage keys and commit messages (e.g. `forest-mushroom.svg`, not `gozd-gobec.svg`; `'city'`, not `'mesto'`). The only Slovene allowed is in `src/i18n/sl.ts` (and the school's lesson material, which is not translated, in `src/i18n/lessons/`), and it must never double as a key, id or texture name. If a Slovene word shows up in code, rename it. The product name "Mesto" is the one exception: it is a brand name (manifest, `index.html`, package name, title screen).
- `W`/`H` (the design size) live in `src/core/layout.ts`; `src/main.ts` only builds the Game, so scenes can read them anywhere.
- Storage goes through `src/core/storage.ts` (`readItem`/`writeItem`/`readJson`/`writeJson`), never `localStorage` directly. A new saved key goes in `SAVE_KEYS` there (writing accepts no other), which also makes the reset erase it. A game's save module lives in the game's folder, not in `core/`.

## Architecture

Phaser 4 + TypeScript + Vite kids' game targeting iPad (installable via `public/manifest.webmanifest`). Player-facing text is Slovene by default with an English translation. **Details are in `docs/architecture.md`: read the section for what you are changing.** The map and the rules that always apply:

- **Canvas:** lay everything out in the 2048×1536 design area (`W`, `H` from `src/core/layout.ts`), scaled with `Phaser.Scale.FIT`. Every scene fills the screen, so draw backgrounds past the design area, anchor HUD to the screen edges and read `p.worldX/Y` (see `docs/architecture.md`, Screen size).
- **Scenes:** `src/scenes/registry.ts` is the single list, keyed by class name; a new scene is added there, not in `main.ts`.
- **Journeys and stages:** data-driven in `src/core/stages.ts`. The town is one journey (`city`): data in `scenes/city/town.ts`, drawing in `city/draw.ts`, controller in `CityHub.ts`.
- **Stage scenes** extend `StageScene` (`src/core/MiniGame.ts`), end with `this.win(stars)` and have the ◀ button. Do not call `scene.start` to leave.
- **Shared parts, do not hand-roll:** titles, counters, coins and win text (`core/ui.ts`, `stars.ts`), touch targets (`core/touch.ts`), the stick (`Joystick.ts`), colours and font (`theme.ts`).
- **Wallet:** one for the whole game (`core/profile.ts`); the reset erases every `SAVE_KEYS` entry.
- **Text:** never inline in a scene. Add the key to `src/i18n/en.ts` and `sl.ts` and call `t()` in `create()` or methods.
- **Assets:** every SVG in `src/art/` is a texture under its file name, loaded by the scenes listed for it in `core/sceneArt.ts` (a scene that draws a new picture lists it there); read `docs/art-style.md` before drawing. Sound is synthesised in `core/sfx.ts`; `unlockAudio()` must be called from a user tap.

**Minigames** (one doc each, read only the one you are changing): adding a new minigame, stage or building: `docs/new-minigame.md` (checklist, skeleton, helper table; the `new-minigame` skill points at it). Forest shooter and its weapons: `docs/minigames/forest.md`. Lookout hunt, rifles and the hound: `docs/minigames/hunt.md`. Pizzeria: `docs/minigames/pizzeria.md` (the `pizza` skill). Farm yard and barnyard games: `docs/minigames/barnyard.md`. Fishing boat (small and big nets): `docs/minigames/fishing.md`. Stadium (football, table tennis, martial arts, hockey, basketball, baseball): `docs/minigames/stadium.md`. School (grades, courses, exercises; the `school` skill): `docs/minigames/school.md`. Sawmill (a walkable mini town: a spinning axe chops the forest; saw, make, sell, shop; equipment and workers): `docs/minigames/sawmill.md`. Idle sawmill (scene `IdleMill`, an experimental isometric incremental game, separate from the sawmill; the `idle-mill` skill): `docs/minigames/idle.md`, which lists its layout, rules and art docs. Airport (a flight costs 100 coins, 1000 with a pet; it lands on a sea island): `docs/minigames/airport.md`. Time portal and Wild West (gold, oil, bandits, bank): `docs/minigames/west.md`. Ancient Rome (through the portal: a pottery, a smithy and an army on a big battlefield): `docs/minigames/rome.md`. Keep the matching doc up to date in the same commit as the code.

**No offline mode**: the game used to precache everything with a service worker, but that kept serving stale builds after a new deploy, so it was removed. `public/sw.js` is only a kill switch for devices that still have the old worker (it clears caches and unregisters itself), and `src/main.ts` also unregisters leftovers. Do not register a service worker again.

**Deploy**: `.github/workflows/deploy.yml` builds and publishes `dist/` to GitHub Pages on every push to `main` (repo Settings → Pages → Source must be "GitHub Actions"). Pages serves project sites from `/<repo>/`, so the build uses `base: './'` and every URL (index.html links, manifest) must stay relative; never add root-absolute (`/foo`) URLs.
