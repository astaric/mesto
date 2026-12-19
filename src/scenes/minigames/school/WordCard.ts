import Phaser from 'phaser';
import { INK } from '../../../core/theme';
import { text } from '../../../core/touch';

export const CARD_FILL = 0xffffff;
export const CARD_RIGHT = 0xb8f0b0;
export const CARD_WRONG = 0xffb8b8;

/** A picture card of the school exercises: an emoji on a rounded white card, with an optional caption under it
 *  (the word, or its syllables). Make it tappable with `.setInteractive()` + `on('pointerdown')`. */
export class WordCard extends Phaser.GameObjects.Container {
  readonly bg: Phaser.GameObjects.Rectangle;
  private readonly caption: Phaser.GameObjects.Text;
  private readonly side: number;

  constructor(scene: Phaser.Scene, x: number, y: number, side: number, emoji: string, caption = '') {
    super(scene, x, y);
    this.side = side;
    this.bg = scene.add.rectangle(0, 0, side, side, CARD_FILL).setStrokeStyle(10, INK);
    const pic = text(scene, 0, caption ? -side * 0.08 : 0, emoji, side * (caption ? 0.5 : 0.6));
    this.caption = text(scene, 0, side * 0.36, caption, side * 0.12).setVisible(caption !== '');
    this.add([this.bg, pic, this.caption]);
    this.setSize(side, side);
    scene.add.existing(this);
  }

  /** Show the caption under the picture (the word, or `JA - BOL - KO`). */
  showCaption(s: string): this {
    this.caption.setText(s).setVisible(true).setScale(1);
    const max = this.side - 40;
    if (this.caption.width > max) this.caption.setScale(max / this.caption.width);
    return this;
  }

  paint(fill: number): this { this.bg.setFillStyle(fill); return this; }

  /** A "no" wobble; the card goes red and back. */
  wrong(): void {
    this.paint(CARD_WRONG);
    this.scene.tweens.add({ targets: this, x: this.x + 18, duration: 50, yoyo: true, repeat: 3, onComplete: () => this.paint(CARD_FILL) });
  }

  /** A "yes": the card goes green and bounces. */
  right(): void {
    this.paint(CARD_RIGHT);
    this.scene.tweens.add({ targets: this, scale: 1.1, duration: 150, yoyo: true });
  }
}
