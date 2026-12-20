import Phaser from 'phaser';
import { StageScene } from '../../core/MiniGame';
import { earn } from '../../core/profile';
import { sfx } from '../../core/sfx';
import { starsFor } from '../../core/stars';
import { coinCounter, counter, hudTitle, outlined, type CoinCounter, type Counter, band } from '../../core/ui';
import { t } from '../../i18n';

const GOODS = ['apple', 'bread', 'milk', 'cheese', 'banana'];
const BELT_Y = 960;
const BELT_X0 = 200;
const BELT_X1 = 1650;
const SPEED = 280;
const TARGET = 10;
const PER_CUSTOMER = 3;

/** Underground shop: you are the cashier. Tap items on the belt to scan them; customers come and go. */
export class Checkout extends StageScene {
  private scanned = 0;
  private missed = 0;
  private done = false;
  private items: Phaser.GameObjects.Image[] = [];
  private stripes: Phaser.GameObjects.Rectangle[] = [];
  private wallet!: CoinCounter;
  private goal!: Counter;
  private customer!: Phaser.GameObjects.Image;

  constructor() { super('Checkout'); }

  create(): void {
    this.scanned = 0; this.missed = 0; this.done = false; this.items = []; this.stripes = [];
    this.backdrop(0x3a4256);
    // Underground tiles + shelves.
    const tiles = this.add.graphics();
    for (let row = -12; row < 24; row++) for (let col = -8; col < 16; col++) {
      tiles.fillStyle((col + row) % 2 ? 0x424a60 : 0x3a4256).fillRect(col * 256, row * 128, 256, 128);
    }
    band(this, 1180, 356, 0x5b6479);
    for (let i = 0; i < 5; i++) {
      this.add.rectangle(120 + i * 400, 330, 340, 36, 0xa0693a).setOrigin(0);
      this.add.rectangle(120 + i * 400, 480, 340, 36, 0xa0693a).setOrigin(0);
      this.add.image(190 + i * 400, 330, GOODS[i]).setOrigin(0.5, 1).setScale(0.5);
      this.add.image(290 + i * 400, 480, GOODS[(i + 2) % 5]).setOrigin(0.5, 1).setScale(0.5);
    }

    // Belt.
    this.add.image((BELT_X0 + BELT_X1) / 2 + 40, BELT_Y + 40, 'belt').setScale((BELT_X1 - BELT_X0 + 260) / 1800);
    for (let i = 0; i < 10; i++) {
      const s = this.add.rectangle(BELT_X0 + i * 150, BELT_Y + 34, 50, 10, 0x9aa3b2);
      this.stripes.push(s);
    }
    this.add.image(1480, BELT_Y - 10, 'scanner').setOrigin(0.5, 1).setScale(0.55).setDepth(2);

    // Worker (you) and customer.
    this.add.image(120, BELT_Y + 330, 'worker').setOrigin(0.5, 1).setScale(1.0).setDepth(3);
    this.customer = this.add.image(this.screenRect.right + 200, BELT_Y + 330, 'customer').setOrigin(0.5, 1).setScale(1.0).setDepth(3);
    this.nextCustomer(true);

    // HUD.
    outlined(hudTitle(this, t('checkout.scan')));
    this.wallet = coinCounter(this);
    this.goal = counter(this, TARGET);

    this.time.addEvent({ delay: 1100, loop: true, callback: () => this.spawn() });
    this.spawn();
  }

  private spawn(): void {
    if (this.done) return;
    const key = Phaser.Utils.Array.GetRandom(GOODS);
    const item = this.add.image(BELT_X0 - 60, BELT_Y - 10, key).setOrigin(0.5, 1).setScale(0.9).setDepth(1);
    item.setInteractive({ useHandCursor: true });
    this.items.push(item);
    item.once('pointerdown', () => this.scan(item));
  }

  private scan(item: Phaser.GameObjects.Image): void {
    if (this.done) return;
    item.disableInteractive();
    this.items = this.items.filter(i => i !== item);
    sfx.beep();
    this.scanned++;
    earn(1);
    this.goal.set(this.scanned);
    // Item pops, coin flies to the counter.
    this.tweens.add({ targets: item, scale: 1.3, alpha: 0, y: item.y - 80, duration: 250, onComplete: () => item.destroy() });
    const coin = this.add.image(item.x, item.y - 100, 'coin').setDepth(5);
    this.tweens.add({
      targets: coin, x: this.wallet.icon.x, y: this.wallet.icon.y, scale: 0.7, duration: 600, ease: 'Cubic.in',
      onComplete: () => { coin.destroy(); sfx.coin(); this.wallet.refresh(); },
    });
    if (this.scanned % PER_CUSTOMER === 0 && this.scanned < TARGET) this.nextCustomer(false);
    if (this.scanned >= TARGET) {
      this.done = true;
      this.win(starsFor(this.missed));
    }
  }

  /** The current customer waves and leaves; a new one walks in. */
  private nextCustomer(first: boolean): void {
    const c = this.customer;
    const enter = () => {
      c.setPosition(this.screenRect.right + 200, BELT_Y + 330).setAlpha(1).setAngle(0);
      c.setTint(Phaser.Utils.Array.GetRandom([0xffffff, 0xffd9d9, 0xd9ffe6, 0xfff2b8, 0xd9e6ff]));
      this.tweens.add({ targets: c, x: 1850, duration: 900, ease: 'Sine.out' });
    };
    if (first) { enter(); return; }
    this.tweens.add({ targets: c, angle: { from: -8, to: 8 }, duration: 120, yoyo: true, repeat: 3 });
    this.time.delayedCall(500, () => {
      this.tweens.add({ targets: c, x: this.screenRect.right + 300, duration: 700, onComplete: enter });
    });
  }

  update(_t: number, dt: number): void {
    const d = (SPEED * dt) / 1000;
    for (const s of this.stripes) {
      s.x += d;
      if (s.x > BELT_X1 + 40) s.x -= 1500;
    }
    for (const it of [...this.items]) {
      it.x += d;
      if (it.x > BELT_X1 + 60) {
        this.items = this.items.filter(i => i !== it);
        it.disableInteractive();
        this.missed++;
        this.tweens.add({ targets: it, y: it.y + 300, alpha: 0, angle: 90, duration: 500, onComplete: () => it.destroy() });
      }
    }
  }
}
