import type Phaser from 'phaser';
import { W } from '../../../core/layout';
import { StageScene } from '../../../core/MiniGame';
import { sfx } from '../../../core/sfx';
import { starsFor } from '../../../core/stars';
import { INK } from '../../../core/theme';
import { text } from '../../../core/touch';
import { counter, hudTitle, outlined, type Counter } from '../../../core/ui';
import { t } from '../../../i18n';
import { BAGS, LOCKS, guardMs, lockOpens, nextGuard, type Guard } from './westLogic';

const SAFE = { x: W / 2, y: 900 };
const NEEDLE_SPEED = 170; // degrees per second

/** The bank job: open the safe (tap when the needle is at the top), then carry off the money while the guard sleeps. */
export class BankRobbery extends StageScene {
  private opened = 0;
  private misses = 0;
  private bags = 0;
  private guard: Guard = 'asleep';
  private done = false;
  private needle?: Phaser.GameObjects.Container;
  private lamps: Phaser.GameObjects.Arc[] = [];
  private face?: Phaser.GameObjects.Image;
  private mark?: Phaser.GameObjects.Text;
  private hint!: Phaser.GameObjects.Text;
  private goal?: Counter;

  constructor() { super('BankRobbery'); }

  create(): void {
    this.opened = 0; this.misses = 0; this.bags = 0; this.guard = 'asleep'; this.done = false;
    this.lamps = []; this.face = undefined; this.goal = undefined;
    this.backdrop(0xb89c7a);
    hudTitle(this, t('bank.title'));
    this.hint = outlined(text(this, W / 2, 340, t('bank.lock'), 70)).setDepth(10);
    this.buildSafe();
  }

  private buildSafe(): void {
    const safe = this.add.image(SAFE.x, SAFE.y, 'west-safe').setInteractive();
    const green = this.add.graphics({ x: SAFE.x, y: SAFE.y });
    green.lineStyle(40, 0x2faa4a).beginPath().arc(0, 0, 250, -Math.PI / 2 - 0.44, -Math.PI / 2 + 0.44).strokePath();
    const bar = this.add.rectangle(0, -130, 22, 260, 0xe8453c).setStrokeStyle(5, INK);
    this.needle = this.add.container(SAFE.x, SAFE.y, [bar, this.add.circle(0, 0, 36, 0xffd23f).setStrokeStyle(6, INK)]).setAngle(180);
    for (let i = 0; i < LOCKS; i++) this.lamps.push(this.add.circle(SAFE.x + (i - 1) * 130, 1380, 45, 0x555555).setStrokeStyle(8, INK));
    safe.on('pointerdown', () => {
      if (!this.needle || this.opened >= LOCKS) return;
      if (!lockOpens(this.needle.angle)) { this.misses++; sfx.click(); this.cameras.main.shake(120, 0.005); return; }
      sfx.ding();
      this.lamps[this.opened++].setFillStyle(0x2faa4a);
      if (this.opened < LOCKS) return;
      safe.disableInteractive();
      this.time.delayedCall(600, () => {
        sfx.chest();
        [safe, green, this.needle!, ...this.lamps].forEach((o) => o.destroy());
        this.needle = undefined;
        this.grab();
      });
    });
  }

  /** The safe is open: money bags, and a guard who does not sleep all the time. */
  private grab(): void {
    this.hint.setText(t('bank.grab'));
    this.goal = counter(this, BAGS);
    this.face = this.add.image(1720, 900, 'west-guard').setScale(1.3);
    this.mark = text(this, 1720, 560, '💤', 140);
    for (let i = 0; i < BAGS; i++) {
      const x = 300 + (i % 4) * 300, y = 800 + Math.floor(i / 4) * 360;
      const bag = this.add.image(x, y, 'money-bag').setInteractive();
      bag.on('pointerdown', () => {
        if (this.done) return;
        if (this.guard === 'awake') {
          this.misses++;
          sfx.whistle();
          this.cameras.main.shake(250, 0.01);
          return;
        }
        bag.disableInteractive();
        sfx.coin();
        this.tweens.add({ targets: bag, x: W / 2, y: 1500, scale: 0.3, duration: 400, onComplete: () => bag.destroy() });
        this.goal!.set(++this.bags);
        if (this.bags >= BAGS) { this.done = true; this.time.delayedCall(600, () => this.win(starsFor(this.misses), { pay: true })); }
      });
    }
    this.watch();
  }

  private watch(): void {
    this.time.delayedCall(guardMs(this.guard, Math.random), () => {
      if (this.done) return;
      this.guard = nextGuard(this.guard);
      this.mark!.setText(this.guard === 'asleep' ? '💤' : this.guard === 'stirring' ? '❗' : '👀');
      this.face!.setTint(this.guard === 'awake' ? 0xff9a8a : 0xffffff);
      if (this.guard === 'stirring') sfx.growl();
      this.watch();
    });
  }

  update(_t: number, delta: number): void {
    if (this.needle && this.opened < LOCKS) this.needle.angle += NEEDLE_SPEED * Math.min(delta, 50) / 1000;
  }
}
