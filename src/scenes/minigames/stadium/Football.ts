import Phaser from 'phaser';
import { W } from '../../../core/layout';
import { StageScene } from '../../../core/MiniGame';
import { sfx } from '../../../core/sfx';
import { INK } from '../../../core/theme';
import { text } from '../../../core/touch';
import { hudTitle, outlined } from '../../../core/ui';
import { t, type Key } from '../../../i18n';
import { shout, verdict, versus } from './sport';
import { BALL_R, MID, MOUTH, PITCH, active, kickOff, order, pass, shoot, step, type Match, type MatchEvent, type Team } from './footballLogic';
import { CLUBS, clubSquad, squadOf } from './leagueData';
import { footballSave, saveFootball } from './footballSave';
import { earn } from '../../../core/profile';

const SECONDS = 60;
const COLORS = [0xe8453c, 0x3fa7ff];

/** A match of the league, from above: tap a teammate to pass, the goal to shoot, the grass to run there. */
export class Football extends StageScene {
  private match!: Match;
  private score!: Phaser.GameObjects.Text;
  private clock!: Phaser.GameObjects.Text;
  private goals: [number, number] = [0, 0];
  private left = SECONDS;
  private discs: Phaser.GameObjects.Arc[] = [];
  private names: (Phaser.GameObjects.Text | null)[] = [];
  private ring!: Phaser.GameObjects.Arc;
  private ring2?: Phaser.GameObjects.Arc;
  private buttons: { c: Phaser.GameObjects.Container; team: Team }[] = [];
  private two = false;
  private ball!: Phaser.GameObjects.Image;
  private live = false;
  private done = false;
  private level = 1;

  constructor() { super('Football'); }

  init(data: { level?: number }): void { this.level = data.level ?? 1; }

