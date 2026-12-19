import Phaser from 'phaser';
import { W, H } from '../../../core/layout';
import { StageScene } from '../../../core/MiniGame';
import { Joystick } from '../../../core/Joystick';
import { earn } from '../../../core/profile';
import { sfx } from '../../../core/sfx';
import { text } from '../../../core/touch';
import { coinCounter, outlined, type CoinCounter } from '../../../core/ui';
import { t } from '../../../i18n';
import {
  ARMY_COINS, BATTLE_R, FIELD, RECRUIT_R, SHOWN_MAX, START, armies, civilians, fight, nearestBeatable, type Army,
} from './romeLogic';
import { restartRome, romeSave, saveRome } from './romeSave';

const SPEED = 620;
const FOLLOWERS = 40; // soldiers drawn behind the commander
const SOLDIER_SCALE = 0.3;

interface Camp { army: Army; men: Phaser.GameObjects.Image[]; label: Phaser.GameObjects.Text }

/** The great battlefield: lead your soldiers, walk over people to recruit them, and beat the twenty armies. */
export class Battlefield extends StageScene {
  private leader!: Phaser.GameObjects.Image;
  private followers: Phaser.GameObjects.Image[] = [];
  private mine!: Phaser.GameObjects.Text;
  private score!: Phaser.GameObjects.Text;
  private warn!: Phaser.GameObjects.Text;
  private arrow!: Phaser.GameObjects.Text;
  private camps: Camp[] = [];
  private people: (Phaser.GameObjects.Image | null)[] = [];
  private joy!: Joystick;
  private wallet!: CoinCounter;
  private fighting = false;

  constructor() { super('Battlefield'); }

  create(): void {
    this.followers = []; this.camps = []; this.people = []; this.fighting = false;
    this.backdrop(0x9ccc65).setScrollFactor(0).setDepth(FIELD.h + 3);
    this.cameras.main.setBounds(0, 0, FIELD.w, FIELD.h);
    this.drawField();

    civilians().forEach((p, i) => {
      if (romeSave.joined.includes(i)) { this.people.push(null); return; }
      const man = this.add.image(p.x, p.y, 'roman-civilian').setOrigin(0.5, 1).setScale(SOLDIER_SCALE).setDepth(p.y);
      this.tweens.add({ targets: man, angle: { from: -4, to: 4 }, duration: 500 + (i % 5) * 90, yoyo: true, repeat: -1 });
      this.people.push(man);
    });
    armies().forEach((army, i) => this.addCamp(army, i));

    this.leader = this.add.image(START.x, START.y, 'roman-leader').setOrigin(0.5, 1).setScale(0.4).setDepth(START.y);
    this.mine = outlined(text(this, START.x, START.y - 200, '', 70)).setDepth(FIELD.h + 1);
    this.arrow = outlined(text(this, 0, 0, '➤', 90), '#ffd23f').setDepth(FIELD.h + 1);
    this.muster();
    this.cameras.main.startFollow(this.leader, true, 0.12, 0.12);
    this.cameras.main.centerOn(START.x, START.y);

    this.wallet = coinCounter(this);
    this.wallet.icon.setScrollFactor(0).setDepth(FIELD.h + 2);
    this.wallet.label.setScrollFactor(0).setDepth(FIELD.h + 2);
    this.score = outlined(text(this, W / 2, 100, '', 70)).setScrollFactor(0).setDepth(FIELD.h + 2);
    this.warn = outlined(text(this, W / 2, H * 0.22, t('battle.title'), 70)).setScrollFactor(0).setDepth(FIELD.h + 2);
    this.warn.setWordWrapWidth(W - 400);
    this.fadeWarn();
    this.joy = new Joystick(this, { x: 260, y: H - 260, r: 140, zone: { maxX: 640, minY: 900 }, depth: FIELD.h + 2 });
    this.refresh();
  }

