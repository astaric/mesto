import Phaser from 'phaser';
import { W, H, BLEED } from '../../../../core/layout';
import { sfx } from '../../../../core/sfx';
import { starsFor } from '../../../../core/stars';
import { counter, hudTitle, type Counter } from '../../../../core/ui';
import { t } from '../../../../i18n';
import { GoldGame } from './GoldGame';
import { CART_GOAL, moveLane, nextItem } from './goldLogic';

const LANE_Y = [620, 920, 1220];
const CART_X = 420;
const SPEED = 620;
const SPAWN_MS = 800;

interface Item { img: Phaser.GameObjects.Image; lane: number; gold: boolean }

/** The runaway mine cart: tap above or below it to change rails, take the gold, miss the rocks. */
export class GoldCart extends GoldGame {
  private lane = 1;
  private items: Item[] = [];
  private got = 0;
  private misses = 0;
  private done = false;
  private cart!: Phaser.GameObjects.Image;
  private sleepers: Phaser.GameObjects.Rectangle[] = [];
  private goal!: Counter;

  constructor() { super('GoldCart'); }

  create(): void {
    this.lane = 1; this.items = []; this.got = 0; this.misses = 0; this.done = false; this.sleepers = [];
    this.backdrop(0x5a3f2c);
    for (const y of LANE_Y) {
      for (let x = -13 * 160; x < W + 14 * 160; x += 160) this.sleepers.push(this.add.rectangle(x, y + 100, 50, 80, 0x7a4a2a));
      this.add.rectangle(W / 2, y + 75, W + 2 * BLEED, 14, 0xb7bdc9);
      this.add.rectangle(W / 2, y + 125, W + 2 * BLEED, 14, 0xb7bdc9);
    }
    this.cart = this.add.image(CART_X, LANE_Y[1], 'west-cart').setScale(0.6).setDepth(10);
    this.goal = counter(this, CART_GOAL);
    hudTitle(this, t('cart.title'), { fade: true }).setColor('#ffffff');
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (p.worldY > 220 && p.worldY < H) this.steer(p.worldY - LANE_Y[this.lane]);
    });
    this.input.keyboard?.on('keydown-UP', () => this.steer(-1));
    this.input.keyboard?.on('keydown-DOWN', () => this.steer(1));
    this.time.addEvent({ delay: SPAWN_MS, loop: true, callback: () => this.spawn() });
  }

  private steer(dir: number): void {
    if (this.done) return;
    this.lane = moveLane(this.lane, dir);
    sfx.click();
    this.tweens.add({ targets: this.cart, y: LANE_Y[this.lane], duration: 140 });
  }

  private spawn(): void {
    if (this.done) return;
    const { lane, gold } = nextItem(Math.random);
    const img = this.add.image(this.screenRect.right + 150, LANE_Y[lane] + 30, gold ? 'gold-nugget' : 'west-rock').setScale(gold ? 0.5 : 0.45);
    this.items.push({ img, lane, gold });
  }

  update(_t: number, delta: number): void {
    if (this.done) return;
    const dx = SPEED * Math.min(delta, 50) / 1000;
    for (const s of this.sleepers) { s.x -= dx; if (s.x < -13 * 160) s.x += 27 * 160 + Math.ceil(W / 160) * 160; }
    this.cart.setAngle(Math.sin(this.time.now / 60) * 2);
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.img.x -= dx;
      const hit = it.lane === this.lane && Math.abs(it.img.x - CART_X) < 110;
      if (!hit && it.img.x > this.screenRect.x - 150) continue;
      it.img.destroy();
      this.items.splice(i, 1);
      if (!hit) continue;
      if (it.gold) {
        sfx.coin();
        this.goal.set(++this.got);
        if (this.got >= CART_GOAL) { this.done = true; this.time.delayedCall(400, () => this.win(starsFor(this.misses), { pay: true })); return; }
      } else {
        this.misses++;
        sfx.hurt();
        this.cameras.main.shake(200, 0.01);
      }
    }
  }
}
