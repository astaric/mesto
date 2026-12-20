import Phaser from 'phaser';
import { W, H, BLEED } from '../../../core/layout';
import { StageScene } from '../../../core/MiniGame';
import { Joystick } from '../../../core/Joystick';
import { earn } from '../../../core/profile';
import { sfx } from '../../../core/sfx';
import { text } from '../../../core/touch';
import { coinCounter, outlined, type CoinCounter } from '../../../core/ui';
import { t } from '../../../i18n';
import {
  ARMY_COINS, ARMY_MAX, BATTLE_R, CIVILIANS, FIELD, NEW_PERSON_MS, PICKUP_R, RECRUIT_R, SHOWN_MAX, START,
  camps, civilians, fight, march, nearestBeatable, nextGoal, type Point,
} from './romeLogic';
import { restartRome, romeSave, saveRome } from './romeSave';

const SPEED = 620;
const FOLLOWERS = 40; // soldiers drawn behind the commander
const SOLDIER_SCALE = 0.3;
const PUSH_PAUSE_MS = 1200; // after being sent back, this long before the same army can do it again

/** An enemy army on the march: its men move together in `body`; `goal` is where it is heading. */
interface Troop { x: number; y: number; size: number; goal: Point; body: Phaser.GameObjects.Container; label: Phaser.GameObjects.Text }

/** The great battlefield: lead your soldiers, walk over people to recruit them (the marching enemy armies do the same), and beat all twenty. */
export class Battlefield extends StageScene {
  private leader!: Phaser.GameObjects.Image;
  private followers: Phaser.GameObjects.Image[] = [];
  private mine!: Phaser.GameObjects.Text;
  private score!: Phaser.GameObjects.Text;
  private warn!: Phaser.GameObjects.Text;
  private arrow!: Phaser.GameObjects.Text;
  private troops: Troop[] = [];
  private people: Phaser.GameObjects.Image[] = [];
  private pushedAt = 0;
  private joy!: Joystick;
  private wallet!: CoinCounter;
  private fighting = false;

  constructor() { super('Battlefield'); }

  create(): void {
    this.followers = []; this.troops = []; this.people = []; this.fighting = false; this.pushedAt = -PUSH_PAUSE_MS;
    this.backdrop(0x9ccc65).setScrollFactor(0).setDepth(FIELD.h + 3);
    this.followWorld(0, 0, FIELD.w, FIELD.h);
    this.drawField();

    civilians().forEach((p) => this.addPerson(p));
    camps().forEach((p, i) => this.addTroop(p, i));
    this.time.addEvent({ delay: NEW_PERSON_MS, loop: true, callback: () => this.newPerson() });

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
    this.pin(this.score, W / 2, 100);
    this.pin(this.warn, W / 2, H * 0.22);
    this.fadeWarn();
    this.joy = new Joystick(this, { x: 260, y: H - 260, r: 140, zone: { maxX: 640, minY: 900 }, depth: FIELD.h + 2 });
    this.refresh();
  }

  private drawField(): void {
    const g = this.add.graphics().setDepth(-10);
    g.fillStyle(0x9ccc65).fillRect(-BLEED, -BLEED, FIELD.w + 2 * BLEED, FIELD.h + 2 * BLEED);
    g.fillStyle(0x8bbf55);
    for (let i = 0; i < 260; i++) g.fillEllipse((i * 1237) % FIELD.w, (i * 797) % FIELD.h, 170, 70);
    g.fillStyle(0xd9bb78);
    for (let i = 0; i < 60; i++) g.fillEllipse((i * 911) % FIELD.w, (i * 1499) % FIELD.h, 240, 90);
    for (let i = 0; i < 45; i++) {
      const x = (i * 1733) % FIELD.w, y = (i * 1091) % FIELD.h;
      if (camps().some((a) => Math.hypot(a.x - x, a.y - y) < BATTLE_R + 100)) continue;
      this.add.image(x, y, 'rome-cypress').setOrigin(0.5, 1).setScale(0.45).setDepth(y);
    }
  }

