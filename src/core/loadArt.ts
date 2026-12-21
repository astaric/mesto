import type Phaser from 'phaser';
import { W, H } from './layout';
import { INK } from './theme';
import { matchArt, SCENE_ART, SHARED_ART } from './sceneArt';
import { pieceKey, SCATTERED_LAYERS, splitPieces } from '../scenes/minigames/pizza/pizzaScatter';

// The sources are packed into the code, so showing a new picture needs no request.
const svgs = import.meta.glob('../art/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const sources = new Map(Object.entries(svgs).map(([path, source]) => [path.split('/').pop()!.replace('.svg', ''), source]));

export const isArt = (key: string): boolean => sources.has(key);

/** Queue on the scene's loader every one of the named pictures that is not a texture yet. */
function queue(scene: Phaser.Scene, names: readonly string[]): number {
  const urls: string[] = [];
  for (const key of names) {
    // Scattered pizza toppings are loaded as single pieces instead of the whole layer.
    const count = SCATTERED_LAYERS.get(key);
    if (scene.textures.exists(count ? pieceKey(key, 0) : key)) continue;
    const source = sources.get(key)!;
    for (const art of count ? splitPieces(key, source, count) : [{ key, svg: source }]) {
      // A blob URL: Phaser's loader takes data: URLs only as base64.
      const url = URL.createObjectURL(new Blob([art.svg], { type: 'image/svg+xml' }));
      urls.push(url);
      scene.load.svg(art.key, url, { scale: 1.5 });
    }
  }
  if (urls.length) scene.load.once('complete', () => urls.forEach((u) => URL.revokeObjectURL(u)));
  return urls.length;
}

/** For `Boot`. */
export function loadSharedArt(scene: Phaser.Scene): void {
  queue(scene, matchArt(SHARED_ART, sources.keys()));
}

/** For a scene's `preload()`: its own pictures, with a bar in the middle of the screen while they are made. */
export function loadSceneArt(scene: Phaser.Scene): void {
  const patterns = SCENE_ART[scene.scene.key as keyof typeof SCENE_ART];
  if (!queue(scene, matchArt(patterns, sources.keys()))) return;
  const w = W * 0.6;
  const frame = scene.add.rectangle(W / 2, H / 2, w, 40, 0xffffff).setStrokeStyle(6, INK);
  const fill = scene.add.rectangle(W / 2 - w / 2, H / 2, 1, 40, INK).setOrigin(0, 0.5);
  const progress = (done: number) => { fill.width = Math.max(1, w * done); };
  scene.load.on('progress', progress);
  scene.load.once('complete', () => {
    scene.load.off('progress', progress);
    frame.destroy();
    fill.destroy();
  });
}
