import Phaser from 'phaser';
import { W } from '../../../../core/layout';
import { sfx } from '../../../../core/sfx';
import { starsFor } from '../../../../core/stars';
import { INK } from '../../../../core/theme';
import { counter, hudTitle, type Counter } from '../../../../core/ui';
import { t } from '../../../../i18n';
import { GoldGame } from './GoldGame';
import { CLAW, clawFinds } from './goldLogic';

const PIVOT = { x: W / 2, y: 330 };
const REST = 130;
const SWING_SPEED = 1.4; // radians of the swing's phase per second
const OUT = 1000;

interface Thing { img: Phaser.GameObjects.Image; gold: boolean }

/** The winch: the claw swings, a tap lets it fly, and it hauls up whatever it catches. */
export class GoldClaw extends GoldGame {
  private things: Thing[] = [];
  private held: Thing | null = null;
  private state: 'swing' | 'out' | 'in' = 'swing';
  private phase = 0;
  private angle = 0;
  private length = REST;
  private got = 0;
  private misses = 0;
  private done = false;
  private rope!: Phaser.GameObjects.Graphics;
  private claw!: Phaser.GameObjects.Image;
  private goal!: Counter;

  constructor() { super('GoldClaw'); }

  create(): void {
    this.things = []; this.held = null; this.state = 'swing'; this.phase = 0; this.length = REST;
    this.got = 0; this.misses = 0; this.done = false;
    this.backdrop(0x7a5238);
    this.add.rectangle(W / 2, PIVOT.y / 2, W, PIVOT.y, 0xf0c987);
    this.add.circle(PIVOT.x, PIVOT.y, 50, 0x8a8f9a).setStrokeStyle(10, INK);
    for (const f of clawFinds(Math.random)) {
      const a = Phaser.Math.DegToRad(f.angle);
      const img = this.add.image(PIVOT.x + Math.sin(a) * f.length, PIVOT.y + Math.cos(a) * f.length, f.gold ? 'gold-nugget' : 'west-rock').setScale(f.gold ? 0.5 : 0.4);
      this.things.push({ img, gold: f.gold });
    }
    this.rope = this.add.graphics().setDepth(5);
    this.claw = this.add.image(0, 0, 'west-claw').setOrigin(0.5, 0.2).setScale(0.45).setDepth(6);
    this.goal = counter(this, CLAW.gold);
    hudTitle(this, t('claw.title'));
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.state !== 'swing' || this.done || p.y < 220) return;
      this.state = 'out';
      sfx.whoosh();
    });
  }

  update(_t: number, delta: number): void {
    const dt = Math.min(delta, 50) / 1000;
    if (this.state === 'swing') {
      this.phase += SWING_SPEED * dt;
      this.angle = Math.sin(this.phase) * Phaser.Math.DegToRad(CLAW.swing);
    } else if (this.state === 'out') {
      this.length += OUT * dt;
    } else {
      this.length -= (this.held && !this.held.gold ? 350 : 750) * dt;
    }
    const x = PIVOT.x + Math.sin(this.angle) * this.length, y = PIVOT.y + Math.cos(this.angle) * this.length;
    this.rope.clear().lineStyle(10, 0x3a241a).lineBetween(PIVOT.x, PIVOT.y, x, y);
    this.claw.setPosition(x, y).setRotation(-this.angle);
    this.held?.img.setPosition(x + Math.sin(this.angle) * 70, y + Math.cos(this.angle) * 70);
    if (this.state === 'out') this.catchAt(x, y);
    else if (this.state === 'in' && this.length <= REST) this.land();
  }

  private catchAt(x: number, y: number): void {
    const i = this.things.findIndex((h) => Math.hypot(h.img.x - x, h.img.y - y) < CLAW.grab);
    if (i >= 0) {
      this.held = this.things.splice(i, 1)[0];
      sfx.chop();
    } else if (this.length < CLAW.maxLength && x > 40 && x < W - 40) return;
    this.state = 'in';
  }

  private land(): void {
    this.length = REST;
    this.state = 'swing';
    const h = this.held;
    this.held = null;
    if (!h) { this.misses++; return; }
    h.img.destroy();
    if (!h.gold) { this.misses++; sfx.burp(); return; }
    sfx.coin();
    this.goal.set(++this.got);
    if (this.got >= CLAW.gold) { this.done = true; this.time.delayedCall(400, () => this.win(starsFor(this.misses, [6, 10]), { pay: true })); }
  }
}
