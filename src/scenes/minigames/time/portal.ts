import Phaser from 'phaser';
import { INK } from '../../../core/theme';

/** The time portal: a stone arch with a turning swirl in it, standing with its foot at (x, y). Depth is `y`. */
export function addPortal(scene: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Container {
  const g = scene.add.graphics();
  g.fillStyle(0xb9b2a3).fillRoundedRect(-160, -360, 320, 360, { tl: 160, tr: 160, bl: 0, br: 0 });
  g.lineStyle(8, INK).strokeRoundedRect(-160, -360, 320, 360, { tl: 160, tr: 160, bl: 0, br: 0 });
  g.fillStyle(0x2a1b5c).fillRoundedRect(-105, -300, 210, 300, { tl: 105, tr: 105, bl: 0, br: 0 });
  // the swirl turns inside a squashed holder, so it stays oval like the arch
  const swirl = scene.add.image(0, 0, 'portal-swirl').setScale(0.55);
  const holder = scene.add.container(0, -160, [swirl]).setScale(1, 1.25);
  scene.tweens.add({ targets: swirl, angle: 360, duration: 3000, repeat: -1 });
  scene.tweens.add({ targets: swirl, scale: 0.6, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
  return scene.add.container(x, y, [g, holder]).setDepth(y);
}
