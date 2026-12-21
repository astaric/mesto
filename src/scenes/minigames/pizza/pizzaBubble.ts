/** The guest's complaint: a speech bubble that shows, without words, what was wrong with the pizza. */
import Phaser from 'phaser';
import { INK } from '../../../core/theme';
import { text } from '../../../core/touch';
import type { Ingredient, Mistake } from './pizzaData';
import { HATCH } from './pizzaLayout';

/** More than this would be too much to take in; the rest shows on the next try. */
const MOST = 3;
const COL = 370;
const H = 320;
const X = HATCH.x + HATCH.w / 2 + 70;   // left edge
const Y = 70;                           // top
const ICON = 140;

export function mistakeBubble(scene: Phaser.Scene, all: Mistake[]): Phaser.GameObjects.Container {
  const shown = all.slice(0, MOST);
  const w = shown.length * COL + 40;
  const image = (x: number, y: number, key: string, size: number): Phaser.GameObjects.Image => {
    const img = scene.add.image(x, y, key);
    return img.setScale(size / Math.max(img.width, img.height));
  };
  const icon = (x: number, k: Ingredient, size = ICON) => image(x, 0, `pizza-ico-${k}`, size);
  const oven = (x: number) => image(x, 0, 'pizza-oven', ICON);
  const arrow = () => text(scene, 0, 0, '➜', 76).setColor('#5a3a22');

  const parts = (m: Mistake): Phaser.GameObjects.GameObject[] => {
    switch (m.kind) {
      case 'missing': {
        const plus = scene.add.circle(-95, 0, 46, 0x5dd39e).setStrokeStyle(8, INK);
        const list: Phaser.GameObjects.GameObject[] = [plus, text(scene, -95, -4, '+', 80).setColor('#ffffff'), icon(50, m.k)];
        if (m.n > 1) list.push(text(scene, 130, 80, `×${m.n}`, 56).setColor('#5a3a22'));
        return list;
      }
      case 'extra': return [icon(0, m.k, 170), image(55, 55, 'pizza-cross', 100)];
      case 'raw': return [icon(-105, m.k, 120), arrow(), oven(105)];    // into the oven with it
      case 'baked': return [oven(-105), arrow(), icon(105, m.k, 120)];  // only after the oven
      case 'order': return [icon(-105, m.first, 120), arrow(), icon(105, m.then, 120)];
    }
  };

  const bg = scene.add.graphics();
  bg.fillStyle(0xffffff).lineStyle(10, INK);
  bg.fillRoundedRect(0, 0, w, H, 60).strokeRoundedRect(0, 0, w, H, 60);
  bg.fillTriangle(4, 170, 4, 250, -85, 275);
  bg.lineBetween(3, 170, -85, 275).lineBetween(-85, 275, 3, 250);
  const cols = shown.map((m, i) => {
    const col = scene.add.container(20 + COL * (i + 0.5), H / 2, parts(m));
    if (i) bg.lineStyle(6, 0xe4d9c8).lineBetween(20 + COL * i, 50, 20 + COL * i, H - 50);
    return col;
  });
  const tap = text(scene, w - 40, H - 10, '👆', 84);
  scene.tweens.add({ targets: tap, y: H + 14, duration: 400, yoyo: true, repeat: -1 });
  return scene.add.container(X, Y, [bg, ...cols, tap]).setDepth(15);
}