  private drawField(): void {
    const g = this.add.graphics().setDepth(-10);
    g.fillStyle(0x9ccc65).fillRect(0, 0, FIELD.w, FIELD.h);
    g.fillStyle(0x8bbf55);
    for (let i = 0; i < 260; i++) g.fillEllipse((i * 1237) % FIELD.w, (i * 797) % FIELD.h, 170, 70);
    g.fillStyle(0xd9bb78);
    for (let i = 0; i < 60; i++) g.fillEllipse((i * 911) % FIELD.w, (i * 1499) % FIELD.h, 240, 90);
    for (let i = 0; i < 45; i++) {
      const x = (i * 1733) % FIELD.w, y = (i * 1091) % FIELD.h;
      if (armies().some((a) => Math.hypot(a.x - x, a.y - y) < BATTLE_R + 100)) continue;
      this.add.image(x, y, 'rome-cypress').setOrigin(0.5, 1).setScale(0.45).setDepth(y);
    }
  }

  private addCamp(army: Army, i: number): void {
    if (romeSave.beaten.includes(i)) {
      this.camps.push({ army, men: [], label: this.add.text(army.x, army.y, '').setVisible(false) });
      return;
    }
    const n = Math.min(SHOWN_MAX, army.size);
    const men = Array.from({ length: n }, (_, k) => {
      const x = army.x + (k % 6 - 2.5) * 55, y = army.y + (Math.floor(k / 6) - 2) * 55 + 40;
      return this.add.image(x, y, 'roman-enemy').setOrigin(0.5, 1).setScale(SOLDIER_SCALE).setDepth(y);
    });
    const label = outlined(text(this, army.x, army.y - 250, String(army.size), 90)).setDepth(FIELD.h);
    this.camps.push({ army, men, label });
  }

  /** One drawn soldier behind the commander for each of the first `FOLLOWERS`. */
  private muster(): void {
    while (this.followers.length < Math.min(FOLLOWERS, romeSave.soldiers)) {
      this.followers.push(this.add.image(this.leader.x, this.leader.y, 'roman-soldier').setOrigin(0.5, 1).setScale(SOLDIER_SCALE));
    }
  }

  private refresh(): void {
    this.mine.setText(String(romeSave.soldiers));
    this.score.setText(t('battle.score', { n: romeSave.beaten.length, goal: this.camps.length }));
    this.camps.forEach((c) => c.label.setColor(c.army.size <= romeSave.soldiers ? '#7dff7a' : '#ff8a7a'));
  }

  private fadeWarn(): void {
    this.tweens.killTweensOf(this.warn);
    this.warn.setAlpha(1);
    this.tweens.add({ targets: this.warn, alpha: 0, delay: 2500, duration: 500 });
  }

  update(_t: number, delta: number): void {
    if (this.leaving) return;
    if (!this.fighting) this.move(Math.min(delta, 50) / 1000);
    this.follow();
    this.mine.setPosition(this.leader.x, this.leader.y - 190);
  }

  private move(dt: number): void {
    const v = this.joy.read();
    const l = this.leader;
    if (v.lengthSq() > 0.01) {
      l.x = Phaser.Math.Clamp(l.x + v.x * SPEED * dt, 80, FIELD.w - 80);
      l.y = Phaser.Math.Clamp(l.y + v.y * SPEED * dt, 200, FIELD.h - 40);
      if (Math.abs(v.x) > 0.1) l.setFlipX(v.x < 0);
      l.setAngle(Math.sin(this.time.now / 70) * 4);
    } else l.setAngle(0);
    l.setDepth(l.y);

    this.people.forEach((p, i) => {
      if (!p || Math.hypot(p.x - l.x, p.y - l.y) > RECRUIT_R) return;
      this.recruit(p, i);
    });

    const i = this.camps.findIndex((c, k) => !romeSave.beaten.includes(k) && Math.hypot(c.army.x - l.x, c.army.y - l.y) < BATTLE_R);
    if (i >= 0) this.meet(i);
  }

  /** A person walked over becomes a soldier. */
  private recruit(p: Phaser.GameObjects.Image, i: number): void {
    this.people[i] = null;
    romeSave.joined.push(i);
    romeSave.soldiers++;
    saveRome();
    sfx.pop();
    this.tweens.killTweensOf(p);
    p.setTexture('roman-soldier').setAngle(0);
    this.tweens.add({ targets: p, y: p.y - 80, duration: 180, yoyo: true, onComplete: () => {
      p.destroy();
      this.muster();
    } });
    this.refresh();
  }

