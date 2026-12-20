import Phaser from 'phaser';
import { H, W, BLEED } from '../../../core/layout';
import { StageScene } from '../../../core/MiniGame';
import { sfx } from '../../../core/sfx';
import { INK } from '../../../core/theme';
import { text } from '../../../core/touch';
import { hudTitle, outlined } from '../../../core/ui';
import { t } from '../../../i18n';
import { shout, verdict, versus } from './sport';
import { BALL_R, FLOOR, HOOP_X, RIM_HALF, RIM_Y, dropBall, newCourt, step, tap, type Court, type CourtEvent } from './hoopsLogic';

const SECONDS = 60;

/** Two against two: a tap makes my players jump the way they lean, a second tap throws at the basket. */
export class Basketball extends StageScene {
  private score!: Phaser.GameObjects.Text;
  private clock!: Phaser.GameObjects.Text;
  private points: [number, number] = [0, 0];
  private left = SECONDS;
  private court!: Court;
  private players: Phaser.GameObjects.Image[] = [];
  private ball!: Phaser.GameObjects.Image;
  private live = false;
  private done = false;
  private two = false;

  constructor() { super('Basketball'); }

  create(): void {
    this.court = newCourt();
    this.two = versus.two;
    this.live = true; this.done = false; this.points = [0, 0]; this.left = SECONDS;
    this.backdrop(0xcfeaff);
    this.drawCourt();
    this.players = this.court.players.map(p => this.add.image(p.x, FLOOR, p.team === 0 ? 'hooper-red' : 'hooper-blue')
      .setOrigin(0.5, 1).setFlipX(p.team === 1).setDepth(3));
    this.ball = this.add.image(this.court.ball.x, this.court.ball.y, 'ball-basket').setDepth(5);
    this.ball.setScale((BALL_R * 2) / this.ball.width);
    this.score = outlined(text(this, W / 2, 240, '0 : 0', 100));
    this.clock = outlined(text(this, W - 220, 240, `⏱ ${SECONDS}`, 90));
    hudTitle(this, t('basketball.title'), { fade: true });
    // a tap anywhere also jumps when one child plays; with two, each has a button of their own colour
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.two || !this.live || (p.worldX < 220 && p.worldY < 220)) return;
      this.react(tap(this.court, 0, Math.random));
    });
    if (this.two) {
      this.addButton(W / 2 - 520, 0xe8453c, 0);
      this.addButton(W / 2 + 520, 0x3fa7ff, 1);
    } else this.addButton(W / 2, 0xe8453c, 0);
    this.show();
  }

  update(_time: number, delta: number): void {
    if (!this.live || this.done) return;
    // the minute stands still while a basket is celebrated
    this.left -= Math.min(delta, 33) / 1000;
    this.clock.setText(`⏱ ${Math.max(0, Math.ceil(this.left))}`);
    if (this.left <= 0) { this.finishMatch(); return; }
    this.react(step(this.court, Math.min(delta, 33) / 1000, Math.random, !this.two));
    this.show();
  }

  /** The JUMP button of a team (jump, then jump again or throw), on the floor below the court. */
  private addButton(x: number, color: number, team: 0 | 1): void {
    const bg = this.add.rectangle(0, 0, 760, 150, color).setStrokeStyle(12, INK);
    const caption = outlined(text(this, 0, 0, t('basketball.jump'), 80));
    const c = this.add.container(x, 1440, [bg, caption]).setSize(760, 150).setInteractive().setDepth(10);
    c.on('pointerdown', () => {
      if (!this.live) return;
      this.tweens.add({ targets: c, scale: 0.92, duration: 70, yoyo: true });
      this.react(tap(this.court, team, Math.random));
    });
  }

  private drawCourt(): void {
    const g = this.add.graphics();
    g.fillStyle(0xd99a55).fillRect(-BLEED, FLOOR - 40, W + 2 * BLEED, H - FLOOR + 40 + BLEED);
    // the middle line: a throw from the far side of it is worth three
    g.lineStyle(10, 0xffffff).lineBetween(-BLEED, FLOOR, W + BLEED, FLOOR).lineBetween(W / 2, FLOOR - 40, W / 2, H).strokeEllipse(W / 2, FLOOR + 90, 420, 150);
    for (const [team, x] of HOOP_X.entries()) {
      const out = team === 0 ? 1 : -1; // towards the wall behind the basket
      const board = x + out * (RIM_HALF + 30);
      g.fillStyle(0x8b8fa3).fillRect(board + out * 20 - 18, RIM_Y - 80, 36, FLOOR - RIM_Y + 80);
      g.fillStyle(0xffffff).fillRect(board - 18, RIM_Y - 230, 36, 270).lineStyle(8, INK).strokeRect(board - 18, RIM_Y - 230, 36, 270);
      g.lineStyle(5, 0x8b8fa3);
      for (let i = 0; i <= 5; i++) g.lineBetween(x - RIM_HALF + i * 40, RIM_Y, x - 60 + i * 24, RIM_Y + 130);
      // the rim takes the colour of the team that shoots at it
      this.add.rectangle(x, RIM_Y, RIM_HALF * 2 + 20, 24, team === 0 ? 0xe8453c : 0x3fa7ff).setStrokeStyle(6, INK).setDepth(6);
    }
  }

  private show(): void {
    this.court.players.forEach((p, i) => this.players[i].setPosition(p.x, FLOOR - p.h).setRotation(p.lean));
    const b = this.court.ball;
    this.ball.setPosition(b.x, b.y);
    if (b.holder === null) this.ball.rotation += b.vx * 0.0001;
  }

  private react(events: CourtEvent[]): void {
    for (const e of events) {
      if (e === 'jump') sfx.pop();
      else if (e === 'shot') sfx.whoosh();
      else if (e === 'catch') sfx.click();
      else if (e === 'steal') sfx.boing();
      else this.basket(e === 'score0' ? 0 : 1);
    }
  }

  private basket(team: 0 | 1): void {
    this.live = false;
    const worth = this.court.ball.points;
    this.points[team] += worth;
    this.score.setText(`${this.points[0]} : ${this.points[1]}`);
    this.tweens.add({ targets: this.ball, y: RIM_Y + 220, duration: 350, ease: 'Quad.in' });
    if (team === 0) sfx.ding(); else sfx.burp();
    shout(this, `${t('basketball.score')} +${worth}`, team === 0 ? '#ffd23f' : '#3fa7ff');
    this.time.delayedCall(1200, () => {
      this.court.ball = dropBall();
      sfx.whistle();
      this.live = true;
    });
  }

  /** Time is up: three stars for winning, two for a draw, one otherwise. */
  private finishMatch(): void {
    this.done = true;
    sfx.whistle();
    const [mine, theirs] = this.points;
    const stars = mine > theirs ? 3 : mine === theirs ? 2 : 1;
    if (this.two) this.time.delayedCall(900, () => this.win(0, { noStars: true, message: verdict(mine, theirs) }));
    else this.time.delayedCall(900, () => this.win(stars, { pay: true }));
  }
}
