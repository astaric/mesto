import Phaser from 'phaser';
import { H, W, BLEED } from '../../../core/layout';
import { StageScene } from '../../../core/MiniGame';
import { sfx } from '../../../core/sfx';
import { baseballSave, saveBaseball } from './baseballSave';
import { earn } from '../../../core/profile';
import { INK } from '../../../core/theme';
import { text } from '../../../core/touch';
import { counter, hudTitle, outlined, type Counter } from '../../../core/ui';
import { t, type Key } from '../../../i18n';
import { shout } from './sport';
import {
  BALLS, GOOD_MS, PITCHES, ROUNDS, RUN_SPEED, STARTS, advance, baseballClub, caught, flightMs, judgeSwing, landing,
  lineUp, pitchMs, playerScale, type Bases, type Spot, type Swing,
} from './baseballLogic';
import { CLUBS, type Spec } from './leagueData';

const MOUND = { x: W / 2, y: 700 };
const PLATE = { x: W / 2, y: 1300 };
const BATTER = { x: PLATE.x - 270, y: PLATE.y + 170 };
const HANDS = { x: 60, y: -240 }; // from the batter's feet: where baseball-batter.svg holds the bat
const REST = -30; // the bat over the shoulder
const RING = { wait: 0xffd23f, now: 0x3ee05a };
const DIAMOND = { x: 1730, y: 560, r: 170 };

/** A match of the league, three rounds. First the child bats (tap when the pitch is in the ring; runners go round the
 *  bases), then fields: the computer hits fly balls and a tap sends the nearest of three fielders there. Every dropped
 *  ball moves the computer's runners; more runs at the end wins. */
export class Baseball extends StageScene {
  private goal!: Counter;
  private ball!: Phaser.GameObjects.Image;
  private bat!: Phaser.GameObjects.Graphics;
  private ring!: Phaser.GameObjects.Arc;
  private pitcher!: Phaser.GameObjects.Image;
  private runners: Phaser.GameObjects.Arc[] = [];
  private bases: Bases = [false, false, false];
  private t = 0; // how far the pitch is: 0 leaving the hand, 1 over the plate
  private time0 = 1400; // how long this pitch takes to the plate
  private flying = false;
  private swung = false;
  private done = false;
  private level = 1;
  private team: Spec[] = [];
  private up = 0; // pitches so far: the three take turns at the plate
  private mine = 0;
  private round = 1;
  private roundLabel!: Phaser.GameObjects.Text;
  private title!: Phaser.GameObjects.Text;
  private batter!: Phaser.GameObjects.Image;
  private fielding = false;
  private fielders: Phaser.GameObjects.Image[] = [];
  private targets: Spot[] = [];
  private names: Phaser.GameObjects.Text[] = [];
  private chosen = 0; // the fielder the finger is leading
  private mark?: Phaser.GameObjects.Arc;
  private spot: Spot = { x: 0, y: 0 };
  private theirs = 0;
  private score!: Phaser.GameObjects.Text;
  private batterName!: Phaser.GameObjects.Text;

  constructor() { super('Baseball'); }

  init(data: { level?: number }): void { this.level = data.level ?? 1; }

