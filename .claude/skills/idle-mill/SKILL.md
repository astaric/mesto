---
name: idle-mill
description: Use when implementing or changing any part of the idle sawmill minigame (scene IdleMill, src/scenes/minigames/idle/, docs/minigames/idle*.md): the isometric world, forest and tapping, machines, forklifts, trucks, economy, upgrades, save, art. Gives the state of the experiment, the decisions already made and how to work and verify, so you do not have to guess what is being built. The part to implement is passed as the argument; if there is none, ask which step of idle-plan.md.
---

# Idle sawmill

An experimental idle (incremental) minigame in 2:1 isometric projection (scene `IdleMill`, city stage `idle`). **The part to implement is the skill's argument** (for example
"step 6 in `docs/minigames/idle-plan.md`"). If no part was given, ask which step of the plan.

## Read (do not survey the rest of the repo)

1. `docs/minigames/idle.md`: the overview: the chain, the decisions already made (do not re-ask them), open questions, and which of the docs below covers what.
2. Only the doc your task needs: `idle-layout.md` (grid, zones, cameras), `idle-rules.md` (logic, economy, dialogs, save) or `idle-art.md` (how things are drawn).
3. `docs/minigames/idle-plan.md`: what is done and what is next. Tick off what you finish.
4. `docs/new-minigame.md` only if you need a helper from the shared UI list.

What exists is in the code and the plan, not here: the whole line runs (forest to sale), with upgrades, more machines, three rows and a save. Some things are still placeholder blocks.
The plan's older notes can be out of date (the last entries and `idle-rules.md` win; the code wins over both).

## Traps

- **Two cameras** (`IdleMill.ts`): the main one shows the world (scrolls and zooms), a second one shows only the HUD. Any new world object goes in the world layer and is ignored by the
  HUD camera (`ui.ignore(obj)`); any new HUD object is ignored by the main camera (`cam.ignore(obj)`).
- A world tap handler must ignore a pointer that has moved past the drag threshold, and a HUD tap must not also act on the world.
- Rules and numbers go in Phaser-free modules (`idleData.ts`, `idleLogic.ts`, `*Pose.ts`, `idleTransfer.ts`, `idleLayout.ts`, `idleIso.ts`) with vitest tests next to them; the other
  modules only draw and wire input. Never import Phaser in the logic files.
- Proposed values for open questions go in data tables and into the matching doc.

## Verify

`npm run build` and `npm test` pass AND you looked at it in the browser: `preview_start` with name `dev`. To open the scene directly, wait about 3.5 s after load for Boot to finish, then run
in the page `window.__game.scene.getScenes(true).forEach(s => s.scene.start('IdleMill'))` (earlier gets overwritten by the Title scene). `__game.scene.getScene('IdleMill').speed = 8` speeds
up the clock. The pane runs at about 1 fps while hidden, so front the tab first. Check the console for errors and screenshot what you changed. The only check left to the user is the iPad.

## When you finish

Keep the matching `idle*.md` in step with the code, commit as `CLAUDE.md` says, and tell the user what you did, what you could not verify, and which numbers you invented.
