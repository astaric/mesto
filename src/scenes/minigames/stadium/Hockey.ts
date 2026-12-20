import Phaser from 'phaser';
import { W } from '../../../core/layout';
import { StageScene } from '../../../core/MiniGame';
import { sfx } from '../../../core/sfx';
import { starsFor } from '../../../core/stars';
import { INK } from '../../../core/theme';
import { text } from '../../../core/touch';
import { counter, hudTitle, outlined, type Counter } from '../../../core/ui';
import { t } from '../../../i18n';
import { shout, verdict, versus } from './sport';
import { clamp, follow, rinkBounce, strike, type Mallet } from './sportsLogic';

const GOALS = 3;
// The rink lies on its side: the child's goal on the left, the other on the right. The rules (and everything below
// that moves) work in the rink's own coordinates, x across it and y along it with the child at the bottom; only
// drawing and the finger go through `screen()` and `aim()`.
const AT = { x: 104, y: 330 }; // the top left corner on the screen
const RINK = { x0: 0, y0: 0, x1: 1140, y1: 1840 };
const CX = RINK.x1 / 2;
const screen = (x: number, y: number): { x: number; y: number } => ({ x: AT.x + RINK.y1 - y, y: AT.y + x });
const MID = (RINK.y0 + RINK.y1) / 2;
const MOUTH = 440;
const PUCK_R = 45;
const MALLET_R = 90;
const HIS_SPEED = 620;
const HOME_Y = RINK.y0 + 150;
const PATIENCE = 3; // seconds the puck may stay on the opponent's half

/** Ice hockey from above: move your stick in your half and shoot the puck into the other goal. */
export class Hockey extends StageScene {
  private goal!: Counter;
  private lost!: Phaser.GameObjects.Text;
  private puck = { x: CX, y: MID, vx: 0, vy: 0 };
  private me: Mallet = { x: CX, y: RINK.y1 - 200, vx: 0, vy: 0, r: MALLET_R };
  private him: Mallet = { x: CX, y: HOME_Y, vx: 0, vy: 0, r: MALLET_R };
  private target = { x: CX, y: RINK.y1 - 200 };
  private target2 = { x: CX, y: HOME_Y }; // the second child's stick (two players)
  private two = false;
  private dot!: Phaser.GameObjects.Arc;
  private mine!: Phaser.GameObjects.Container;
  private his!: Phaser.GameObjects.Container;
  private live = false;
  private held = 0;
  private done = false;
  private misses = 0;

  constructor() { super('Hockey'); }

