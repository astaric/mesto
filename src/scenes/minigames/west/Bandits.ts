import Phaser from 'phaser';
import { W, H, BLEED } from '../../../core/layout';
import { StageScene } from '../../../core/MiniGame';
import { sfx } from '../../../core/sfx';
import { starsFor } from '../../../core/stars';
import { INK } from '../../../core/theme';
import { counter, hudTitle, type Counter } from '../../../core/ui';
import { t } from '../../../i18n';
import { BANDITS, isBandit } from './westLogic';

const WINDOWS = [380, 1024, 1668].flatMap((x) => [{ x, y: 700 }, { x, y: 1160 }]);
const WIN_W = 360;
const WIN_H = 360;
const STAY_MS = 2600;

/** A shoot-out at the saloon: bandits look out of the windows. Get each before he shoots, and leave the townsfolk be. */
export class Bandits extends StageScene {
  private taken = new Set<number>();
  private caught = 0;
  private misses = 0;
  private done = false;
  private goal!: Counter;

  constructor() { super('Bandits'); }

  create(): void {
    this.taken = new Set(); this.caught = 0; this.misses = 0; this.done = false;
    this.backdrop(0xf0c987);
    const g = this.add.graphics();
    g.fillStyle(0xa0693a).fillRect(120, 400, W - 240, H - 400 + BLEED).lineStyle(10, INK).strokeRect(120, 400, W - 240, H - 400 + BLEED);
    g.lineStyle(5, 0x7a4a2a);
    for (let y = 450; y < H + BLEED; y += 80) g.lineBetween(125, y, W - 125, y);
    for (const w of WINDOWS) g.fillStyle(0x3a241a).fillRect(w.x - WIN_W / 2, w.y - WIN_H / 2, WIN_W, WIN_H).lineStyle(16, 0x5a3a22).strokeRect(w.x - WIN_W / 2, w.y - WIN_H / 2, WIN_W, WIN_H);
    this.goal = counter(this, BANDITS);
    hudTitle(this, t('bandits.title'));
    this.time.delayedCall(600, () => this.look());
    this.time.addEvent({ delay: 1100, loop: true, callback: () => this.look() });
  }

  /** Somebody looks out of a free window. */
  private look(): void {
    if (this.done || this.taken.size >= 3) return;
    const free = WINDOWS.map((_, i) => i).filter((i) => !this.taken.has(i));
    const i = Phaser.Utils.Array.GetRandom(free);
    const { x, y } = WINDOWS[i];
    const bandit = isBandit(Math.random);
    this.taken.add(i);
    const who = this.add.image(x, y + WIN_H / 2 - 8, bandit ? 'west-bandit' : 'west-lady').setOrigin(0.5, 1).setScale(0.75, 0).setInteractive();
    this.tweens.add({ targets: who, scaleY: 0.75, duration: 180, ease: 'Back.out' });
    const leave = (): void => {
      who.disableInteractive();
      this.tweens.add({ targets: who, scaleY: 0, duration: 180, onComplete: () => { who.destroy(); this.taken.delete(i); } });
    };
    const timer = this.time.delayedCall(STAY_MS, () => {
      if (bandit && !this.done) this.shot(x, y);
      leave();
    });
    who.once('pointerdown', () => {
      if (this.done) return;
      timer.remove();
      who.disableInteractive().setTint(0x999999);
      if (!bandit) { this.misses++; sfx.hurt(); this.cameras.main.shake(200, 0.008); this.time.delayedCall(300, leave); return; }
      sfx.bang();
      const star = this.add.image(x, y, 'star').setScale(0.2).setDepth(10);
      this.tweens.add({ targets: star, scale: 1.2, alpha: 0, duration: 350, onComplete: () => star.destroy() });
      this.tweens.add({ targets: who, angle: 25, duration: 150 });
      this.time.delayedCall(250, leave);
      this.goal.set(++this.caught);
      if (this.caught >= BANDITS) { this.done = true; this.time.delayedCall(500, () => this.win(starsFor(this.misses), { pay: true })); }
    });
  }

  /** The bandit was quicker. */
  private shot(x: number, y: number): void {
    this.misses++;
    sfx.shotgun();
    this.cameras.main.shake(250, 0.01);
    const flash = this.add.circle(x, y, 90, 0xffe27a).setDepth(10);
    this.tweens.add({ targets: flash, scale: 2, alpha: 0, duration: 300, onComplete: () => flash.destroy() });
  }
}
