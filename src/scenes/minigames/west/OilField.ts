import type Phaser from 'phaser';
import { W } from '../../../core/layout';
import { StageScene } from '../../../core/MiniGame';
import { sfx } from '../../../core/sfx';
import { starsFor } from '../../../core/stars';
import { counter, hudTitle, type Counter } from '../../../core/ui';
import { t } from '../../../i18n';
import { FIELD, WELLS, heat, hideOil } from './westLogic';

const CELL_W = 340;
const CELL_H = 340;
const TOP = 420;
const HEAT_COLOR = { hot: 0xe8453c, warm: 0xffb52e, cold: 0x4a90e2 };

/** On the oil field: put up a drill where you think the oil is. A dry hole says how close you were. */
export class OilField extends StageScene {
  private hidden: number[] = [];
  private found = 0;
  private dry = 0;
  private busy = false;
  private goal!: Counter;

  constructor() { super('OilField'); }

  create(): void {
    this.found = 0; this.dry = 0; this.busy = false;
    this.hidden = hideOil(Math.random);
    this.backdrop(0xd9a860);
    const left = (W - FIELD.cols * CELL_W) / 2;
    for (let i = 0; i < FIELD.cols * FIELD.rows; i++) {
      const x = left + (i % FIELD.cols) * CELL_W + CELL_W / 2;
      const y = TOP + Math.floor(i / FIELD.cols) * CELL_H + CELL_H / 2;
      const spot = this.add.ellipse(x, y + 60, 250, 110, 0xb98545).setStrokeStyle(8, 0x7a5228).setInteractive();
      spot.once('pointerdown', () => this.drill(i, x, y, spot));
    }
    this.goal = counter(this, WELLS);
    hudTitle(this, t('oil.title'));
  }

  private drill(i: number, x: number, y: number, spot: Phaser.GameObjects.Ellipse): void {
    if (this.busy) { spot.once('pointerdown', () => this.drill(i, x, y, spot)); return; }
    this.busy = true;
    const rig = this.add.image(x, y + 80, 'oil-derrick').setOrigin(0.5, 1).setScale(0.05).setDepth(y);
    this.tweens.add({ targets: rig, scale: 0.55, duration: 250, ease: 'Back.out' });
    this.tweens.add({ targets: rig, x: x + 8, duration: 60, delay: 300, yoyo: true, repeat: 5 });
    sfx.saw();
    this.time.delayedCall(1000, () => {
      this.busy = false;
      if (this.hidden.includes(i)) { this.gush(i, x, y); return; }
      this.dry++;
      sfx.burp();
      rig.destroy();
      const h = heat(i, this.hidden);
      spot.setFillStyle(HEAT_COLOR[h]);
    });
  }

  private gush(i: number, x: number, y: number): void {
    this.hidden = this.hidden.filter((h) => h !== i);
    sfx.splash();
    for (let n = 0; n < 24; n++) {
      const drop = this.add.circle(x, y - 90, 14, 0x1d1a22).setDepth(y + 1);
      this.tweens.add({ targets: drop, x: x + (n % 8 - 3.5) * 30, y: y - 190 - (n % 3) * 40, alpha: 0, delay: n * 40, duration: 500, ease: 'Quad.out', onComplete: () => drop.destroy() });
    }
    this.goal.set(++this.found);
    if (this.found >= WELLS) {
      this.busy = true;
      this.time.delayedCall(1200, () => this.win(starsFor(this.dry, [4, 7]), { pay: true }));
    }
  }
}
