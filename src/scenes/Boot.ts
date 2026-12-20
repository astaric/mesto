import Phaser from 'phaser';
import { prepareScene } from '../core/stages';
import { SCATTERED_LAYERS, splitPieces } from './minigames/pizzaScatter';

// Every SVG in src/art becomes a texture keyed by its filename. The sources are packed into the code, so a cold
// start makes one request instead of one per picture.
const svgs = import.meta.glob('../art/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

export class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }

  preload(): void {
    const bar = document.getElementById('loading-fill');
    this.load.on('progress', (done: number) => { if (bar) bar.style.width = `${Math.round(done * 100)}%`; });
    const urls: string[] = [];
    for (const [path, source] of Object.entries(svgs)) {
      const key = path.split('/').pop()!.replace('.svg', '');
      // Scattered pizza toppings are loaded as single pieces instead of the whole layer.
      const count = SCATTERED_LAYERS.get(key);
      for (const art of count ? splitPieces(key, source, count) : [{ key, svg: source }]) {
        // A blob URL: Phaser's loader takes data: URLs only as base64.
        const url = URL.createObjectURL(new Blob([art.svg], { type: 'image/svg+xml' }));
        urls.push(url);
        this.load.svg(art.key, url, { scale: 1.5 });
      }
    }
    this.load.once('complete', () => urls.forEach((u) => URL.revokeObjectURL(u)));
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
