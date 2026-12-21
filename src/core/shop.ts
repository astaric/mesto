// What the weapon shops share: a tall card per weapon, how it looks once owned, and the answer to a tap. The rules are
// `rack.ts`; prices and buying are `priceTag()` and `pay()` in `ui.ts`.
import type Phaser from 'phaser';
import { INK, INK_CSS } from './theme';
import { sfx } from './sfx';
import { tapZone, text } from './touch';
import type { RackTap } from './rack';
import { t } from '../i18n';

const Y = 760;        // middle of a card
const H = 840;

export interface Card {
  bg: Phaser.GameObjects.Rectangle;
  gun: Phaser.GameObjects.Image;
}

/** A card `width` wide at `x`: the weapon's picture under its name (wrapped at `wrap`); the whole card is the target.
 *  What is under the picture (the price, `ownedLabel`) is the shop's. */
export function weaponCard(
  scene: Phaser.Scene, x: number, { width, wrap, name, tex }: { width: number; wrap: number; name: string; tex: string }, onTap: () => void,
): Card {
  const bg = scene.add.rectangle(x, Y, width, H, 0xffffff, 0.9).setStrokeStyle(10, INK);
  const gun = scene.add.image(x, 800, tex);
  gun.setScale(440 / gun.height);
  text(scene, x, 410, name, 52).setWordWrapWidth(wrap);
  tapZone(scene, x, Y, width, H).on('pointerdown', onTap);
  return { bg, gun };
}

/** Green with a heavier frame for the one taken along. */
export function paintCard(card: Card, equipped: boolean): void {
  card.bg.setFillStyle(equipped ? 0xc9f2b4 : 0xffffff, 0.92).setStrokeStyle(equipped ? 16 : 10, equipped ? 0x2f9e5b : INK);
}

/** "Yours" or "In hand", on a card that is owned. */
export function ownedLabel(label: Phaser.GameObjects.Text, equipped: boolean): void {
  label.setText(t(equipped ? 'shop.equipped' : 'shop.owned')).setColor(INK_CSS).setFontSize(equipped ? 52 : 60);
}

/** The card shakes: not for you (yet). */
export function refuse(scene: Phaser.Scene, card: Card): void {
  sfx.burp();
  scene.tweens.add({ targets: card.bg, x: card.bg.x + 14, duration: 50, yoyo: true, repeat: 3 });
}

/** The sound and movement that answer a tap. `poor` is left to the shop. */
export function answerTap(scene: Phaser.Scene, card: Card, tap: RackTap): void {
  if (tap === 'equipped') sfx.pop();
  else if (tap === 'locked') refuse(scene, card);
  else if (tap === 'bought') {
    sfx.coin(); sfx.chest();
    scene.tweens.add({ targets: card.bg, scaleX: 1.06, scaleY: 1.03, duration: 120, yoyo: true });
  }
}
