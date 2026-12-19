import Phaser from 'phaser';
import { W } from '../../../core/layout';
import { StageScene } from '../../../core/MiniGame';
import { sfx } from '../../../core/sfx';
import { starsFor } from '../../../core/stars';
import { INK } from '../../../core/theme';
import { text } from '../../../core/touch';
import { counter, hudTitle, outlined, type Counter } from '../../../core/ui';
import { t, type Key } from '../../../i18n';
import { BAGS, CODE_LENGTH, LOCKS, WIRE_COLORS, colorCode, guardMs, lockOpens, nextGuard, wireEnds, type Guard } from './westLogic';

const SAFE = { x: W / 2, y: 900 };
const NEEDLE_SPEED = 170; // degrees per second
const WIRE_Y = 560;
const WIRE_GAP = 240;

/** The bank job, four puzzles in a row: cut off the alarm (join the wires), open the vault door (repeat the colours), open the
 *  safe (tap when the needle is on green), then carry off the money while the guard sleeps. */
export class BankRobbery extends StageScene {
  private parts: Phaser.GameObjects.GameObject[] = [];
  private misses = 0;
  private opened = 0;
  private bags = 0;
  private guard: Guard = 'asleep';
  private done = false;
  private needle: Phaser.GameObjects.Container | null = null;
  private hint!: Phaser.GameObjects.Text;

  constructor() { super('BankRobbery'); }

  create(): void {
    this.parts = []; this.misses = 0; this.opened = 0; this.bags = 0; this.guard = 'asleep'; this.done = false; this.needle = null;
    this.backdrop(0xb89c7a);
    hudTitle(this, t('bank.title'));
    this.hint = outlined(text(this, W / 2, 340, '', 70)).setDepth(10);
    this.wires();
  }

  private part<T extends Phaser.GameObjects.GameObject>(o: T): T { this.parts.push(o); return o; }

  /** A puzzle is solved: clear it away and put up the next. */
  private next(puzzle: () => void): void {
    this.time.delayedCall(700, () => {
      sfx.chest();
      this.parts.forEach((o) => o.destroy());
      this.parts = [];
      this.needle = null;
      puzzle();
    });
  }

  private say(key: Key): void { this.hint.setText(t(key)); }

  private wrong(): void {
    this.misses++;
    sfx.burp();
    this.cameras.main.shake(150, 0.007);
  }

  /** 1: join each wire on the left to the same colour on the right. */
  private wires(): void {
    this.say('bank.wires');
    const lines = this.part(this.add.graphics());
    let picked: { i: number; dot: Phaser.GameObjects.Arc } | null = null;
    let joined = 0;
    const dot = (x: number, row: number, color: number): Phaser.GameObjects.Arc =>
      this.part(this.add.circle(x, WIRE_Y + row * WIRE_GAP, 80, color).setStrokeStyle(10, INK).setInteractive());
    WIRE_COLORS.forEach((color, i) => {
      const d = dot(520, i, color);
      d.on('pointerdown', () => { picked?.dot.setScale(1); picked = { i, dot: d.setScale(1.25) }; sfx.click(); });
    });
    wireEnds(Math.random).forEach((c, row) => {
      const d = dot(1528, row, WIRE_COLORS[c]);
      d.on('pointerdown', () => {
        if (!picked) return;
        if (picked.i !== c) { this.wrong(); return; }
        sfx.ding();
        lines.lineStyle(36, WIRE_COLORS[c]).lineBetween(520, picked.dot.y, 1528, d.y);
        picked.dot.disableInteractive().setScale(1);
        d.disableInteractive();
        picked = null;
        if (++joined === WIRE_COLORS.length) this.next(() => this.keypad());
      });
    });
  }

