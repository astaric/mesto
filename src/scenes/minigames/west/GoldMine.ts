import Phaser from 'phaser';
import { W } from '../../../core/layout';
import { StageScene } from '../../../core/MiniGame';
import { sfx } from '../../../core/sfx';
import { INK } from '../../../core/theme';
import { counter, hudTitle, type Counter } from '../../../core/ui';
import { t } from '../../../i18n';
import { MINE, NUGGETS, newMine, type Rock } from './westLogic';

const CELL = 250;
const TOP = 340;

/** In the gold mine: swing the pickaxe at the rocks until they break; some of them hide gold. */
export class GoldMine extends StageScene {
  private found = 0;
  private done = false;
  private goal!: Counter;

  constructor() { super('GoldMine'); }

  create(): void {
    this.found = 0; this.done = false;
    this.backdrop(0x6b4a32);
    const left = (W - MINE.cols * CELL) / 2;
    newMine(Math.random).forEach((rock, i) => {
      this.addRock(rock, left + (i % MINE.cols) * CELL + CELL / 2, TOP + Math.floor(i / MINE.cols) * CELL + CELL / 2);
    });
    this.goal = counter(this, NUGGETS);
    hudTitle(this, t('gold.title')).setColor('#ffffff');
  }

  private addRock(rock: Rock, x: number, y: number): void {
    const img = this.add.image(x, y, 'west-rock').setScale(0.55).setFlipX((x + y) % 500 > 250).setInteractive();
    // a glint gives the gold away a little
    const glint = rock.gold ? this.add.circle(x + 30, y - 20, 9, 0xffe27a) : null;
    if (glint) this.tweens.add({ targets: glint, alpha: 0.15, duration: 600, yoyo: true, repeat: -1 });
    let hits = rock.hits;
    img.on('pointerdown', () => {
      if (this.done || hits <= 0) return;
      hits--;
      sfx.chop();
      const pick = this.add.image(x + 70, y - 90, 'west-pickaxe').setScale(0.6).setDepth(10).setAngle(35);
      this.tweens.add({ targets: pick, angle: -40, duration: 100, yoyo: true, onComplete: () => pick.destroy() });
      for (let n = 0; n < 4; n++) {
        const chip = this.add.circle(x, y, 10, 0x9a8a7a).setStrokeStyle(3, INK).setDepth(9);
        this.tweens.add({ targets: chip, x: x + Phaser.Math.Between(-130, 130), y: y + Phaser.Math.Between(-130, 100), alpha: 0, duration: 350, onComplete: () => chip.destroy() });
      }
      this.tweens.add({ targets: img, scale: 0.5, duration: 60, yoyo: true });
      if (hits > 0) { img.setTint(hits === 1 ? 0xbbaa99 : 0xddd2c6); return; }
      sfx.crack();
      img.destroy();
      glint?.destroy();
      if (rock.gold) this.collect(x, y);
    });
  }

  private collect(x: number, y: number): void {
    sfx.coin();
    const nugget = this.add.image(x, y, 'gold-nugget').setDepth(20).setScale(0.3);
    this.tweens.add({ targets: nugget, scale: 0.8, duration: 250, ease: 'Back.out' });
    this.tweens.add({ targets: nugget, x: W / 2, y: 240, scale: 0.2, alpha: 0.4, delay: 500, duration: 450, onComplete: () => {
      nugget.destroy();
      this.goal.set(++this.found);
      if (this.found >= NUGGETS && !this.done) { this.done = true; this.win(3, { pay: true }); }
    } });
  }
}
