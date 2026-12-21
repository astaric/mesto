# Architecture roadmap

From a design review on 2026-12-21. Keep the stack (Phaser, TypeScript, Vite, SVG art, synthesised sound, Phaser-free logic
with tests, typed translations, stage tables, `?check`) and change how scenes, screen layout and progress are organised,
piece by piece, not as a rewrite.

Items are done **one at a time, in this order, each in its own session**: most of them touch the same files. Every item keeps
players' saves and how the games play (unless the item says otherwise), keeps `npm run build`, `npm test` and `?check` clean,
updates the matching docs, and ticks its box here in the same commit as the last of its code.

- [x] **1. Keep progress.** Stars live only in memory, yet hunting rifles unlock by total stars, so closing the app loses
  them. Save the stars, and bring the separate saved keys under one versioned save that takes over existing saves. The
  hold-to-reload button still erases everything but the language.
- [x] **2. HUD in its own layer.** A HUD layer (for example a scene on top) instead of each scene juggling `screenRect`,
  `safeRect`, `pin`, `onView`, `followWorld` and `designOrigin`, and picking HUD objects out of the display list
  (`HuntLookout`, `IdleMill`).
- [x] **3. Fresh state for each play.** Phaser reuses scene objects, so every `create()` resets fields by hand. Make a new
  play start from fresh state by construction.
- [x] **4. Simpler navigation.** Replace `journey`, `sub`, `index`, `building`, `solo`, `series`, `hub` and `eras` with
  "open a game, get a result, go back where you came from".
- [x] **5. Self-contained game folders.** Each game declares its own stages, art, text and saves, so adding one does not
  touch six shared files, and `core/` does not import from games. Large: may be moved over one game at a time.
- [x] **6. Shared interactions.** Drag-and-drop, shops, popups and scrolling lists as common parts, like the joystick and
  counters. Weigh plain HTML over the canvas for text-heavy screens such as the school. (Weighed: stay on the canvas,
  `architecture.md`, Shared interactions.)
- [x] **7. Split the big scenes.** `HuntLookout`, `Sawmill`, `PizzaMaker`: separate simulation, drawing and input, so that
  play can be tested, taps included. (`architecture.md`, Simulation and scene.)
- [x] **8. Offline play again.** A service worker with a proper update step. The old one was removed because it kept
  serving stale builds; that must not happen again. (`architecture.md`, Offline play.)

## Other todos

- [x] **Faster `?check`.** It takes a few minutes. See whether it can be made quicker without missing problems. (It draws one
  frame in ten, the first and last included, and waits between scenes without timers.)
- [x] **New home screen icon on iOS.** A new picture for the game when it is added to the home screen
  (`public/icons/`, `index.html`, `public/manifest.webmanifest`). A little town; `icon-180.png` is rendered from
  `icon.svg` and must stay a full opaque square (iOS rounds the corners).

By hand, not a code item: check the frame rate in the town on the oldest iPad (a very large world drawn with vector
graphics; nothing measured yet).
