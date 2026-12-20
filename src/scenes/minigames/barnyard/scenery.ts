import type Phaser from 'phaser';
import { H, W, BLEED } from '../../../core/layout';
import { band } from '../../../core/ui';

/** The inside of a barn: a wooden wall down to `floorY`, then a floor of hay. */
export function barnInterior(scene: Phaser.Scene, floorY: number): void {
  band(scene, 180, floorY - 180, 0xe9965a);
  for (let x = -1920; x < W + BLEED; x += 160) scene.add.rectangle(x, 180, 12, floorY - 180, 0xc77a45).setOrigin(0);
  band(scene, floorY, H - floorY, 0xe8c27a);
  band(scene, floorY - 20, 36, 0xc99a55);
}

/** Open air: pale sky, grass from `horizonY` down. */
export function meadow(scene: Phaser.Scene, horizonY: number, grass = 0x6cd38a, edge = 0x58bf76): void {
  band(scene, horizonY, H - horizonY, grass);
  band(scene, horizonY - 20, 40, edge);
}

/** A plank under a row of things that have been collected. */
export function shelf(scene: Phaser.Scene, cx: number, y: number, width: number): void {
  scene.add.rectangle(cx, y, width, 26, 0xa0693a).setStrokeStyle(6, 0x5a3a22).setDepth(1);
}
