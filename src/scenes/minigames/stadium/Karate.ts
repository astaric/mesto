import Phaser from 'phaser';
import { H, W, BLEED } from '../../../core/layout';
import { StageScene } from '../../../core/MiniGame';
import { sfx } from '../../../core/sfx';
import { starsFor } from '../../../core/stars';
import { INK } from '../../../core/theme';
import { text } from '../../../core/touch';
import { hudTitle, outlined } from '../../../core/ui';
import { t } from '../../../i18n';
import { ATTACK, CHARGE, HIS_HEALTH, MY_HEALTH, act, newFight, stepFight, type Fight, type FightEvent, type Move, type Strike } from './sportsLogic';
import { FIGHTERS, POSES, POWER_ICON, fighterSvg, type Fighter, type Pose } from './fighters';

const FLOOR = 1140;
const ME_X = 700;
const HIM_X = 1350;
// how each strike looks and sounds: the pose, how close it goes in and how high it hops
const STRIKE: Record<Strike, { pose: Pose; reach: number; hop: number; sound: () => void }> = {
  punch: { pose: 'punch', reach: 330, hop: 0, sound: () => sfx.chop() },
  kick: { pose: 'kick', reach: 370, hop: 90, sound: () => sfx.bang() },
  chop: { pose: 'chop', reach: 310, hop: 40, sound: () => sfx.crack() },
};
const textureOf = (f: Fighter, pose: Pose): string => `fighter-${f.id}-${pose}`;

/** A friendly bout: pick one of fifteen fighters, then punch, kick or chop whenever you like, block when the opponent
 *  winds up, and let the superpower loose once it is charged. */
export class Karate extends StageScene {
  private fight!: Fight;
  private me!: Phaser.GameObjects.Image;
  private him!: Phaser.GameObjects.Image;
  private sign!: Phaser.GameObjects.Text;
  private bars: Phaser.GameObjects.Rectangle[] = [];
  private buttons: { move: Move; c: Phaser.GameObjects.Container }[] = [];
  private move: Strike | null = null;
  private done = false;
  private hero!: Fighter;
  private rival!: Fighter;
  private aura!: Phaser.GameObjects.Arc;

  constructor() { super('Karate'); }

  preload(): void {
    super.preload();
    for (const f of FIGHTERS) for (const pose of POSES) {
      this.load.svg(textureOf(f, pose), `data:image/svg+xml;base64,${btoa(fighterSvg(f, pose))}`, { scale: 1.5 });
    }
  }

  create(): void {
    this.buttons = []; this.move = null; this.done = true; // nothing moves until a fighter is picked
    this.backdrop(0xf6e7c8);
    this.choose();
  }

  /** Fifteen cards: a tap starts the bout with that fighter against another one. */
  private choose(): void {
    const cards: Phaser.GameObjects.GameObject[] = [text(this, W / 2, 130, t('karate.choose'), 100)];
    let picked = false;
    FIGHTERS.forEach((f, i) => {
      const bg = this.add.rectangle(0, 0, 350, 370, 0xffffff).setStrokeStyle(10, INK);
      const img = this.add.image(0, -30, textureOf(f, 'ready')).setScale(0.44);
      const label = text(this, 0, 145, t(`fighter.${f.id}`), 48);
      const power = text(this, 125, -135, POWER_ICON[f.power], 70);
      const card = this.add.container(W / 2 + (i % 5 - 2) * 380, 440 + Math.floor(i / 5) * 400, [bg, img, label, power])
        .setSize(350, 370).setInteractive();
      card.on('pointerdown', () => {
        if (picked) return;
        picked = true;
        sfx.pop();
        for (const c of cards) c.destroy();
        this.start(f);
      });
      cards.push(card);
    });
  }

