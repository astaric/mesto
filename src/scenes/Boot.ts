import Phaser from 'phaser';
import { prepareScene } from '../core/stages';
import { loadSharedArt } from '../core/loadArt';

export class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }

  /** Only what the title needs: every other scene loads its own pictures (`core/sceneArt.ts`). */
  preload(): void {
    const bar = document.getElementById('loading-fill');
    this.load.on('progress', (done: number) => { if (bar) bar.style.width = `${Math.round(done * 100)}%`; });
    loadSharedArt(this);
  }

  create(): void {
    document.getElementById('loading')?.remove();
    if (new URLSearchParams(location.search).has('debug')) {
      const el = document.createElement('div');
      el.style.cssText = 'position:fixed;top:4px;left:8px;font:bold 16px monospace;color:#000;z-index:9';
      document.body.appendChild(el);
      this.game.events.on('step', () => { el.textContent = `${Math.round(this.game.loop.actualFps)} fps`; });
    }
    // Dev server only: `?check` opens every scene in turn and lists what went wrong.
    if (import.meta.env.DEV && new URLSearchParams(location.search).has('check')) {
      // After this create() has returned: the check steps the game itself.
      window.setTimeout(() => void import('../dev/runSceneCheck').then((m) => m.runSceneCheck(this.game)));
      return;
    }
    // Dev server only: `?scene=PizzaMaker` opens that scene instead of the title.
    const wanted = import.meta.env.DEV ? new URLSearchParams(location.search).get('scene') : null;
    if (wanted && wanted !== 'Boot' && this.scene.manager.keys[wanted]) this.scene.start(wanted, prepareScene(wanted));
    else this.scene.start('Title');
  }
}
