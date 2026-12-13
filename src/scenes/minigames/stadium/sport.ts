import Phaser from 'phaser';
import { W } from '../../../core/layout';
import { text } from '../../../core/touch';
import { outlined } from '../../../core/ui';

/** A word that pops up in the middle and fades: "GOAL!", "Saved!". */
export function shout(scene: Phaser.Scene, s: string, color = '#ffffff', y = 650): void {
  const label = outlined(text(scene, W / 2, y, s, 130), color, 16).setDepth(2000).setScale(0);
  scene.tweens.add({ targets: label, scale: 1, duration: 220, ease: 'Back.out' });
  scene.tweens.add({ targets: label, alpha: 0, delay: 650, duration: 250, onComplete: () => label.destroy() });
}
