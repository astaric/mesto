import Phaser from 'phaser';
import { W, H } from '../../../../core/layout';
import { StageScene } from '../../../../core/MiniGame';
import { sfx } from '../../../../core/sfx';
import { starsFor } from '../../../../core/stars';
import { INK } from '../../../../core/theme';
import { text, tapButton } from '../../../../core/touch';
import { circleButton, hudTitle, outlined } from '../../../../core/ui';
import { t, type Key } from '../../../../i18n';
import {
  COUNTED, LAMPS, lightsOn, newColors, newCount, newEscape, newLamps, openChest, openCupboard, toggle, use, type Count, type Escape, type Thing,
} from './jailLogic';
import { WIRE_COLORS, guardMs, nextGuard, type Guard } from '../westLogic';

const FLOOR = 1180;
/** Six places for each of the things to be counted (the first `n` of a row are there). */
const PLACES: [number, number][][] = [
  [[180, 1290], [900, 1420], [1440, 1270], [1040, 1470], [1880, 1330], [60, 1150]],
  [[310, 560], [760, 600], [1120, 560], [120, 640], [1330, 420], [1960, 620]],
  [[110, 330], [640, 290], [1310, 310], [980, 420], [1880, 300], [330, 420]],
  [[240, 260], [1660, 300], [820, 340], [1980, 880], [500, 720], [1170, 760]],
];
/** Where the four chalk marks are, the one with one stroke first. */
const CHALK_AT: [number, number][] = [[860, 700], [200, 800], [1300, 620], [640, 1100]];

/** Locked up in the sheriff's jail, and it takes a chain of puzzles to get out: a spoon and a loose brick, things to count for the
 *  chest, lamps behind the vent, colours chalked on the walls for the cupboard, and the guard's key, fished while he sleeps. */
export class Jail extends StageScene {
  private escape!: Escape;
  private count!: Count;
  private entered = [0, 0, 0];
  private colors: number[] = [];
  private lamps: boolean[] = [];
  private picked: number[] = [];
  private guard: Guard = 'asleep';
  private mark!: Phaser.GameObjects.Text;
  private watchman!: Phaser.GameObjects.Image;
  private misses = 0;
  private busy = false;
  private hint!: Phaser.GameObjects.Text;
  private bag: Phaser.GameObjects.Text[] = [];
  private panel: Phaser.GameObjects.Container | null = null;

  constructor() { super('Jail'); }

  create(): void {
    this.escape = newEscape(); this.count = newCount(Math.random); this.entered = [0, 0, 0];
    this.colors = newColors(Math.random); this.lamps = newLamps(Math.random); this.picked = []; this.guard = 'asleep';
    this.misses = 0; this.busy = false; this.bag = []; this.panel = null;
    this.backdrop(0x8a8178);
    this.drawCell();
    this.watch();
    hudTitle(this, t('jail.title'));
    this.hint = outlined(text(this, W / 2, 220, '', 56)).setDepth(20);
  }

  private drawCell(): void {
    const g = this.add.graphics();
    g.lineStyle(5, 0x6f665e);
    for (let y = 280; y < FLOOR; y += 110) {
      g.lineBetween(0, y, W, y);
      for (let x = (y / 110) % 2 ? 0 : 130; x < W; x += 260) g.lineBetween(x, y, x, y + 110);
    }
    g.fillStyle(0x6b5a4a).fillRect(0, FLOOR, W, H - FLOOR);
    // the bed
    g.fillStyle(0x7a4a2a).fillRect(130, 1000, 640, 90).fillRect(130, 900, 40, 300).fillRect(730, 990, 40, 210);
    g.fillStyle(0x9ab8d8).fillRoundedRect(170, 950, 560, 60, 20);
    this.thing('pillow', this.add.rectangle(280, 935, 190, 80, 0xffffff).setStrokeStyle(8, INK));
    this.thing('brick', this.add.rectangle(960, 940, 190, 90, 0xb5674a).setStrokeStyle(8, INK).setAngle(4));
    // the chest with three number wheels
    this.thing('chest', this.add.rectangle(1180, 1250, 300, 190, 0xa0693a).setStrokeStyle(10, INK));
    this.add.rectangle(1180, 1250, 70, 70, 0xffd23f).setStrokeStyle(6, INK);
    // the barred door, and the guard asleep behind it with the key on a hook
    this.thing('door', this.add.rectangle(1640, 800, 440, 760, 0x3a3430).setStrokeStyle(16, INK));
    this.watchman = this.add.image(1680, 960, 'west-guard').setScale(1.1);
    this.mark = text(this, 1760, 700, '💤', 100);
    this.add.circle(1520, 720, 75, 0xffd23f, 0.55); // so the key shows against the dark doorway
    this.thing('key', text(this, 1520, 720, '🗝️', 110));
    for (let x = 1460; x <= 1820; x += 90) this.add.rectangle(x, 800, 20, 760, 0x55606e).setStrokeStyle(4, INK);
    // the air vent and the little cupboard
    this.thing('vent', this.add.rectangle(560, 500, 220, 160, 0x55606e).setStrokeStyle(8, INK));
    for (let y = 450; y <= 550; y += 33) this.add.rectangle(560, y, 170, 12, 0x2b2622);
    this.thing('cupboard', this.add.rectangle(1130, 950, 200, 260, 0x8a5a2b).setStrokeStyle(10, INK));
    this.add.circle(1190, 950, 18, 0xffd23f).setStrokeStyle(5, INK);
    this.colors.forEach((c, k) => {
      const [x, y] = CHALK_AT[k];
      for (let n = 0; n <= k; n++) this.add.rectangle(x + (n - k / 2) * 30, y, 14, 80, WIRE_COLORS[c]).setAngle(8);
    });
    COUNTED.forEach((emoji, k) => PLACES[k].slice(0, this.count.counts[k]).forEach(([x, y]) => text(this, x, y, emoji, 90)));
  }

