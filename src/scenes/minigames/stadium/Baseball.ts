import Phaser from 'phaser';
import { H, W } from '../../../core/layout';
import { StageScene } from '../../../core/MiniGame';
import { sfx } from '../../../core/sfx';
import { starsFor } from '../../../core/stars';
import { INK } from '../../../core/theme';
import { counter, hudTitle, type Counter } from '../../../core/ui';
import { t } from '../../../i18n';
import { shout } from './sport';
import { advance, judgeSwing, pitchMs, type Bases, type Swing } from './baseballLogic';

const RUNS = 5;
const MOUND = { x: W / 2, y: 700 };
const PLATE = { x: W / 2, y: 1300 };
const BATTER_X = PLATE.x - 240;
const DIAMOND = { x: 1730, y: 560, r: 170 };

/** Batting: tap when the pitch is in the ring over the plate. Runners go round the bases; five runs win. */
export class Baseball extends StageScene {
  private goal!: Counter;
  private ball!: Phaser.GameObjects.Image;
  private bat!: Phaser.GameObjects.Container;
  private pitcher!: Phaser.GameObjects.Image;
  private runners: Phaser.GameObjects.Arc[] = [];
  private bases: Bases = [false, false, false];
  private t = 0; // how far the pitch is: 0 leaving the hand, 1 over the plate
  private time0 = 1400; // how long this pitch takes to the plate
  private flying = false;
  private swung = false;
  private done = false;
  private misses = 0;

  constructor() { super('Baseball'); }

  create(): void {
    this.bases = [false, false, false]; this.flying = false; this.swung = false; this.done = false; this.misses = 0;
    this.backdrop(0xbfe3ff);
    this.drawField();
    this.pitcher = this.add.image(MOUND.x, MOUND.y + 40, 'hooper-blue').setOrigin(0.5, 1).setScale(0.6).setDepth(1);
    this.add.image(BATTER_X, PLATE.y + 160, 'hooper-red').setOrigin(0.5, 1).setDepth(3);
    const wood = this.add.rectangle(0, -150, 56, 300, 0xc99358).setStrokeStyle(8, INK);
    const knob = this.add.circle(0, 0, 36, 0x7a4a1e).setStrokeStyle(8, INK);
    this.bat = this.add.container(BATTER_X + 110, PLATE.y - 120, [wood, knob]).setAngle(-30).setDepth(4);
    this.ball = this.add.image(MOUND.x, MOUND.y, 'baseball').setDepth(5).setVisible(false);
    this.goal = counter(this, RUNS);
    hudTitle(this, t('baseball.title'), { fade: true });
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { if (p.x > 220 || p.y > 220) this.swing(); });
    this.time.delayedCall(900, () => this.pitch());
  }

  private drawField(): void {
    const g = this.add.graphics();
    g.fillStyle(0x4fbf6a).fillRect(0, 560, W, H - 560);
    g.fillStyle(0xd99a55).fillEllipse(MOUND.x, MOUND.y + 30, 360, 110).fillEllipse(PLATE.x, PLATE.y + 80, 900, 360);
    g.fillStyle(0xffffff).fillRect(PLATE.x - 70, PLATE.y + 80, 140, 60);
    g.lineStyle(12, 0xffd23f).strokeCircle(PLATE.x, PLATE.y, 90);
    // the small map of the bases
    const { x, y, r } = DIAMOND;
    const corners = [[x, y + r], [x + r, y], [x, y - r], [x - r, y]];
    g.fillStyle(0xd99a55).fillPoints(corners.map(([cx, cy]) => new Phaser.Math.Vector2(cx, cy)), true);
    g.lineStyle(10, 0xffffff).strokePoints(corners.map(([cx, cy]) => new Phaser.Math.Vector2(cx, cy)), true);
    for (const [cx, cy] of corners) g.fillStyle(0xffffff).fillRect(cx - 22, cy - 22, 44, 44);
    // first, second, third: a red dot where a runner stands
    this.runners = corners.slice(1).map(([cx, cy]) => this.add.circle(cx, cy, 36, 0xe8453c).setStrokeStyle(8, INK).setVisible(false));
  }

  private pitch(): void {
    if (this.done) return;
    this.time0 = pitchMs(this.goal.value, Math.random());
    this.t = 0; this.swung = false; this.flying = true;
    this.tweens.add({ targets: this.pitcher, angle: -25, duration: 120, yoyo: true });
    this.ball.setVisible(true).setAlpha(1);
    this.place();
    sfx.whoosh();
  }

  private place(): void {
    const k = this.t;
    this.ball.setPosition(MOUND.x, Phaser.Math.Linear(MOUND.y - 100, PLATE.y, k)).setScale(0.2 + 0.45 * k).setAngle(k * 720);
  }

  update(_time: number, delta: number): void {
    if (!this.flying) return;
    this.t += Math.min(delta, 33) / this.time0;
    this.place();
    // past the batter without a swing
    if (this.t > 1.25) this.result('strike');
  }

  private swing(): void {
    if (!this.flying || this.swung) return;
    this.swung = true;
    this.tweens.add({ targets: this.bat, angle: { from: -30, to: 110 }, duration: 130, hold: 250, yoyo: true });
    const swing = judgeSwing((this.t - 1) * this.time0);
    // a swing and a miss: the ball flies on
    if (swing !== 'strike') this.result(swing);
  }

  private result(swing: Swing): void {
    this.flying = false;
    if (swing === 'strike') {
      this.misses++;
      sfx.boing();
      shout(this, t('baseball.strike'), '#ff8a8a', 500);
      this.tweens.add({ targets: this.ball, y: H + 100, duration: 300 });
    } else {
      sfx.crack();
      const home = swing === 'homerun';
      if (home) sfx.ding();
      shout(this, t(home ? 'baseball.homerun' : 'baseball.hit'), '#ffd23f', 500);
      this.tweens.add({
        targets: this.ball, x: W / 2 + Phaser.Math.Between(-700, 700), y: home ? 100 : 640,
        scale: home ? 0.1 : 0.2, angle: 1440, duration: home ? 900 : 600, ease: 'Quad.out',
        onComplete: () => this.ball.setAlpha(0),
      });
      const next = advance(this.bases, swing);
      this.bases = next.bases;
      this.runners.forEach((r, i) => r.setVisible(this.bases[i]));
      if (next.runs > 0) { this.goal.set(Math.min(RUNS, this.goal.value + next.runs)); sfx.coin(); }
    }
    if (this.goal.reached) {
      this.done = true;
      this.time.delayedCall(1100, () => this.win(starsFor(this.misses), { pay: true }));
      return;
    }
    this.time.delayedCall(1500, () => this.pitch());
  }
}