  create(): void {
    this.bases = [false, false, false]; this.flying = false; this.swung = false; this.done = false; this.round = 1;
    this.fielding = false; this.fielders = []; this.names = []; this.mark = undefined; this.mine = 0; this.theirs = 0; this.up = 0;
    this.team = lineUp(baseballSave.owned);
    this.backdrop(0xbfe3ff);
    this.drawField();
    this.pitcher = this.add.image(MOUND.x, MOUND.y + 40, 'baseball-pitcher').setOrigin(0.5, 1).setScale(0.7).setDepth(1);
    this.batter = this.add.image(BATTER.x, BATTER.y, 'baseball-batter').setOrigin(0.5, 1).setDepth(3);
    this.ring = this.add.circle(PLATE.x, PLATE.y, 90).setStrokeStyle(14, RING.wait);
    // drawn pointing up from the hands; behind the batter until it swings
    this.bat = this.add.graphics().setAngle(REST).setDepth(2);
    const wood = [[-14, 30], [14, 30], [16, -90], [34, -230], [28, -270], [-28, -270], [-34, -230], [-16, -90]].map(([x, y]) => new Phaser.Math.Vector2(x, y));
    this.bat.fillStyle(0xd9a86a).fillPoints(wood, true).lineStyle(8, INK).strokePoints(wood, true);
    this.bat.fillStyle(0x7a4a1e).fillCircle(0, 36, 22).strokeCircle(0, 36, 22);
    this.ball = this.add.image(MOUND.x, MOUND.y, 'baseball').setDepth(5).setVisible(false);
    this.goal = counter(this, PITCHES);
    this.score = outlined(text(this, W - 200, 240, '', 80));
    this.batterName = outlined(text(this, BATTER.x, BATTER.y + 30, '', 50)).setDepth(4);
    this.showScore();
    this.takeTurn();
    this.title = hudTitle(this, t('baseball.title'));
    text(this, 330, 330, t(`club.${CLUBS[this.level - 1].id}`), 60);
    this.roundLabel = outlined(text(this, 330, 240, t('baseball.round', { n: this.round, all: ROUNDS }), 70));
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (p.worldX < 220 && p.worldY < 220) return;
      if (!this.fielding) { this.swing(); return; }
      this.chosen = this.nearest(p);
      this.send(p);
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => { if (p.isDown && this.fielding) this.send(p); });
    this.time.delayedCall(900, () => this.pitch());
  }

  private drawField(): void {
    const g = this.add.graphics();
    g.fillStyle(0x4fbf6a).fillRect(-BLEED, 560, W + 2 * BLEED, H - 560 + BLEED);
    // the crowd behind the outfield fence, and the foul lines from the plate
    g.fillStyle(0x8b8fa3).fillRect(-BLEED, 400, W + 2 * BLEED, 110);
    const faces = [0xffd9b0, 0xe8453c, 0x3fa7ff, 0xffd23f, 0xc9a7ff];
    for (let i = -43; i < 87; i++) g.fillStyle(faces[((i * 3) % faces.length + faces.length) % faces.length]).fillCircle(30 + i * 47, i & 1 ? 440 : 478, 22);
    g.fillStyle(0x2f8f5b).fillRect(-BLEED, 500, W + 2 * BLEED, 70).lineStyle(8, INK).strokeRect(-BLEED, 500, W + 2 * BLEED, 70);
    g.lineStyle(10, 0xffffff, 0.8).lineBetween(PLATE.x, PLATE.y + 110, -65, 570).lineBetween(PLATE.x, PLATE.y + 110, W + 65, 570);
    g.fillStyle(0xd99a55).fillEllipse(MOUND.x, MOUND.y + 30, 360, 110).fillEllipse(PLATE.x, PLATE.y + 80, 900, 360);
    g.fillStyle(0xffffff).fillRect(PLATE.x - 70, PLATE.y + 80, 140, 60);
    // the small map of the bases
    const { x, y, r } = DIAMOND;
    const corners = [[x, y + r], [x + r, y], [x, y - r], [x - r, y]];
    g.fillStyle(0xd99a55).fillPoints(corners.map(([cx, cy]) => new Phaser.Math.Vector2(cx, cy)), true);
    g.lineStyle(10, 0xffffff).strokePoints(corners.map(([cx, cy]) => new Phaser.Math.Vector2(cx, cy)), true);
    for (const [cx, cy] of corners) g.fillStyle(0xffffff).fillRect(cx - 22, cy - 22, 44, 44);
    // first, second, third: a red dot where a runner stands
    this.runners = corners.slice(1).map(([cx, cy]) => this.add.circle(cx, cy, 36, 0xe8453c).setStrokeStyle(8, INK).setVisible(false));
  }

  private showScore(): void { this.score.setText(`${this.mine} : ${this.theirs}`); }

  private get batsman(): Spec { return this.team[this.up % this.team.length]; }

  /** The next of the three steps up to the plate, in their own size. */
  private takeTurn(): void {
    const p = this.batsman;
    const s = playerScale(p.r);
    this.batter.setScale(s);
    this.bat.setPosition(BATTER.x + HANDS.x * s, BATTER.y + HANDS.y * s).setScale(s);
    this.batterName.setText(p.id ? t(`footballer.${p.id}` as Key) : '');
  }

  private pitch(): void {
    if (this.done) return;
    this.takeTurn();
    this.time0 = pitchMs(this.level, Math.random());
    this.t = 0; this.swung = false; this.flying = true;
    this.tweens.add({ targets: this.pitcher, angle: -25, duration: 120, yoyo: true });
    this.ball.setVisible(true).setAlpha(1);
    this.place();
    sfx.whoosh();
  }

  private place(): void {
    const k = this.t;
    // the ring turns green while a swing would hit
    this.ring.setStrokeStyle(14, Math.abs(k - 1) * this.time0 <= GOOD_MS * this.batsman.power ? RING.now : RING.wait);
    this.ball.setPosition(MOUND.x, Phaser.Math.Linear(MOUND.y - 100, PLATE.y, k)).setScale(0.2 + 0.45 * k).setAngle(k * 720);
  }

  update(_time: number, delta: number): void {
    if (this.fielding) { this.field(Math.min(delta, 33)); return; }
    if (!this.flying) return;
    this.t += Math.min(delta, 33) / this.time0;
    this.place();
    // past the batter without a swing
    if (this.t > 1.25) this.result('strike');
  }

  private swing(): void {
    if (!this.flying || this.swung) return;
    this.swung = true;
    this.bat.setDepth(4);
    this.tweens.add({ targets: this.bat, angle: { from: REST, to: 100 }, duration: 110, hold: 250, yoyo: true, onComplete: () => this.bat.setDepth(2) });
    const swing = judgeSwing((this.t - 1) * this.time0, this.batsman.power);
    // a swing and a miss: the ball flies on
    if (swing !== 'strike') this.result(swing);
  }

  private result(swing: Swing): void {
    this.flying = false;
    this.ring.setStrokeStyle(14, RING.wait);
    if (swing === 'strike') {
      sfx.boing();
      shout(this, t('baseball.strike'), '#ff8a8a', 500);
      this.tweens.add({ targets: this.ball, y: this.screenRect.bottom + 100, duration: 300 });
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
      if (next.runs > 0) { this.mine += next.runs; this.showScore(); sfx.coin(); }
    }
    this.goal.add();
    this.up++;
    if (this.goal.reached) {
      this.done = true; // no more pitches
      this.time.delayedCall(1500, () => this.startFielding());
      return;
    }
    this.time.delayedCall(1500, () => this.pitch());
  }

  // ---------- fielding ----------

  private nearest(p: Spot): number {
    const far = this.fielders.map(f => Phaser.Math.Distance.Between(f.x, f.y, p.x, p.y));
    return far.indexOf(Math.min(...far));
  }

  private send(p: Phaser.Input.Pointer): void {
    this.targets[this.chosen] = { x: Phaser.Math.Clamp(p.worldX, 100, W - 100), y: Phaser.Math.Clamp(p.worldY, 650, 1420) };
  }

  /** The teams change over. */
  private startFielding(): void {
    this.fielding = true; this.done = false; this.chosen = 0;
    this.ball.setVisible(false);
    this.bat.setVisible(false);
    this.ring.setVisible(false);
    this.pitcher.setVisible(false);
    this.batterName.setText('');
    this.batter.setTexture('baseball-batter-blue').setScale(0.8);
    this.targets = STARTS.map(p => ({ ...p }));
    this.fielders = this.team.map((p, i) => this.add.image(STARTS[i].x, STARTS[i].y, 'baseball-fielder')
      .setOrigin(0.5, 0.95).setScale(0.65 * playerScale(p.r)).setDepth(3));
    this.names = this.team.map(p => outlined(text(this, 0, 0, p.id ? t(`footballer.${p.id}` as Key) : '', 50)).setDepth(4));
    this.moveFielders(0);
    this.bases = [false, false, false];
    for (const r of this.runners) r.setVisible(false).setFillStyle(0x3fa7ff);
    this.goal.label.destroy();
    this.goal = counter(this, BALLS);
    this.title.setText(t('baseball.field'));
    sfx.whistle();
    this.time.delayedCall(1200, () => this.fly());
  }

  /** The computer hits one into the field; a ring shows where it will come down. */
  private fly(): void {
    this.spot = landing(Math.random(), Math.random());
    this.time0 = flightMs(this.level, Math.random());
    this.t = 0; this.flying = true;
    this.mark = this.add.circle(this.spot.x, this.spot.y, 90, 0x2b2f38, 0.25).setStrokeStyle(12, 0xffd23f).setScale(1, 0.55).setDepth(1);
    this.ball.setVisible(true).setAlpha(1);
    sfx.crack();
  }

  private moveFielders(ms: number): void {
    this.fielders.forEach((f, i) => {
      const to = this.targets[i];
      const dx = to.x - f.x, dy = to.y - f.y;
      const d = Math.hypot(dx, dy);
      if (d > 4) {
        const step = Math.min(d, RUN_SPEED * this.team[i].speed * ms / 1000);
        f.x += dx / d * step;
        f.y += dy / d * step;
        f.setFlipX(dx < 0).setAngle(Math.sin(this.time.now / 60) * 6);
      } else f.setAngle(0);
      this.names[i].setPosition(f.x, f.y + 45);
    });
  }

  private field(ms: number): void {
    this.moveFielders(ms);
    if (!this.flying) return;
    this.t += ms / this.time0;
    const k = Math.min(1, this.t);
    this.ball.setPosition(
      Phaser.Math.Linear(PLATE.x, this.spot.x, k),
      Phaser.Math.Linear(PLATE.y - 100, this.spot.y, k) - Math.sin(Math.PI * k) * 520,
    ).setScale(0.4).setAngle(k * 1080);
    if (k >= 1) this.land();
  }

  private land(): void {
    this.flying = false;
    this.mark?.destroy();
    this.goal.add();
    if (this.fielders.some((f, i) => caught(f, this.spot, this.team[i].r))) {
      sfx.coin();
      shout(this, t('baseball.out'), '#ffd23f', 500);
      this.ball.setVisible(false);
    } else {
      sfx.burp();
      shout(this, t('baseball.safe'), '#ff8a8a', 500);
      const next = advance(this.bases, baseballClub(this.level).drop);
      this.bases = next.bases;
      this.theirs += next.runs;
      this.showScore();
      this.runners.forEach((r, i) => r.setVisible(this.bases[i]));
    }
    if (this.goal.reached) {
      this.done = true;
      if (this.round < ROUNDS) this.time.delayedCall(1300, () => this.startBatting());
      else this.finishMatch();
      return;
    }
    this.time.delayedCall(1300, () => this.fly());
  }

  /** Three stars for winning, two for a draw, one otherwise. A win pays the prize and opens the next club. */
  private finishMatch(): void {
    const stars = this.mine > this.theirs ? 3 : this.mine === this.theirs ? 2 : 1;
    let message: Key = 'common.bravo';
    if (this.mine > this.theirs) {
      const { prize } = CLUBS[this.level - 1];
      earn(prize);
      shout(this, `+${prize} 🪙`, '#ffd23f', 900);
      if (this.level === CLUBS.length) message = 'league.champion';
      baseballSave.beaten = Math.max(baseballSave.beaten, this.level);
      saveBaseball();
    }
    this.time.delayedCall(1100, () => this.win(stars, { pay: true, message }));
  }

  /** Back to the league after a match, or out of one with ◀. */
  protected fadeToNext(): void { this.fadeToScene('BaseballLeague'); }

  /** The next round: the teams change back. */
  private startBatting(): void {
    this.round++;
    this.fielding = false; this.done = false;
    for (const o of [...this.fielders, ...this.names]) o.destroy();
    this.fielders = []; this.names = [];
    this.ball.setVisible(false);
    this.bat.setVisible(true);
    this.ring.setVisible(true);
    this.pitcher.setVisible(true);
    this.batter.setTexture('baseball-batter');
    this.takeTurn();
    this.bases = [false, false, false];
    for (const r of this.runners) r.setVisible(false).setFillStyle(0xe8453c);
    this.goal.label.destroy();
    this.goal = counter(this, PITCHES);
    this.roundLabel.setText(t('baseball.round', { n: this.round, all: ROUNDS }));
    this.title.setText(t('baseball.title'));
    shout(this, t('baseball.round', { n: this.round, all: ROUNDS }));
    sfx.whistle();
    this.time.delayedCall(1200, () => this.pitch());
  }
}