  private start(hero: Fighter): void {
    this.hero = hero;
    const others = FIGHTERS.filter(f => f.id !== hero.id);
    this.rival = others[Math.floor(Math.random() * others.length)];
    this.fight = newFight(hero.power);
    this.drawDojo();
    this.aura = this.add.circle(ME_X, FLOOR - 270, 300, 0xffe27a, 0.45).setDepth(1).setVisible(false);
    this.me = this.add.image(ME_X, FLOOR, textureOf(hero, 'ready')).setOrigin(0.5, 1).setDepth(3);
    this.him = this.add.image(HIM_X, FLOOR, textureOf(this.rival, 'ready')).setOrigin(0.5, 1).setFlipX(true).setDepth(2);
    this.sign = outlined(text(this, W / 2, 420, '', 130), '#ffffff', 16).setDepth(100);
    this.addButton(230, 0x4fbf6a, '👊', 'punch');
    this.addButton(530, 0x4fbf6a, '🦶', 'kick');
    this.addButton(830, 0x4fbf6a, '✋', 'chop');
    this.addButton(1300, 0xffd23f, POWER_ICON[hero.power], 'super');
    this.addButton(1780, 0xe8453c, '🛡️', 'block');
    this.bars = [this.addBar(160, 0xe8453c), this.addBar(W - 860, 0x3fa7ff), this.add.rectangle(166, 310, 688, 30, 0xffd23f).setOrigin(0, 0.5)];
    this.add.rectangle(160, 310, 700, 40).setOrigin(0, 0.5).setStrokeStyle(8, INK);
    hudTitle(this, t('karate.title'), { fade: true });
    this.done = false;
  }

  update(_time: number, delta: number): void {
    if (this.done) return;
    this.react(stepFight(this.fight, Math.min(delta, 33) / 1000, Math.random));
    this.bars[0].scaleX = this.fight.mine / MY_HEALTH;
    this.bars[1].scaleX = this.fight.his / HIS_HEALTH;
    this.bars[2].scaleX = this.fight.charge / CHARGE;
    this.aura.setVisible(this.fight.shield > 0);
    // buttons are pale until the last move is over
    for (const b of this.buttons) {
      const waiting = b.move === 'super' && this.fight.charge < CHARGE;
      b.c.setAlpha(this.fight.busy > 0 || waiting ? 0.45 : 1);
    }
  }

  /** A health bar, 700 wide from `x`; the fill is returned. */
  private addBar(x: number, color: number): Phaser.GameObjects.Rectangle {
    this.add.rectangle(x, 240, 700, 60, 0xffffff).setOrigin(0, 0.5).setStrokeStyle(10, INK);
    return this.add.rectangle(x + 6, 240, 688, 48, color).setOrigin(0, 0.5);
  }

  private drawDojo(): void {
    const g = this.add.graphics();
    g.lineStyle(10, 0xa0693a);
    for (let x = 100 - 7 * 308; x < W + BLEED; x += 308) g.lineBetween(x, 300, x, 1000);
    g.lineBetween(-BLEED, 300, W + BLEED, 300);
    g.fillStyle(0x6fc47a).fillRect(-BLEED, 1000, W + 2 * BLEED, H - 1000 + BLEED).lineStyle(8, INK).lineBetween(-BLEED, 1000, W + BLEED, 1000);
  }

  private addButton(x: number, color: number, glyph: string, move: Move): void {
    const disc = this.add.circle(0, 0, 130, color).setStrokeStyle(12, INK);
    const icon = text(this, 0, 8, glyph, 140);
    const c = this.add.container(x, 1350, [disc, icon]).setSize(300, 300).setInteractive().setDepth(10);
    this.buttons.push({ move, c });
    c.on('pointerdown', () => {
      if (this.done || this.fight.busy > 0) return;
      this.tweens.add({ targets: c, scale: 0.9, duration: 70, yoyo: true });
      this.move = move === 'block' || move === 'super' ? null : move;
      this.react(act(this.fight, move));
    });
  }

  private react(events: FightEvent[]): void {
    for (const e of events) {
      if (e === 'hit' || e === 'stopped') this.strikeHim(e === 'hit');
      else if (e === 'block') { sfx.click(); this.pose('guard', 900); }
      else if (e === 'super') this.superPower();
      else if (e === 'windup') {
        sfx.growl();
        this.him.setTexture(textureOf(this.rival, 'windup')).setTint(0xff9a9a);
        this.say(t('karate.block'), '#e8453c');
      } else if (e === 'guard') this.him.setTexture(textureOf(this.rival, 'guard')).clearTint();
      else if (e === 'ready') this.him.setTexture(textureOf(this.rival, 'ready')).clearTint();
      else if (e === 'parried') { sfx.crack(); this.lunge(); this.say('⭐', '#ffd23f'); }
      else if (e === 'ouch') {
        sfx.boing();
        this.lunge();
        this.tweens.add({ targets: this.me, angle: -14, duration: 160, yoyo: true });
        this.say('💫', '#ffffff');
      } else if (e === 'down') this.say(t('karate.up'), '#ffffff');
      else if (e === 'won') {
        this.done = true;
        this.time.delayedCall(800, () => this.bow());
      }
    }
  }

