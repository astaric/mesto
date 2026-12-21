// The `?check` page: run the scene check in the real game and write the result over it.
import type Phaser from 'phaser';
import { prepareScene } from '../core/stages';
import { checkScenes, type CheckedGame } from './checkScenes';
import { freshScene } from '../core/openScene';
import { isArt } from '../core/loadArt';
import { matchArt, SHARED_ART } from '../core/sceneArt';

export async function runSceneCheck(game: Phaser.Game): Promise<void> {
  const out = document.createElement('pre');
  out.id = 'scene-check';
  out.style.cssText = 'position:fixed;inset:0;margin:0;padding:16px;overflow:auto;background:#fff;color:#000;z-index:99;white-space:pre-wrap';
  document.body.appendChild(out);
  // Scenes may save while open: put the developer's own saves back afterwards.
  const saved = Object.entries(localStorage);
  game.loop.sleep();
  // A scene that draws a picture it did not load shows a green box without a word: report it.
  const get = game.textures.get.bind(game.textures);
  game.textures.get = (key) => {
    if (typeof key === 'string' && isArt(key) && !game.textures.exists(key)) console.warn(`picture not loaded: ${key}`);
    return get(key);
  };
  // As in the game, every scene that is opened is a new object (`core/openScene.ts`).
  const checkedGame: CheckedGame = {
    scene: { keys: game.scene.keys, start: (key, data) => freshScene(game.scene, key, data), stop: (key) => game.scene.stop(key) },
    step: (time, delta, draw) => {
      try {
        if (draw) game.step(time, delta);
        else game.headlessStep(time, delta);
      } finally {
        // A throw leaves the scene manager in the middle of its update, where it only queues stops and starts: the
        // broken scene would stay, the next ones would pile up and the tab would crash.
        (game.scene as unknown as { isProcessing: boolean }).isProcessing = false;
      }
    },
  };
  // What is thrown outside a step, such as by the `create()` that runs when a scene's pictures are ready.
  const uncaught = (e: ErrorEvent): void => console.error(e.error ?? e.message);
  window.addEventListener('error', uncaught);
  const { checked, problems } = await checkScenes(checkedGame, prepareScene, (scene, done, total) => {
    out.textContent = `Checking ${done + 1}/${total}: ${scene}`;
  }, {
    busy: () => game.scene.getScenes(false).some((s) => s.load.isLoading()),
    unload: () => {
      const shared = new Set(matchArt(SHARED_ART, game.textures.getTextureKeys()));
      // `-piece-`: the pizza toppings are textures of their own pieces.
      for (const key of game.textures.getTextureKeys()) {
        if (!shared.has(key) && (isArt(key) || key.includes('-piece-'))) game.textures.remove(key);
      }
    },
  });
  window.removeEventListener('error', uncaught);
  game.textures.get = get;
  localStorage.clear();
  for (const [key, value] of saved) localStorage.setItem(key, value);
  out.textContent = [
    `Scene check done: ${checked} scenes, problems: ${problems.length}.`,
    ...problems.map((p) => `${p.scene}: ${p.problem}`),
  ].join('\n');
}
