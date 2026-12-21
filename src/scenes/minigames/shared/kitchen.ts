import Phaser from 'phaser';
import { W, BLEED } from '../../../core/layout';

/** A chequered tile wall from the top of the screen down to `height` (kitchen and pizzeria share it). */
export function tiledWall(scene: Phaser.Scene, height: number, light: number, dark: number, tileH = 128): void {
  // reaches past the screen's sides and top (`BLEED`)
  const g = scene.add.graphics();
  const cols = Math.ceil(BLEED / 128), rows = Math.ceil(BLEED / tileH);
  for (let row = -rows; row * tileH < height; row++) {
    for (let col = -cols; col * 128 < W + BLEED; col++) {
      g.fillStyle((col + row) % 2 ? light : dark).fillRect(col * 128, row * tileH, 128, tileH);
    }
  }
}

/** A puff of steam that rises and fades. */
export function puff(scene: Phaser.Scene, x: number, y: number, delay = 0): void {
  const p = scene.add.circle(x, y, Phaser.Math.Between(22, 44), 0xffffff, 0.8).setStrokeStyle(4, 0xdddddd).setDepth(4).setAlpha(0);
  scene.tweens.add({ targets: p, alpha: { from: 0.9, to: 0 }, y: y - 210, scale: 1.8, duration: 900, delay, onComplete: () => p.destroy() });
}