  private say(s: string, color: string): void {
    this.sign.setText(s).setColor(color).setAlpha(1);
    this.tweens.killTweensOf(this.sign);
    this.tweens.add({ targets: this.sign, alpha: 0, delay: 700, duration: 200 });
  }

  /** My fighter strikes a pose for a moment. */
  private pose(pose: Pose, ms: number): void {
    const key = textureOf(this.hero, pose);
    this.me.setTexture(key);
    this.time.delayedCall(ms, () => { if (!this.done && this.me.texture.key === key) this.me.setTexture(textureOf(this.hero, 'ready')); });
  }

  private superPower(): void {
    const power = this.hero.power;
    sfx[({ fire: 'fireball', ice: 'ding', heal: 'chest', bolt: 'laser', shield: 'ding' } as const)[power]]();
    this.say(t(`super.${power}`), '#ffd23f');
    this.pose('windup', 500);
    if (power === 'heal' || power === 'shield') {
      const glow = text(this, ME_X, FLOOR - 300, POWER_ICON[power], 300).setDepth(50);
      this.tweens.add({ targets: glow, y: glow.y - 200, alpha: 0, duration: 900, onComplete: () => glow.destroy() });
      return;
    }
    // something flies across the dojo
    const shot = text(this, ME_X + 150, FLOOR - 300, POWER_ICON[power], 260).setDepth(50);
    this.tweens.add({
      targets: shot, x: HIM_X, angle: power === 'fire' ? 360 : 0, duration: 350, ease: 'Quad.in',
      onComplete: () => {
        shot.destroy();
        this.him.setTexture(textureOf(this.rival, 'ready')).setTint(power === 'ice' ? 0x8fd8ff : power === 'bolt' ? 0xfff27a : 0xff8a5a);
        this.tweens.add({ targets: this.him, angle: { from: 0, to: 24 }, duration: 160, yoyo: true });
        if (power === 'fire') this.time.delayedCall(600, () => this.him.clearTint());
      },
    });
  }

  private strikeHim(landed: boolean): void {
    if (!this.move) return;
    const { pose, reach, hop, sound } = STRIKE[this.move];
    this.pose(pose, 400);
    this.tweens.add({ targets: this.me, x: { from: ME_X, to: HIM_X - reach }, duration: 140, hold: 80, yoyo: true });
    this.tweens.add({ targets: this.me, y: { from: FLOOR, to: FLOOR - hop }, duration: 140, ease: 'Quad.out', yoyo: true });
    if (landed) {
      sound();
      this.tweens.add({ targets: this.him, angle: { from: 0, to: 6 + ATTACK[this.move].damage * 5 }, duration: 120, delay: 100, yoyo: true });
    } else {
      sfx.click();
      this.say('🛡️', '#3fa7ff');
    }
  }

  /** The opponent's blow: in and out. */
  private lunge(): void {
    this.him.setTexture(textureOf(this.rival, 'punch')).clearTint();
    this.tweens.add({ targets: this.him, x: { from: HIM_X, to: ME_X + 290 }, duration: 150, hold: 80, yoyo: true });
  }

  /** Both bow to each other, as after every good bout. */
  private bow(): void {
    this.tweens.killTweensOf([this.me, this.him, this.sign]);
    this.sign.setText('');
    this.me.setTexture(textureOf(this.hero, 'ready')).setPosition(ME_X, FLOOR).setAngle(0);
    this.him.setTexture(textureOf(this.rival, 'ready')).setPosition(HIM_X, FLOOR).setAngle(0).clearTint();
    this.tweens.add({ targets: this.me, angle: 16, duration: 300, yoyo: true, hold: 300 });
    this.tweens.add({ targets: this.him, angle: -16, duration: 300, yoyo: true, hold: 300 });
    this.time.delayedCall(900, () => this.win(starsFor(this.fight.taken), { pay: true }));
  }
}