  private addPerson(p: Point): void {
    const man = this.add.image(p.x, p.y, 'roman-civilian').setOrigin(0.5, 1).setScale(SOLDIER_SCALE).setDepth(p.y);
    this.tweens.add({ targets: man, angle: { from: -4, to: 4 }, duration: Phaser.Math.Between(500, 900), yoyo: true, repeat: -1 });
    this.people.push(man);
  }

  /** Someone new comes to the field, out of the commander's sight. */
  private newPerson(): void {
    if (this.people.length >= CIVILIANS || this.fighting) return;
    const p = { x: Phaser.Math.Between(150, FIELD.w - 150), y: Phaser.Math.Between(250, FIELD.h - 150) };
    if (!this.cameras.main.worldView.contains(p.x, p.y)) this.addPerson(p);
  }

  private addTroop(p: Point, i: number): void {
    const body = this.add.container(p.x, p.y).setDepth(p.y);
    const label = outlined(text(this, p.x, p.y - 250, '', 90)).setDepth(FIELD.h);
    const troop: Troop = { x: p.x, y: p.y, size: romeSave.sizes[i], goal: nextGoal(p, Math.random), body, label };
    this.troops.push(troop);
    if (romeSave.beaten.includes(i)) { body.setVisible(false); label.setVisible(false); return; }
    this.enlist(troop);
  }

  /** Draw the army's soldiers: one for each, up to `SHOWN_MAX`, in rows of six. */
  private enlist(troop: Troop): void {
    for (let k = troop.body.length; k < Math.min(SHOWN_MAX, troop.size); k++) {
      troop.body.add(this.add.image((k % 6 - 2.5) * 55, (Math.floor(k / 6) - 2) * 55 + 40, 'roman-enemy').setOrigin(0.5, 1).setScale(SOLDIER_SCALE));
    }
  }

  /** One drawn soldier behind the commander for each of the first `FOLLOWERS`. */
  private muster(): void {
    while (this.followers.length < Math.min(FOLLOWERS, romeSave.soldiers)) {
      this.followers.push(this.add.image(this.leader.x, this.leader.y, 'roman-soldier').setOrigin(0.5, 1).setScale(SOLDIER_SCALE));
    }
  }

  private refresh(): void {
    this.mine.setText(String(romeSave.soldiers));
    this.score.setText(t('battle.score', { n: romeSave.beaten.length, goal: this.troops.length }));
    this.troops.forEach((c) => c.label.setText(String(c.size)).setColor(c.size <= romeSave.soldiers ? '#7dff7a' : '#ff8a7a'));
  }

  private fadeWarn(): void {
    this.tweens.killTweensOf(this.warn);
    this.warn.setAlpha(1);
    this.tweens.add({ targets: this.warn, alpha: 0, delay: 2500, duration: 500 });
  }

  update(_t: number, delta: number): void {
    if (this.leaving) return;
    if (!this.fighting) {
      const dt = Math.min(delta, 50) / 1000;
      this.marchTroops(dt);
      this.move(dt);
    }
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

    for (let i = this.people.length - 1; i >= 0; i--) {
      if (Math.hypot(this.people[i].x - l.x, this.people[i].y - l.y) <= RECRUIT_R) this.recruit(i);
    }

    const i = this.troops.findIndex((c, k) => !romeSave.beaten.includes(k) && Math.hypot(c.x - l.x, c.y - l.y) < BATTLE_R);
    if (i >= 0) this.meet(i);
  }