  /** 2: the lamps show a row of colours; tap the same. */
  private keypad(): void {
    this.say('bank.watch');
    const code = colorCode(Math.random);
    let at = 0;
    let listening = false;
    const pads = WIRE_COLORS.map((color, i) => this.part(this.add.circle(W / 2 + (i - 1.5) * 360, 980, 150, color).setStrokeStyle(12, INK).setAlpha(0.4).setInteractive()));
    const lamps = Array.from({ length: CODE_LENGTH }, (_, i) => this.part(this.add.circle(W / 2 + (i - 1.5) * 130, 620, 45, 0x555555).setStrokeStyle(8, INK)));
    const flash = (i: number): void => {
      pads[i].setAlpha(1).setScale(1.1);
      sfx.beep();
      this.time.delayedCall(350, () => pads[i].active && pads[i].setAlpha(0.4).setScale(1));
    };
    const show = (): void => {
      listening = false;
      at = 0;
      lamps.forEach((l) => l.setFillStyle(0x555555));
      this.say('bank.watch');
      code.forEach((c, k) => this.time.delayedCall(600 + k * 700, () => flash(c)));
      this.time.delayedCall(600 + CODE_LENGTH * 700, () => { listening = true; this.say('bank.repeat'); });
    };
    pads.forEach((p, i) => p.on('pointerdown', () => {
      if (!listening) return;
      flash(i);
      if (code[at] !== i) { this.wrong(); show(); return; }
      lamps[at++].setFillStyle(WIRE_COLORS[i]);
      if (at === CODE_LENGTH) { listening = false; this.next(() => this.safe()); }
    }));
    show();
  }

  /** 3: the needle goes round; tap while it is on green. */
  private safe(): void {
    this.say('bank.lock');
    const safe = this.part(this.add.image(SAFE.x, SAFE.y, 'west-safe').setInteractive());
    const green = this.part(this.add.graphics({ x: SAFE.x, y: SAFE.y }));
    green.lineStyle(40, 0x2faa4a).beginPath().arc(0, 0, 250, -Math.PI / 2 - 0.44, -Math.PI / 2 + 0.44).strokePath();
    const bar = this.add.rectangle(0, -130, 22, 260, 0xe8453c).setStrokeStyle(5, INK);
    this.needle = this.part(this.add.container(SAFE.x, SAFE.y, [bar, this.add.circle(0, 0, 36, 0xffd23f).setStrokeStyle(6, INK)]).setAngle(180));
    const lamps = Array.from({ length: LOCKS }, (_, i) => this.part(this.add.circle(SAFE.x + (i - 1) * 130, 1380, 45, 0x555555).setStrokeStyle(8, INK)));
    safe.on('pointerdown', () => {
      if (!this.needle || this.opened >= LOCKS) return;
      if (!lockOpens(this.needle.angle)) { this.wrong(); return; }
      sfx.ding();
      lamps[this.opened++].setFillStyle(0x2faa4a);
      if (this.opened >= LOCKS) { safe.disableInteractive(); this.next(() => this.grab()); }
    });
  }

  /** 4: the safe is open: money bags, and a guard who does not sleep all the time. */
  private grab(): void {
    this.say('bank.grab');
    const goal: Counter = counter(this, BAGS);
    const face = this.add.image(1720, 900, 'west-guard').setScale(1.3);
    const mark = text(this, 1720, 560, '💤', 140);
    for (let i = 0; i < BAGS; i++) {
      const bag = this.add.image(300 + (i % 4) * 300, 800 + Math.floor(i / 4) * 360, 'money-bag').setInteractive();
      bag.on('pointerdown', () => {
        if (this.done) return;
        if (this.guard === 'awake') {
          this.misses++;
          sfx.whistle();
          this.cameras.main.shake(250, 0.01);
          return;
        }
        bag.disableInteractive();
        sfx.coin();
        this.tweens.add({ targets: bag, x: W / 2, y: 1500, scale: 0.3, duration: 400, onComplete: () => bag.destroy() });
        goal.set(++this.bags);
        if (this.bags >= BAGS) { this.done = true; this.time.delayedCall(600, () => this.win(starsFor(this.misses, [3, 7]), { pay: true })); }
      });
    }
    this.watch(face, mark);
  }

  private watch(face: Phaser.GameObjects.Image, mark: Phaser.GameObjects.Text): void {
    this.time.delayedCall(guardMs(this.guard, Math.random), () => {
      if (this.done) return;
      this.guard = nextGuard(this.guard);
      mark.setText(this.guard === 'asleep' ? '💤' : this.guard === 'stirring' ? '❗' : '👀');
      face.setTint(this.guard === 'awake' ? 0xff9a8a : 0xffffff);
      if (this.guard === 'stirring') sfx.growl();
      this.watch(face, mark);
    });
  }

  update(_t: number, delta: number): void {
    if (this.needle && this.opened < LOCKS) this.needle.angle += NEEDLE_SPEED * Math.min(delta, 50) / 1000;
  }
}
