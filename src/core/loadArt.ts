import type Phaser from 'phaser';
import { W, H } from './layout';
import { INK } from './theme';
import { artOf, matchArt, pieceKey, piecesOf, SHARED_ART } from './sceneArt';

// The sources are packed into the code, so showing a new picture needs no request.
const svgs = import.meta.glob('../art/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const sources = new Map(Object.entries(svgs).map(([path, source]) => [path.split('/').pop()!.replace('.svg', ''), source]));

export const isArt = (key: string): boolean => sources.has(key);

/** Queue on the scene's loader every one of the named pictures that is not a texture yet. */
function queue(scene: Phaser.Scene, names: readonly string[]): number {
  const urls: string[] = [];
  for (const key of names) {
    // Some drawings (scattered pizza toppings) are loaded as single pieces instead of the whole.
    const cut = piecesOf(key);
    if (scene.textures.exists(cut ? pieceKey(key, 0) : key)) continue;
    const source = sources.get(key)!;
    for (const art of cut ? cut.split(key, source, cut.count) : [{ key, svg: source }]) {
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
  if (!queue(scene, matchArt(artOf(scene.scene.key), sources.keys()))) return;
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
