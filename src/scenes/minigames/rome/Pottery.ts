import Phaser from 'phaser';
import { W, BLEED } from '../../../core/layout';
import { StageScene } from '../../../core/MiniGame';
import { sfx } from '../../../core/sfx';
import { INK } from '../../../core/theme';
import { counter, hudTitle, type Counter } from '../../../core/ui';
import { t } from '../../../i18n';
import { POTS, finished, newPot, shape, type Pot } from './potteryLogic';

const CX = W / 2;
const TOP = 420;
const SLICE_H = 90;
const CLAY = 0xb8703f;
const FIRED = 0xd9682c;
const STEP = 9; // how far the clay gives per frame

/** At the potter's: drag the sides of the spinning clay until it fills the dashed shape, then it is fired. */
export class Pottery extends StageScene {
  private index = 0;
  private pot!: Pot;
  private busy = false;
  private goal!: Counter;
  private clay!: Phaser.GameObjects.Graphics;
  private guide!: Phaser.GameObjects.Graphics;
  private shelf: Phaser.GameObjects.Image[] = [];

  constructor() { super('Pottery'); }

  create(): void {
    this.index = 0; this.busy = false; this.shelf = [];
    this.backdrop(0xf3dfb8);
    const g = this.add.graphics();
    const bottom = TOP + POTS[0].length * SLICE_H;
    g.fillStyle(0xa0693a).fillRect(-BLEED, bottom + 110, W + 2 * BLEED, 300 + BLEED);
    g.fillStyle(0x8a8f9a).fillEllipse(CX, bottom + 30, 760, 150).lineStyle(8, INK).strokeEllipse(CX, bottom + 30, 760, 150);
    this.clay = this.add.graphics();
    this.guide = this.add.graphics();
    this.goal = counter(this, POTS.length);
    hudTitle(this, t('pottery.title'));
    this.startPot();
  }

  private startPot(): void {
    this.pot = newPot(POTS[this.index].length);
    this.busy = false;
    this.clay.setAlpha(1);
    this.drawGuide();
    this.drawClay(CLAY);
  }

  update(): void {
    const p = this.input.activePointer;
    if (this.busy || this.leaving || !p.isDown) return;
    const i = Math.floor((p.worldY - TOP) / SLICE_H);
    const toward = Math.abs(p.worldX - CX);
    if (toward > 500) return;
    const before = this.pot.widths[i];
    if (shape(this.pot, POTS[this.index], i, toward, STEP)) { sfx.ding(); this.drawGuide(); }
    if (this.pot.widths[i] === before) return;
    this.drawClay(CLAY);
    if (finished(this.pot)) this.fire();
  }

  private drawClay(color: number): void {
    const g = this.clay.clear();
    const wob = this.busy ? 0 : Math.sin(this.time.now / 90) * 4;
    // one smooth side through the middle of every slice, mirrored
    const w = this.pot.widths;
    const side = [[w[0], TOP], ...w.map((v, i) => [v, TOP + i * SLICE_H + SLICE_H / 2]), [w[w.length - 1], TOP + w.length * SLICE_H]];
    const curve = new Phaser.Curves.Spline(side.map(([v, y]) => new Phaser.Math.Vector2(v, y))).getPoints(60);
    const outline = [
      ...curve.map((p) => new Phaser.Math.Vector2(CX + p.x + wob, p.y)),
      ...[...curve].reverse().map((p) => new Phaser.Math.Vector2(CX - p.x + wob, p.y)),
    ];
    g.fillStyle(color).fillPoints(outline, true);
    g.lineStyle(8, INK).strokePoints(outline, true);
    g.lineStyle(22, 0xffffff, 0.18).strokePoints(curve.slice(3, -3).map((p) => new Phaser.Math.Vector2(CX - p.x * 0.6 + wob, p.y)));
  }

  /** The wanted shape: a dash on both sides of each slice, green where the clay is right. */
  private drawGuide(): void {
    const g = this.guide.clear();
    POTS[this.index].forEach((w, i) => {
      const y = TOP + i * SLICE_H + 14;
      g.lineStyle(14, this.pot.set[i] ? 0x2faa4a : 0x4a2c14, this.pot.set[i] ? 1 : 0.7);
      for (const side of [-1, 1]) g.lineBetween(CX + side * w, y, CX + side * w, y + SLICE_H - 30);
    });
  }

  private fire(): void {
    this.busy = true;
    this.guide.clear();
    sfx.sizzle();
    this.drawClay(FIRED);
    const n = this.index;
    this.time.delayedCall(900, () => {
      this.goal.set(n + 1);
      sfx.coin();
      const vase = this.add.image(CX, TOP + 400, `rome-vase-${n + 1}`).setScale(0.2);
      this.shelf.push(vase);
      this.tweens.add({ targets: this.clay, alpha: 0, duration: 250 });
      this.tweens.add({ targets: vase, scale: 1, duration: 400, ease: 'Back.out' });
      this.tweens.add({ targets: vase, x: n === 1 ? W - 260 : 260, y: n === 2 ? 1000 : 560, scale: 0.55, delay: 800, duration: 500 });
      this.time.delayedCall(1500, () => {
        this.index++;
        if (this.index >= POTS.length) this.win(3, { pay: true });
        else this.startPot();
      });
    });
  }
}