  create(): void {
    this.two = versus.two;
    this.match = this.newKickOff(0);
    this.live = true; this.done = false; this.goals = [0, 0]; this.left = SECONDS;
    this.backdrop(0x3f9a56);
    this.drawPitch();
    this.ring = this.add.circle(0, 0, 60).setStrokeStyle(10, 0xffd23f).setDepth(4);
    this.ring2 = this.two ? this.add.circle(0, 0, 60).setStrokeStyle(10, 0xffffff).setDepth(4) : undefined;
    this.discs = this.match.players.map(p => {
      const disc = this.add.circle(p.x, p.y, p.r, COLORS[p.team]).setStrokeStyle(8, INK).setDepth(3);
      // the keepers have a white dot
      if (p.keeper) disc.setStrokeStyle(16, 0xffffff);
      return disc;
    });
    // the bought players wear the first letter of their name
    this.names = this.match.players.map(p => p.id ? outlined(text(this, p.x, p.y, t(`footballer.${p.id}` as Key).charAt(0), 50)).setDepth(3) : null);
    this.ball = this.add.image(MID.x, MID.y, 'ball-soccer').setDepth(5);
    this.ball.setScale((BALL_R * 2) / this.ball.width);
    // two children: each has a PASS and a SHOOT button (and no taps on the pitch), red on the left, blue on the right
    this.buttons = this.two ? [
      this.addButton(250, 0x3fa7ff, t('football.pass'), 0),
      this.addButton(710, 0xe8453c, t('football.shoot'), 0),
      this.addButton(W - 710, 0x3fa7ff, t('football.pass'), 1),
      this.addButton(W - 250, 0xe8453c, t('football.shoot'), 1),
    ] : [
      this.addButton(W / 2 - 360, 0x3fa7ff, t('football.pass'), 0),
      this.addButton(W / 2 + 360, 0xe8453c, t('football.shoot'), 0),
    ];
    this.score = outlined(text(this, W / 2, 240, '0 : 0', 100));
    this.clock = outlined(text(this, W - 220, 240, `⏱ ${SECONDS}`, 90));
    hudTitle(this, t('football.title'), { fade: true });
    if (!this.two) text(this, 360, 240, t(`club.${CLUBS[this.level - 1].id}`), 60);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      // taps on the grass and the goals only: not the ◀ button, not the two buttons below
      if (this.two || !this.live || (p.worldX < 220 && p.worldY < 220) || p.worldY > PITCH.y1 + 30) return;
      this.react(order(this.match, { x: p.worldX, y: p.worldY }));
    });
    this.show();
  }

  update(_time: number, delta: number): void {
    if (!this.live || this.done) return;
    // the minute stands still while a goal is celebrated
    this.left -= Math.min(delta, 33) / 1000;
    this.clock.setText(`⏱ ${Math.max(0, Math.ceil(this.left))}`);
    if (this.left <= 0) { this.finishMatch(); return; }
    this.react(step(this.match, Math.min(delta, 33) / 1000, Math.random, this.two ? [0, 1] : [0]));
    this.show();
  }

  private addButton(x: number, color: number, label: string, team: Team): { c: Phaser.GameObjects.Container; team: Team } {
    const w = this.two ? 440 : 600;
    const bg = this.add.rectangle(0, 0, w, 200, color).setStrokeStyle(this.two ? 18 : 12, this.two ? COLORS[team] : INK);
    const caption = outlined(text(this, 0, 0, label, this.two ? 64 : 90));
    const c = this.add.container(x, 1390, [bg, caption]).setSize(w, 200).setInteractive().setDepth(10);
    // the second button of a pair shoots
    const shooting = label === t('football.shoot');
    c.on('pointerdown', () => {
      if (!this.live) return;
      this.tweens.add({ targets: c, scale: 0.92, duration: 70, yoyo: true });
      this.react(shooting ? shoot(this.match, team) : pass(this.match, team));
    });
    return { c, team };
  }

  private drawPitch(): void {
    const { x0, y0, x1, y1 } = PITCH;
    const g = this.add.graphics();
    g.fillStyle(0x4fbf6a).fillRect(x0, y0, x1 - x0, y1 - y0);
    g.fillStyle(0x46ad5f);
    for (let x = x0; x < x1; x += 352) g.fillRect(x, y0, 176, y1 - y0);
    g.lineStyle(8, 0xffffff).strokeRect(x0, y0, x1 - x0, y1 - y0).lineBetween(MID.x, y0, MID.x, y1).strokeCircle(MID.x, MID.y, 170);
    g.strokeRect(x0, MID.y - 320, 250, 640).strokeRect(x1 - 250, MID.y - 320, 250, 640);
    for (const [x, color] of [[x0 - 90, COLORS[0]], [x1, COLORS[1]]]) {
      g.fillStyle(color, 0.5).fillRect(x, MID.y - MOUTH / 2, 90, MOUTH).lineStyle(10, 0xffffff).strokeRect(x, MID.y - MOUTH / 2, 90, MOUTH);
    }
  }

  private show(): void {
    this.match.players.forEach((p, i) => {
      this.discs[i].setPosition(p.x, p.y);
      this.names[i]?.setPosition(p.x, p.y);
    });
    const b = this.match.ball;
    this.ball.setPosition(b.x, b.y);
    this.ball.rotation += Math.hypot(b.vx, b.vy) * 0.0001;
    const mine = this.match.players[active(this.match)];
    this.ring.setPosition(mine.x, mine.y).setRadius(mine.r + 16);
    if (this.ring2) {
      const his = this.match.players[active(this.match, 1)];
      this.ring2.setPosition(his.x, his.y).setRadius(his.r + 16);
    }
    // a team's buttons are pale while the ball is not theirs
    const h = b.holder;
    for (const { c, team } of this.buttons) c.setAlpha(h !== null && this.match.players[h].team === team ? 1 : 0.4);
  }

  private react(events: MatchEvent[]): void {
    for (const e of events) {
      if (e === 'pass') sfx.whoosh();
      else if (e === 'shot') sfx.bang();
      else if (e === 'catch') sfx.click();
      else if (e === 'steal') sfx.boing();
      else this.scored(e === 'goal0' ? 0 : 1);
    }
  }

  private scored(team: Team): void {
    this.live = false;
    this.goals[team]++;
    this.score.setText(`${this.goals[0]} : ${this.goals[1]}`);
    if (team === 0) sfx.whistle(); else sfx.burp();
    shout(this, t('football.goal'), team === 0 ? '#ffd23f' : '#3fa7ff', 800);
    // whoever let it in kicks off
    this.time.delayedCall(1200, () => {
      this.match = this.newKickOff(team === 0 ? 1 : 0);
      this.show();
      sfx.whistle();
      this.live = true;
    });
  }

  private newKickOff(to: Team): Match {
    // two children: both teams are rookies, so it is fair
    return this.two ? kickOff(to) : kickOff(to, squadOf(footballSave.owned), clubSquad(this.level));
  }

  /** Back to the league after a match, or out of one with ◀. */
  protected fadeToNext(): void { this.fadeToScene('League'); }

  /** Time is up: three stars for winning, two for a draw, one otherwise. A win pays the prize and opens the next club. */
  private finishMatch(): void {
    this.done = true;
    sfx.whistle();
    const [mine, theirs] = this.goals;
    if (this.two) {
      this.time.delayedCall(900, () => this.win(0, { noStars: true, message: verdict(mine, theirs) }));
      return;
    }
    const stars = mine > theirs ? 3 : mine === theirs ? 2 : 1;
    let message: Key = 'common.bravo';
    if (mine > theirs) {
      const { prize } = CLUBS[this.level - 1];
      earn(prize);
      shout(this, `+${prize} 🪙`, '#ffd23f', 900);
      if (this.level === CLUBS.length) message = 'league.champion';
      footballSave.beaten = Math.max(footballSave.beaten, this.level);
      saveFootball();
    }
    this.time.delayedCall(900, () => this.win(stars, { pay: true, message }));
  }
}