  private thing(name: Thing, o: Phaser.GameObjects.Rectangle | Phaser.GameObjects.Text): void {
    o.setInteractive().on('pointerdown', () => this.tap(name, o));
  }

  private say(key: Key): void {
    this.hint.setText(t(key)).setAlpha(1);
    this.tweens.killTweensOf(this.hint);
    this.tweens.add({ targets: this.hint, alpha: 0, delay: 3000, duration: 500 });
  }

  /** Put a found thing in the bag along the bottom. */
  private keep(emoji: string): void {
    const item = text(this, 140 + this.bag.length * 160, H - 90, emoji, 110).setDepth(10);
    this.bag.push(item);
    this.tweens.add({ targets: item, scale: 1.4, duration: 180, yoyo: true });
  }

  /** The guard sleeps, stirs and wakes, over and over: fishing for his key only works while he is not looking. */
  private watch(): void {
    this.time.delayedCall(guardMs(this.guard, Math.random), () => {
      if (this.escape.out) return;
      this.guard = nextGuard(this.guard);
      this.mark.setText(this.guard === 'asleep' ? '💤' : this.guard === 'stirring' ? '❗' : '👀');
      this.watchman.setTint(this.guard === 'awake' ? 0xff9a8a : 0xffffff);
      this.watch();
    });
  }

  private miss(): void {
    this.misses++;
    sfx.burp();
    this.cameras.main.shake(200, 0.008);
  }

  private tap(name: Thing, o: Phaser.GameObjects.Rectangle | Phaser.GameObjects.Text): void {
    if (this.busy || this.panel) return;
    if (name === 'key' && this.guard === 'awake') { this.miss(); this.say('jail.awake'); return; }
    const r = use(this.escape, name);
    if (r === 'spoon') {
      sfx.pop();
      this.tweens.add({ targets: o, x: 420, angle: -12, duration: 250 });
      this.keep('🥄');
      this.say('jail.spoon');
    } else if (r === 'note') {
      sfx.crack();
      this.tweens.add({ targets: o, x: o.x - 90, y: o.y + 170, angle: 25, duration: 300 });
      this.keep('📜');
      this.showNote();
    } else if (r === 'code') {
      sfx.click();
      this.openLock();
    } else if (r === 'lamps') {
      sfx.click();
      this.openLamps();
    } else if (r === 'colors') {
      sfx.click();
      this.openColors();
    } else if (r === 'key') {
      sfx.coin();
      o.destroy();
      this.keep('🗝️');
      this.say('jail.gotKey');
    } else if (r === 'out') {
      this.busy = true;
      sfx.chest();
      this.tweens.add({ targets: o, alpha: 0.2, scaleX: 0.15, duration: 600 });
      this.time.delayedCall(800, () => this.win(starsFor(this.misses, [2, 6]), { pay: true, message: 'jail.free' }));
    } else {
      sfx.boing();
      const why: Partial<Record<Thing, Key>> = { brick: 'jail.brick', key: 'jail.farKey', door: 'jail.locked', vent: 'jail.screws' };
      this.say(why[name] ?? 'jail.nothing');
    }
  }

