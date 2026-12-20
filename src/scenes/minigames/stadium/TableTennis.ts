import Phaser from 'phaser';
import { H, W } from '../../../core/layout';
import { StageScene } from '../../../core/MiniGame';
import { sfx } from '../../../core/sfx';
import { starsFor } from '../../../core/stars';
import { INK } from '../../../core/theme';
import { text } from '../../../core/touch';
import { counter, hudTitle, outlined, type Counter } from '../../../core/ui';
import { t } from '../../../i18n';
import { shout, verdict, versus } from './sport';
import { bounceSides, clamp, follow, paddleHit, type Body } from './sportsLogic';

const POINTS = 5;
const TABLE = { x0: 474, y0: 330, x1: 1574, y1: 1480 };
const MY_Y = 1370;
const HIS_Y = 420;
const HALF = 140;
const R = 30;
const SERVE = 700;
const HIS_SPEED = 430; // slower than a ball hit near the paddle's end

/** Table tennis seen from above: the paddle follows the finger; first to five points. */
export class TableTennis extends StageScene {
  private goal!: Counter;
  private lost!: Phaser.GameObjects.Text;
  private mine!: Phaser.GameObjects.Container;
  private his!: Phaser.GameObjects.Container;
  private dot!: Phaser.GameObjects.Arc;
  private ball: Body = { x: W / 2, y: H / 2, vx: 0, vy: 0 };
  private target = W / 2;
  private target2 = W / 2; // the second child's paddle (two players)
  private two = false;
  private live = false;
  private done = false;
  private misses = 0;

  constructor() { super('TableTennis'); }

  create(): void {
    this.two = versus.two;
    this.target = W / 2; this.target2 = W / 2; this.live = false; this.done = false; this.misses = 0;
    this.backdrop(0xffe1c4);
    this.drawTable();
    this.his = this.addPaddle(HIS_Y, 0x3fa7ff, -1);
    this.mine = this.addPaddle(MY_Y, 0xe8453c, 1);
    this.dot = this.add.circle(W / 2, H / 2, R, 0xffffff).setStrokeStyle(6, INK).setDepth(5);
    this.goal = counter(this, POINTS);
    this.lost = outlined(text(this, W - 200, 240, this.two ? `0 / ${POINTS}` : '🤖 0', 80), '#3fa7ff');
    hudTitle(this, t('tennis.title'), { fade: true });
    // with two players each moves the paddle on their own half of the table
    const aim = (p: Phaser.Input.Pointer): void => {
      const x = clamp(p.worldX, TABLE.x0 + HALF, TABLE.x1 - HALF);
      if (this.two && p.worldY < H / 2) this.target2 = x; else this.target = x;
    };
    this.input.on('pointerdown', aim);
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => { if (p.isDown) aim(p); });
    this.serve(1);
  }

  private drawTable(): void {
    const { x0, y0, x1, y1 } = TABLE;
    const g = this.add.graphics();
    g.fillStyle(0x2f8f5b).fillRect(x0, y0, x1 - x0, y1 - y0).lineStyle(14, 0xffffff).strokeRect(x0, y0, x1 - x0, y1 - y0);
    g.lineStyle(6, 0xffffff, 0.7).lineBetween(W / 2, y0, W / 2, y1);
    g.fillStyle(0xdfe6ee).fillRect(x0 - 40, (y0 + y1) / 2 - 14, x1 - x0 + 80, 28).lineStyle(6, INK).strokeRect(x0 - 40, (y0 + y1) / 2 - 14, x1 - x0 + 80, 28);
  }

  private addPaddle(y: number, color: number, handle: 1 | -1): Phaser.GameObjects.Container {
    const grip = this.add.rectangle(0, handle * 60, 56, 80, 0xc99358).setStrokeStyle(6, INK);
    const blade = this.add.ellipse(0, 0, HALF * 2, 70, color).setStrokeStyle(8, INK);
    return this.add.container(W / 2, y, [grip, blade]).setDepth(4);
  }

  /** The ball waits on the net, then goes to the side `dir` (1: to the player). */
  private serve(dir: 1 | -1): void {
    this.live = false;
    this.ball = { x: W / 2, y: (TABLE.y0 + TABLE.y1) / 2, vx: Phaser.Math.Between(-250, 250), vy: dir * SERVE };
    this.dot.setPosition(this.ball.x, this.ball.y).setScale(0);
    this.tweens.add({ targets: this.dot, scale: 1, duration: 300, delay: 500, ease: 'Back.out', onComplete: () => { this.live = true; } });
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta, 33) / 1000;
    this.mine.x = follow(this.mine.x, this.target, 3000 * dt);
    const b = this.ball;
    if (this.two) this.his.x = follow(this.his.x, this.target2, 3000 * dt);
    else this.his.x = follow(this.his.x, clamp(b.vy < 0 ? b.x : W / 2, TABLE.x0 + HALF, TABLE.x1 - HALF), HIS_SPEED * dt);
    if (!this.live || this.done) return;
    const prevY = b.y;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    bounceSides(b, TABLE.x0, TABLE.x1, R);
    if (paddleHit(b, prevY, this.mine.x, MY_Y - 45, HALF, R, -1) || paddleHit(b, prevY, this.his.x, HIS_Y + 45, HALF, R, 1)) sfx.click();
    this.dot.setPosition(b.x, b.y);
    if (b.y < TABLE.y0 - R) this.point(true);
    else if (b.y > TABLE.y1 + R) this.point(false);
  }

  private point(won: boolean): void {
    this.live = false;
    if (won) {
      this.goal.add();
      sfx.ding();
      shout(this, '👏', '#ffd23f', 800);
    } else {
      this.misses++;
      this.lost.setText(this.two ? `${this.misses} / ${POINTS}` : `🤖 ${this.misses}`);
      sfx.burp();
    }
    if (this.two && (this.goal.reached || this.misses >= POINTS)) {
      this.done = true;
      this.time.delayedCall(700, () => this.win(0, { noStars: true, message: verdict(this.goal.value, this.misses) }));
      return;
    }
    if (this.goal.reached) {
      this.done = true;
      this.time.delayedCall(700, () => this.win(starsFor(this.misses), { pay: true }));
      return;
    }
    this.time.delayedCall(700, () => this.serve(won ? -1 : 1));
  }
}