  /** The armies wander about the field and take along whoever they walk over. */
  private marchTroops(dt: number): void {
    this.troops.forEach((c, i) => {
      if (romeSave.beaten.includes(i)) return;
      if (march(c, c.goal, dt)) c.goal = nextGoal(c, Math.random);
      c.body.setPosition(c.x, c.y + Math.abs(Math.sin(this.time.now / 160 + i)) * -8).setDepth(c.y);
      c.label.setPosition(c.x, c.y - 250);
      for (let p = this.people.length - 1; p >= 0 && c.size < ARMY_MAX; p--) {
        const man = this.people[p];
        if (Math.hypot(man.x - c.x, man.y - c.y) > PICKUP_R) continue;
        this.people.splice(p, 1);
        this.tweens.killTweensOf(man);
        man.destroy();
        c.size++;
        romeSave.sizes[i] = c.size;
        saveRome();
        this.enlist(c);
        this.refresh();
      }
    });
  }

  /** A person walked over becomes a soldier. */
  private recruit(i: number): void {
    const [p] = this.people.splice(i, 1);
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
    const troop = this.troops[i];
    const result = fight(romeSave.soldiers, troop.size);
    if (!result.won) {
      if (this.time.now - this.pushedAt < PUSH_PAUSE_MS) return;
      this.pushedAt = this.time.now;
      // back out of their way
      const a = Math.atan2(this.leader.y - troop.y, this.leader.x - troop.x);
      this.leader.setPosition(
        Phaser.Math.Clamp(troop.x + Math.cos(a) * (BATTLE_R + 90), 80, FIELD.w - 80),
        Phaser.Math.Clamp(troop.y + Math.sin(a) * (BATTLE_R + 90), 200, FIELD.h - 40),
      );
      this.joy.reset();
      sfx.growl();
      this.warn.setText(t('battle.tooStrong', { n: troop.size }));
      this.fadeWarn();
      return;
    }
    this.fighting = true;
    this.joy.reset();
    troop.label.setVisible(false);
    for (let k = 0; k < 10; k++) {
      this.time.delayedCall(k * 120, () => {
        const x = troop.x + Phaser.Math.Between(-150, 150), y = troop.y + Phaser.Math.Between(-130, 90);
        const puff = this.add.circle(x, y, 40, 0xf1e3c0, 0.9).setDepth(FIELD.h);
        this.tweens.add({ targets: puff, scale: 2.2, alpha: 0, duration: 400, onComplete: () => puff.destroy() });
        sfx.chop();
      });
    }
    (troop.body.list as Phaser.GameObjects.Image[]).forEach((m) => this.tweens.add({ targets: m, angle: Phaser.Math.Between(-25, 25), duration: 120, yoyo: true, repeat: 4 }));
    this.time.delayedCall(1300, () => this.conquer(i, result.soldiers));
  }

  /** Their soldiers put on your colours and run over to you. */
  private conquer(i: number, soldiers: number): void {
    const troop = this.troops[i];
    romeSave.beaten.push(i);
    romeSave.soldiers = soldiers;
    saveRome();
    earn(ARMY_COINS);
    this.wallet.refresh();
    sfx.yay();
    (troop.body.list.slice() as Phaser.GameObjects.Image[]).forEach((m, k) => {
      troop.body.remove(m);
      m.setPosition(troop.x + m.x, troop.y + m.y).setDepth(troop.y + 1).setTexture('roman-soldier').setAngle(0);
      this.add.existing(m);
      this.tweens.add({ targets: m, x: this.leader.x, y: this.leader.y, delay: k * 20, duration: 500, onComplete: () => m.destroy() });
    });
    this.warn.setText(t('battle.joined', { n: troop.size }));
    this.fadeWarn();
    this.muster();
    this.refresh();
    this.time.delayedCall(1100, () => {
      if (romeSave.beaten.length < this.troops.length) { this.fighting = false; return; }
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
    const i = nearestBeatable(l, romeSave.soldiers, romeSave.beaten, this.troops);
    const c = i >= 0 ? this.troops[i] : null;
    const far = c !== null && Math.hypot(c.x - l.x, c.y - l.y) > 700;
    this.arrow.setVisible(far);
    if (far) {
      const a = Math.atan2(c.y - l.y, c.x - l.x);
      this.arrow.setPosition(l.x + Math.cos(a) * 280, l.y - 60 + Math.sin(a) * 280).setRotation(a);
    }
  }
}
