import Phaser from 'phaser';
import { W, H } from '../../../../core/layout';
import { StageScene } from '../../../../core/MiniGame';
import { sfx } from '../../../../core/sfx';
import { starsFor } from '../../../../core/stars';
import { INK } from '../../../../core/theme';
import { text, tapButton } from '../../../../core/touch';
import { circleButton, hudTitle, outlined } from '../../../../core/ui';
import { t, type Key } from '../../../../i18n';
import { COUNTED, newCode, newEscape, tryCode, use, type Escape, type Thing } from './jailLogic';

const FLOOR = 1180;
/** Where the mice, candles and spiders to be counted sit (the first `n` of each row are there). */
const PLACES: [number, number][][] = [
  [[180, 1290], [900, 1420], [1440, 1270], [1040, 1470]],
  [[420, 560], [760, 600], [1120, 560], [120, 640]],
  [[110, 330], [640, 290], [1310, 310], [980, 420]],
];

/** Locked up in the sheriff's jail: find a way out. Spoon, loose brick, a code to count, a magnet for the guard's key, the door. */
export class Jail extends StageScene {
  private escape!: Escape;
  private code: number[] = [];
  private entered = [0, 0, 0];
  private misses = 0;
  private busy = false;
  private hint!: Phaser.GameObjects.Text;
  private bag: Phaser.GameObjects.Text[] = [];
  private panel: Phaser.GameObjects.Container | null = null;

  constructor() { super('Jail'); }

  create(): void {
    this.escape = newEscape(); this.code = newCode(Math.random); this.entered = [0, 0, 0];
    this.misses = 0; this.busy = false; this.bag = []; this.panel = null;
    this.backdrop(0x8a8178);
    this.drawCell();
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
    this.add.image(1680, 960, 'west-guard').setScale(1.1);
    text(this, 1760, 700, '💤', 100);
    this.add.circle(1520, 720, 75, 0xffd23f, 0.55); // so the key shows against the dark doorway
    this.thing('key', text(this, 1520, 720, '🗝️', 110));
    for (let x = 1460; x <= 1820; x += 90) this.add.rectangle(x, 800, 20, 760, 0x55606e).setStrokeStyle(4, INK);
    COUNTED.forEach((emoji, k) => PLACES[k].slice(0, this.code[k]).forEach(([x, y]) => text(this, x, y, emoji, 90)));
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

  private tap(name: Thing, o: Phaser.GameObjects.Rectangle | Phaser.GameObjects.Text): void {
    if (this.busy || this.panel) return;
    const r = use(this.escape, name);
    if (r === 'spoon') {
      sfx.pop();
      this.tweens.add({ targets: o, x: 420, angle: -12, duration: 250 });
      this.keep('🥄');
      this.say('jail.spoon');
    } else if (r === 'note') {
      sfx.crack();
      this.tweens.add({ targets: o, x: o.x + 210, y: o.y + 60, angle: 25, duration: 300 });
      this.keep('📜');
      this.showNote();
    } else if (r === 'code') {
      sfx.click();
      this.openLock();
    } else if (r === 'key') {
      sfx.coin();
      o.destroy();
      this.keep('🗝️');
      this.say('jail.gotKey');
    } else if (r === 'out') {
      this.busy = true;
      sfx.chest();
      this.tweens.add({ targets: o, alpha: 0.2, scaleX: 0.15, duration: 600 });
      this.time.delayedCall(800, () => this.win(starsFor(this.misses), { pay: true, message: 'jail.free' }));
    } else {
      sfx.boing();
      this.say(name === 'brick' ? 'jail.brick' : name === 'key' ? 'jail.farKey' : name === 'door' ? 'jail.locked' : 'jail.nothing');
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

  /** The note says what to count, in which order. It can be read again by opening the chest. */
  private showNote(): void {
    const panel = this.open(500);
    panel.add([text(this, 0, -130, t('jail.note'), 60), text(this, 0, 60, COUNTED.join('   '), 140)]);
  }

  private openLock(): void {
    const panel = this.open(820);
    panel.add(text(this, 0, -320, this.escape.note ? COUNTED.join('     ') : '❓     ❓     ❓', 100));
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
      if (!tryCode(this.escape, this.code, this.entered)) {
        this.misses++;
        sfx.burp();
        this.cameras.main.shake(200, 0.008);
        return;
      }
      this.close();
      sfx.ding();
      this.keep('🧲');
      this.say('jail.magnet');
    }));
  }
}
