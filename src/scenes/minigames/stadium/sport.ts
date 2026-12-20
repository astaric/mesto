import Phaser from 'phaser';
import { W } from '../../../core/layout';
import { INK } from '../../../core/theme';
import { text } from '../../../core/touch';
import { outlined } from '../../../core/ui';
import { sfx } from '../../../core/sfx';
import type { Key } from '../../../i18n';
import { GameScene } from '../../../core/GameScene';

/** A word that pops up in the middle and fades: "GOAL!", "Saved!". */
export function shout(scene: Phaser.Scene, s: string, color = '#ffffff', y = 650): void {
  const label = outlined(text(scene, W / 2, y, s, 130), color, 16).setDepth(2000).setScale(0);
  scene.tweens.add({ targets: label, scale: 1, duration: 220, ease: 'Back.out' });
  scene.tweens.add({ targets: label, alpha: 0, delay: 650, duration: 250, onComplete: () => label.destroy() });
}

/** One child (against the computer) or two on the same iPad: set by the button in the stadium and the league. */
export const versus = { two: false };

/** The key of the banner that ends a two-player game: who won (team 0 red, team 1 blue) or a draw. */
export function verdict(red: number, blue: number): Key {
  return red > blue ? 'sport.redWins' : red < blue ? 'sport.blueWins' : 'sport.draw';
}

/** The 👤 / 👥 switch between one and two players; it flips `versus.two`. */
export function modeButton(scene: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Container {
  const bg = scene.add.rectangle(0, 0, 220, 130, 0xffffff, 0.85).setStrokeStyle(8, INK);
  const label = text(scene, 0, 0, versus.two ? '👥' : '👤', 90);
  const c = scene.add.container(x, y, [bg, label]).setSize(220, 130).setInteractive().setDepth(100);
  c.on('pointerdown', () => {
    versus.two = !versus.two;
    label.setText(versus.two ? '👥' : '👤');
    sfx.pop();
  });
  if (scene instanceof GameScene) scene.pin(c, x, y);
  return c;
}