  create(): void {
    this.two = versus.two;
    this.live = false; this.done = false; this.misses = 0; this.held = 0;
    this.me = { x: CX, y: RINK.y1 - 200, vx: 0, vy: 0, r: MALLET_R };
    this.him = { x: CX, y: HOME_Y, vx: 0, vy: 0, r: MALLET_R };
    this.target = { x: this.me.x, y: this.me.y };
    this.target2 = { x: this.him.x, y: this.him.y };
    this.backdrop(0x9fb8d8);
    this.drawRink();
    this.mine = this.addPlayer(this.me, 0xe8453c);
    this.his = this.addPlayer(this.him, 0x3fa7ff);
    this.dot = this.add.circle(screen(CX, MID).x, screen(CX, MID).y, PUCK_R, 0x2b2f38).setStrokeStyle(8, INK).setDepth(5);
    this.goal = counter(this, GOALS);
    this.lost = outlined(text(this, W - 200, 240, this.two ? `0 / ${GOALS}` : '🤖 0', 80), '#3fa7ff');
    hudTitle(this, t('hockey.title'), { fade: true });
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.aim(p));
    this.faceOff(MID + 180);
  }

  /** A finger moves my stick; with two players a finger on the other half moves the other stick. */
  private aim(p: Phaser.Input.Pointer): void {
    const x = clamp(p.worldY - AT.y, RINK.x0 + MALLET_R, RINK.x1 - MALLET_R);
    const y = AT.x + RINK.y1 - p.worldX;
    if (this.two && y < MID) this.target2 = { x, y: clamp(y, RINK.y0 + MALLET_R, MID - MALLET_R) };
    else this.target = { x, y: clamp(y, MID + MALLET_R, RINK.y1 - MALLET_R) };
  }

  private drawRink(): void {
    const w = RINK.y1, h = RINK.x1, midX = AT.x + w / 2, midY = AT.y + h / 2;
    const g = this.add.graphics();
    g.fillStyle(0xf2fbff).fillRoundedRect(AT.x, AT.y, w, h, 60).lineStyle(20, INK).strokeRoundedRect(AT.x, AT.y, w, h, 60);
    g.lineStyle(14, 0xe8453c).lineBetween(midX, AT.y + 12, midX, AT.y + h - 12);
    g.lineStyle(10, 0x3fa7ff).strokeCircle(midX, midY, 150);
    for (const x of [AT.x + 450, AT.x + w - 450]) g.lineBetween(x, AT.y + 12, x, AT.y + h - 12);
    for (const x of [AT.x - 40, AT.x + w - 20]) g.fillStyle(0xe8453c).fillRect(x, midY - MOUTH / 2, 60, MOUTH).lineStyle(8, INK).strokeRect(x, midY - MOUTH / 2, 60, MOUTH);
  }

  private addPlayer(m: Mallet, color: number): Phaser.GameObjects.Container {
    const body = this.add.circle(0, 0, MALLET_R, color).setStrokeStyle(10, INK);
    const helmet = this.add.circle(0, 0, MALLET_R * 0.45, 0xffffff).setStrokeStyle(8, INK);
    const at = screen(m.x, m.y);
    return this.add.container(at.x, at.y, [body, helmet]).setDepth(4);
  }

  private faceOff(y: number): void {
    this.live = false;
    this.puck = { x: CX, y, vx: 0, vy: 0 };
    const at = screen(CX, y);
    this.dot.setPosition(at.x, at.y).setScale(0);
    this.tweens.add({ targets: this.dot, scale: 1, duration: 300, delay: 300, ease: 'Back.out', onComplete: () => { this.live = true; sfx.whistle(); } });
  }

  private move(m: Mallet, x: number, y: number, step: number, dt: number): void {
    const nx = follow(m.x, x, step), ny = follow(m.y, y, step);
    m.vx = (nx - m.x) / dt; m.vy = (ny - m.y) / dt;
    m.x = nx; m.y = ny;
  }

  /** The opponent: guards the goal, and goes for the puck when it is on their half. */
  private think(dt: number): void {
    const p = this.puck;
    let x = clamp(p.x, CX - MOUTH / 2, CX + MOUTH / 2), y = HOME_Y;
    const theirs = p.y < MID;
    this.held = theirs && this.live ? this.held + dt : 0;
    if (theirs && p.vy > -300) {
      // go through the puck; but from below it, in front of the own goal, go round its side first
      const ownGoal = this.him.y > p.y + 40 && Math.abs(p.x - CX) < MOUTH;
      x = ownGoal ? p.x + (this.him.x < p.x ? -170 : 170) : p.x;
      y = ownGoal ? p.y - 150 : p.y;
    }
    this.move(this.him, clamp(x, RINK.x0 + MALLET_R, RINK.x1 - MALLET_R), clamp(y, RINK.y0 + MALLET_R, MID - MALLET_R), HIS_SPEED * dt, dt);
    // stuck along the boards or in a corner for too long: they flick it back to the player
    if (this.held > PATIENCE) {
      this.held = 0;
      // from in front of their stick, so it cannot be caught between the stick and the boards
      p.x = this.him.x;
      p.y = this.him.y + MALLET_R + PUCK_R + 1;
      p.vx = (CX - p.x) * 0.8 + Phaser.Math.Between(-250, 250);
      p.vy = 900;
      sfx.click();
    }
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta, 33) / 1000;
    if (dt <= 0) return;
    for (const p of this.input.manager.pointers) if (p.isDown) this.aim(p);
    this.move(this.me, this.target.x, this.target.y, 2600 * dt, dt);
    if (this.two) this.move(this.him, this.target2.x, this.target2.y, 2600 * dt, dt);
    else this.think(dt);
    const me = screen(this.me.x, this.me.y), him = screen(this.him.x, this.him.y);
    this.mine.setPosition(me.x, me.y);
    this.his.setPosition(him.x, him.y);
    if (!this.live || this.done) return;
    const p = this.puck;
    const drag = Math.pow(0.6, dt);
    p.vx *= drag; p.vy *= drag;
    p.x += p.vx * dt; p.y += p.vy * dt;
    const hit = strike(p, PUCK_R, this.me);
    if (strike(p, PUCK_R, this.him) || hit) { if (Math.hypot(p.vx, p.vy) > 200) sfx.click(); }
    const scored = rinkBounce(p, RINK, MOUTH, PUCK_R);
    const at = screen(p.x, p.y);
    this.dot.setPosition(at.x, at.y);
    if (scored) this.score(scored === 'top');
  }

  private score(won: boolean): void {
    this.live = false;
    this.dot.setScale(0);
    if (won) {
      this.goal.add();
      sfx.ding();
      shout(this, t('football.goal'), '#ffd23f', 800);
    } else {
      this.misses++;
      this.lost.setText(this.two ? `${this.misses} / ${GOALS}` : `🤖 ${this.misses}`);
      sfx.burp();
    }
    if (this.two && (this.goal.reached || this.misses >= GOALS)) {
      this.done = true;
      this.time.delayedCall(800, () => this.win(0, { noStars: true, message: verdict(this.goal.value, this.misses) }));
      return;
    }
    if (this.goal.reached) {
      this.done = true;
      this.time.delayedCall(800, () => this.win(starsFor(this.misses), { pay: true }));
      return;
    }
    // whoever let it in gets the puck
    this.time.delayedCall(800, () => this.faceOff(won ? MID - 180 : MID + 180));
  }
}