  private meet(i: number): void {
    const camp = this.camps[i];
    const result = fight(romeSave.soldiers, camp.army.size);
    if (!result.won) {
      // back out of their camp, the way you came
      const a = Math.atan2(this.leader.y - camp.army.y, this.leader.x - camp.army.x);
      this.leader.setPosition(camp.army.x + Math.cos(a) * (BATTLE_R + 70), camp.army.y + Math.sin(a) * (BATTLE_R + 70));
      this.joy.reset();
      sfx.growl();
      this.warn.setText(t('battle.tooStrong', { n: camp.army.size }));
      this.fadeWarn();
      return;
    }
    this.fighting = true;
    this.joy.reset();
    camp.label.setVisible(false);
    for (let k = 0; k < 10; k++) {
      this.time.delayedCall(k * 120, () => {
        const x = camp.army.x + Phaser.Math.Between(-150, 150), y = camp.army.y + Phaser.Math.Between(-130, 90);
        const puff = this.add.circle(x, y, 40, 0xf1e3c0, 0.9).setDepth(FIELD.h);
        this.tweens.add({ targets: puff, scale: 2.2, alpha: 0, duration: 400, onComplete: () => puff.destroy() });
        sfx.chop();
      });
    }
    camp.men.forEach((m) => this.tweens.add({ targets: m, angle: Phaser.Math.Between(-25, 25), duration: 120, yoyo: true, repeat: 4 }));
    this.time.delayedCall(1300, () => this.conquer(i, result.soldiers));
  }

  /** Their soldiers put on your colours and run over to you. */
  private conquer(i: number, soldiers: number): void {
    const camp = this.camps[i];
    romeSave.beaten.push(i);
    romeSave.soldiers = soldiers;
    saveRome();
    earn(ARMY_COINS);
    this.wallet.refresh();
    sfx.yay();
    camp.men.forEach((m, k) => {
      m.setTexture('roman-soldier').setAngle(0);
      this.tweens.add({ targets: m, x: this.leader.x, y: this.leader.y, delay: k * 20, duration: 500, onComplete: () => m.destroy() });
    });
    camp.men = [];
    this.warn.setText(t('battle.joined', { n: camp.army.size }));
    this.fadeWarn();
    this.muster();
    this.refresh();
    this.time.delayedCall(1100, () => {
      if (romeSave.beaten.length < this.camps.length) { this.fighting = false; return; }
      restartRome(); // the next visit is a new war
      this.win(3, { pay: true, message: 'battle.won', ms: 2500 });
    });
  }

  /** Soldiers trail the commander in rows of eight; the arrow shows the way to the nearest army you can beat. */
  private follow(): void {
    const l = this.leader;
    const side = l.flipX ? 1 : -1;
    this.followers.forEach((s, k) => {
      const tx = l.x + side * (90 + Math.floor(k / 8) * 60), ty = l.y + (k % 8 - 3.5) * 36;
      const moved = Math.abs(tx - s.x) > 8 || Math.abs(ty - s.y) > 8;
      s.x += (tx - s.x) * 0.09;
      s.y += (ty - s.y) * 0.09;
      s.setFlipX(l.flipX).setDepth(s.y).setAngle(moved ? Math.sin(this.time.now / 80 + k) * 6 : 0);
    });
    const i = nearestBeatable(l, romeSave.soldiers, romeSave.beaten, this.camps.map((c) => c.army));
    const c = i >= 0 ? this.camps[i].army : null;
    const far = c !== null && Math.hypot(c.x - l.x, c.y - l.y) > 700;
    this.arrow.setVisible(far);
    if (far) {
      const a = Math.atan2(c.y - l.y, c.x - l.x);
      this.arrow.setPosition(l.x + Math.cos(a) * 280, l.y - 60 + Math.sin(a) * 280).setRotation(a);
    }
  }
}