  /** A panel over the cell, with its own ✕. */
  private open(height: number): Phaser.GameObjects.Container {
    const shade = this.add.rectangle(0, 0, W, H, 0x000000, 0.5).setInteractive();
    const paper = this.add.rectangle(0, 0, 1100, height, 0xf3dfb8).setStrokeStyle(12, INK);
    const panel = this.add.container(W / 2, H / 2, [shade, paper]).setDepth(30);
    panel.add(circleButton(this, '✕', () => this.close(), { x: 500, y: -height / 2 + 60 }));
    this.panel = panel;
    return panel;
  }

  private close(): void {
    this.panel?.destroy();
    this.panel = null;
  }

  /** The note says what to count, in the order of the chest's wheels. Before it is found, the wheels keep their secret. */
  private wheels(): string {
    return this.escape.note ? this.count.order.map((k) => COUNTED[k]).join('     ') : '❓     ❓     ❓';
  }

  private showNote(): void {
    const panel = this.open(500);
    panel.add([text(this, 0, -130, t('jail.note'), 60), text(this, 0, 60, this.wheels(), 140)]);
  }

  private openLock(): void {
    const panel = this.open(820);
    panel.add(text(this, 0, -320, this.wheels(), 100));
    this.entered.forEach((n, i) => {
      const x = (i - 1) * 300;
      const digit = text(this, x, -60, String(n), 180);
      const box = this.add.rectangle(x, -60, 220, 260, 0xffffff).setStrokeStyle(10, INK).setInteractive();
      box.on('pointerdown', () => {
        this.entered[i] = (this.entered[i] + 1) % 10;
        digit.setText(String(this.entered[i]));
        sfx.click();
      });
      panel.add([box, digit]);
    });
    panel.add(tapButton(this, 0, 240, t('jail.open'), () => {
      if (!openChest(this.escape, this.count, this.entered)) { this.miss(); return; }
      this.solved('🪛', 'jail.screwdriver');
    }));
  }

  private solved(emoji: string, hint: Key): void {
    this.close();
    sfx.ding();
    this.keep(emoji);
    this.say(hint);
  }

  /** Behind the vent: five switches, each turning three lamps; all must shine. */
  private openLamps(): void {
    const panel = this.open(620);
    panel.add(text(this, 0, -200, t('jail.lamps'), 60));
    const x = (i: number): number => (i - (LAMPS - 1) / 2) * 190;
    const bulbs = this.lamps.map((on, i) => this.add.circle(x(i), -30, 65, on ? 0xffe27a : 0x555555).setStrokeStyle(8, INK));
    panel.add(bulbs);
    bulbs.forEach((_, i) => {
      const sw = this.add.rectangle(x(i), 170, 130, 130, 0x8a8f9a).setStrokeStyle(8, INK).setInteractive();
      sw.on('pointerdown', () => {
        if (this.escape.string) return;
        this.lamps = toggle(this.lamps, i);
        this.lamps.forEach((on, k) => bulbs[k].setFillStyle(on ? 0xffe27a : 0x555555));
        sfx.click();
        if (lightsOn(this.escape, this.lamps)) this.time.delayedCall(500, () => this.solved('🧵', 'jail.string'));
      });
      panel.add(sw);
    });
  }

  /** The cupboard's lock: four colours, in the order of the chalk marks. */
  private openColors(): void {
    const panel = this.open(620);
    this.picked = [];
    panel.add(text(this, 0, -200, 'I      II      III      IIII', 70));
    const slots = WIRE_COLORS.map((_, i) => this.add.circle((i - 1.5) * 200, -60, 55, 0xffffff).setStrokeStyle(8, INK));
    panel.add(slots);
    WIRE_COLORS.forEach((color, c) => {
      const pad = this.add.circle((c - 1.5) * 230, 150, 95, color).setStrokeStyle(10, INK).setInteractive();
      pad.on('pointerdown', () => {
        if (this.picked.length >= WIRE_COLORS.length) return;
        sfx.click();
        slots[this.picked.length].setFillStyle(color);
        this.picked.push(c);
        if (this.picked.length < WIRE_COLORS.length) return;
        this.time.delayedCall(400, () => {
          if (this.panel !== panel) return;
          if (openCupboard(this.escape, this.colors, this.picked)) { this.solved('🧲', 'jail.magnet'); return; }
          this.miss();
          this.picked = [];
          slots.forEach((o) => o.setFillStyle(0xffffff));
        });
      });
      panel.add(pad);
    });
  }
}
