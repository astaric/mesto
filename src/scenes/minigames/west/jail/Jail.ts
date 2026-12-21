import Phaser from 'phaser';
import { W, H, BLEED } from '../../../../core/layout';
import { StageScene } from '../../../../core/MiniGame';
import { sfx } from '../../../../core/sfx';
import { starsFor } from '../../../../core/stars';
import { INK } from '../../../../core/theme';
import { text, tapButton } from '../../../../core/touch';
import { circleButton, hudTitle, outlined } from '../../../../core/ui';
import { t, type Key } from '../../../../i18n';
import {
  COUNTED, LAMPS, NEEDS, ROOM_COUNT, combine, held, lightsOn, newColors, newCount, newEscape, newLamps, openChest, openCupboard, roomOf, solvePuzzle, toggle, use, type Count, type Escape, type Item, type Level, type Thing,
} from './jailLogic';
import { readRoom, saveRoom } from './jailSave';
import { makePuzzle } from './panels';
import { WIRE_COLORS, guardMs, nextGuard, type Guard } from '../westLogic';

const FLOOR = 1180;
/** Six places for each of the things to be counted (the first `n` of a row are there). */
const PLACES: [number, number][][] = [
  [[180, 1290], [900, 1420], [1440, 1270], [1040, 1470], [1880, 1330], [60, 1150]],
  [[310, 560], [760, 600], [1120, 560], [120, 640], [1330, 420], [1960, 620]],
  [[110, 330], [640, 290], [1310, 310], [980, 420], [1880, 300], [330, 420]],
  [[240, 260], [1660, 300], [820, 340], [1980, 880], [500, 720], [1170, 760]],
];
const EMOJI: Record<Item, string> = { spoon: '🥄', note: '📜', screwdriver: '🪛', string: '🧵', magnet: '🧲', rod: '🎣', key: '🗝️' };
/** Where the four chalk marks are, the one with one stroke first. */
const CHALK_AT: [number, number][] = [[860, 700], [200, 800], [1300, 620], [640, 1100]];

/** Locked up in the sheriff's jail: rooms to get out of one after the other, each with its own task and a harder one than the one
 *  before (what is in which is in `ROOMS`). Some have one puzzle on the wall that pays with the key; the others a chain of things
 *  to find and use, up to the last: spoon and loose brick, things to count for the chest, lamps behind the vent, colours chalked
 *  on the walls for the cupboard, and the guard's key, fished while he sleeps. */
export class Jail extends StageScene {
  private level: Level = 1;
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
  private bag: { item: Item; slot: Phaser.GameObjects.Container }[] = [];
  private selected: Item | null = null;
  private things: [Thing, Phaser.GameObjects.Rectangle | Phaser.GameObjects.Text][] = [];
  private panel: Phaser.GameObjects.Container | null = null;
  private puzzle: ReturnType<typeof makePuzzle> | null = null;

  constructor() { super('Jail'); }

  /** Only the way in from the town is a play, not each room after it. */
  protected override startsPlay(): boolean { return !(this.sys.settings.data as { room?: Level }).room; }

  /** `data` comes from the room before; on the way in from the town it is the room you had got to. */
  create(data: { room?: Level; misses?: number } = {}): void {
    this.level = data.room ?? readRoom();
    this.escape = newEscape(this.level); this.count = newCount(Math.random, this.level); this.entered = this.count.order.map(() => 0);
    const kind = roomOf(this.level).puzzle;
    this.puzzle = kind ? makePuzzle(kind, Math.random) : null;
    this.colors = newColors(Math.random); this.lamps = newLamps(Math.random);
    this.misses = data.misses ?? 0;
    this.backdrop(0x8a8178);
    this.drawCell();
    if (this.has('key')) this.watch();
    hudTitle(this, t('jail.title', { n: this.level, of: ROOM_COUNT }));
    this.hint = outlined(text(this, W / 2, 220, '', 56)).setDepth(20);
    if (this.has('puzzle')) this.say('jail.board');
  }

  private has(thing: Thing): boolean { return roomOf(this.level).things.includes(thing); }

  private drawCell(): void {
    const g = this.add.graphics();
    g.lineStyle(5, 0x6f665e);
    for (let y = 280; y < FLOOR; y += 110) {
      g.lineBetween(-BLEED, y, W + BLEED, y);
      for (let x = ((y / 110) % 2 ? 0 : 130) - 8 * 260; x < W + BLEED; x += 260) g.lineBetween(x, y, x, y + 110);
    }
    g.fillStyle(0x6b5a4a).fillRect(-BLEED, FLOOR, W + 2 * BLEED, H - FLOOR + BLEED);
    // the bed
    g.fillStyle(0x7a4a2a).fillRect(130, 1000, 640, 90).fillRect(130, 900, 40, 300).fillRect(730, 990, 40, 210);
    g.fillStyle(0x9ab8d8).fillRoundedRect(170, 950, 560, 60, 20);
    const pillow = this.add.rectangle(280, 935, 190, 80, 0xffffff).setStrokeStyle(8, INK);
    if (this.has('pillow')) this.thing('pillow', pillow);
    if (this.puzzle) {
      this.thing('puzzle', this.add.rectangle(900, 620, 360, 320, 0xf3dfb8).setStrokeStyle(14, INK));
      text(this, 900, 620, this.puzzle.icon, 180);
    }
    if (this.has('brick')) this.thing('brick', this.add.rectangle(960, 940, 190, 90, 0xb5674a).setStrokeStyle(8, INK).setAngle(4));
    if (this.has('chest')) {
      this.thing('chest', this.add.rectangle(1180, 1250, 300, 190, 0xa0693a).setStrokeStyle(10, INK));
      this.add.rectangle(1180, 1250, 70, 70, 0xffd23f).setStrokeStyle(6, INK);
    }
    this.drawDoor();
    if (this.has('vent')) {
      this.thing('vent', this.add.rectangle(560, 500, 220, 160, 0x55606e).setStrokeStyle(8, INK));
      for (let y = 450; y <= 550; y += 33) this.add.rectangle(560, y, 170, 12, 0x2b2622);
    }
    if (this.has('cupboard')) {
      this.thing('cupboard', this.add.rectangle(1130, 950, 200, 260, 0x8a5a2b).setStrokeStyle(10, INK));
      this.add.circle(1190, 950, 18, 0xffd23f).setStrokeStyle(5, INK);
      this.colors.forEach((c, k) => {
        const [x, y] = CHALK_AT[k];
        for (let n = 0; n <= k; n++) this.add.rectangle(x + (n - k / 2) * 30, y, 14, 80, WIRE_COLORS[c]).setAngle(8);
      });
    }
    if (this.has('chest')) {
      this.count.counts.forEach((n, k) => PLACES[k].slice(0, n).forEach(([x, y]) => text(this, x, y, COUNTED[k], 90)));
    }
  }

  /** The barred door; where there is a key to fish for, the guard sits behind it with the key on a hook. */
  private drawDoor(): void {
    this.thing('door', this.add.rectangle(1640, 800, 440, 760, 0x3a3430).setStrokeStyle(16, INK));
    if (this.has('key')) {
      this.watchman = this.add.image(1680, 960, 'west-guard').setScale(1.1);
      this.mark = text(this, 1760, 700, '💤', 100);
      this.add.circle(1520, 720, 75, 0xffd23f, 0.55); // so the key shows against the dark doorway
      this.thing('key', text(this, 1520, 720, '🗝️', 110));
    }
    for (let x = 1460; x <= 1820; x += 90) this.add.rectangle(x, 800, 20, 760, 0x55606e).setStrokeStyle(4, INK);
  }

  private thing(name: Thing, o: Phaser.GameObjects.Rectangle | Phaser.GameObjects.Text): void {
    this.things.push([name, o]);
    o.setInteractive().on('pointerdown', () => {
      const item = this.selected;
      this.selected = null;
      this.tap(name, o, item);
      this.drawBag();
    });
  }

  private say(key: Key): void {
    this.hint.setText(t(key)).setAlpha(1);
    this.tweens.killTweensOf(this.hint);
    this.tweens.add({ targets: this.hint, alpha: 0, delay: 3000, duration: 500 });
  }

  /** The bag along the bottom: tap a thing and then where to use it, or drag it there. */
  private drawBag(): void {
    this.bag.forEach(({ slot }) => slot.destroy());
    this.bag = held(this.escape).map((item, i) => {
      const back = this.add.circle(0, 0, 80, item === this.selected ? 0xffd23f : 0xf3dfb8).setStrokeStyle(8, INK);
      const slot = this.add.container(120 + i * 180, H - 100, [back, text(this, 0, 0, EMOJI[item], 100)]).setDepth(10).setSize(170, 170);
      slot.setInteractive({ draggable: true });
      slot.on('drag', (_p: Phaser.Input.Pointer, x: number, y: number) => slot.setPosition(x, y));
      slot.on('dragend', (p: Phaser.Input.Pointer) => {
        if (p.getDistance() < 40) this.pick(item);
        else this.drop(item, p.worldX, p.worldY);
        this.drawBag();
      });
      return { item, slot };
    });
  }

  /** A tap on a thing in the bag: the note is read, two things are put together, or it gets ready to be used. */
  private pick(item: Item): void {
    if (this.busy || this.panel) return;
    sfx.click();
    if (item === 'note') { this.selected = null; this.showNote(); return; }
    if (this.selected && this.join(this.selected, item)) return;
    this.selected = this.selected === item ? null : item;
  }

  /** A thing dragged out of the bag and let go. */
  private drop(item: Item, x: number, y: number): void {
    if (this.busy || this.panel) return;
    this.selected = null;
    const other = this.bag.find((b) => b.item !== item && b.slot.getBounds().contains(x, y));
    if (other) { this.join(item, other.item); return; }
    // the key hangs in front of the door, so it is looked for first
    const hit = (['key', 'puzzle', 'brick', 'vent', 'cupboard', 'chest', 'pillow', 'door'] as const)
      .flatMap((name) => this.things.filter(([n]) => n === name))
      .find(([, o]) => o.active && o.getBounds().contains(x, y));
    if (hit) this.tap(hit[0], hit[1], item);
  }

  private join(a: Item, b: Item): boolean {
    if (!combine(this.escape, a, b)) return false;
    this.selected = null;
    sfx.ding();
    this.say('jail.rod');
    return true;
  }

  /** The guard sleeps, stirs and wakes, over and over: fishing for his key only works while he is not looking. */
  private watch(): void {
    // the guard of the first fishing room sleeps twice as long
    const ms = guardMs(this.guard, Math.random) * (roomOf(this.level).chest === 'magnet' && this.guard === 'asleep' ? 2 : 1);
    this.time.delayedCall(ms, () => {
      if (this.escape.done.door) return;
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

  private tap(name: Thing, o: Phaser.GameObjects.Rectangle | Phaser.GameObjects.Text, item: Item | null): void {
    if (this.busy || this.panel) return;
    if (name === 'key' && item === 'rod' && this.guard === 'awake') { this.miss(); this.say('jail.awake'); return; }
    const r = use(this.escape, name, item);
    if (r === 'spoon' || r === 'string') {
      sfx.pop();
      this.tweens.add({ targets: o, x: 420, angle: -12, duration: 250 });
      this.say(r === 'spoon' ? 'jail.spoon' : 'jail.foundString');
    } else if (r === 'note' || (r === 'key' && name === 'brick')) {
      sfx.crack();
      this.tweens.add({ targets: o, x: o.x - 90, y: o.y + 170, angle: 25, duration: 300 });
      if (r === 'note') this.showNote();
      else this.say('jail.gotKey');
    } else if (r === 'puzzle') {
      sfx.click();
      this.openPuzzle();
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
      this.say('jail.gotKey');
    } else if (r === 'out') {
      this.busy = true;
      sfx.chest();
      this.tweens.add({ targets: o, alpha: 0.2, scaleX: 0.15, duration: 600 });
      this.time.delayedCall(800, () => this.escaped());
    } else {
      sfx.boing();
      const why: Partial<Record<Thing, Key>> = { brick: 'jail.brick', key: 'jail.farKey', door: 'jail.locked', vent: 'jail.screws' };
      const need = NEEDS[name];
      if (item) this.say('jail.notHere');
      else if (need && held(this.escape).includes(need)) this.say('jail.pick');
      else this.say(why[name] ?? 'jail.nothing');
    }
    this.drawBag();
  }

  /** Out of this room: on into the next one, or, out of the last, free (and next time from the first again). */
  private escaped(): void {
    if (this.leaving) return;
    if (this.level === ROOM_COUNT) {
      saveRoom(1);
      this.win(starsFor(this.misses, [10, 25]), { pay: true, message: 'jail.free' });
      return;
    }
    const room = (this.level + 1) as Level;
    saveRoom(room);
    sfx.yay();
    const banner = outlined(text(this, W / 2, H * 0.35, t('jail.next'), 120), '#ffffff', 16).setDepth(40).setScale(0);
    this.tweens.add({ targets: banner, scale: 1, duration: 300, ease: 'Back.out' });
    this.time.delayedCall(1400, () => this.fadeToScene('Jail', { room, misses: this.misses }));
  }

  private openPuzzle(): void {
    const puzzle = this.puzzle!;
    const panel = this.open(puzzle.height);
    puzzle.open({ scene: this, panel, miss: () => this.miss() }, () => { if (solvePuzzle(this.escape)) this.solved('jail.gotKey'); });
  }

  /** A panel over the cell, with its own ✕. */
  private open(height: number): Phaser.GameObjects.Container {
    const shade = this.add.rectangle(0, 0, W + 2 * BLEED, H + 2 * BLEED, 0x000000, 0.5).setInteractive();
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

  /** What to count, in the order of the chest's wheels. Where there is a note saying so, they keep their secret until it is found. */
  private wheels(): string {
    const secret = roomOf(this.level).brick === 'note' && !this.escape.done.brick;
    return this.count.order.map((k) => (secret ? '❓' : COUNTED[k])).join('     ');
  }

  private showNote(): void {
    const panel = this.open(500);
    panel.add([text(this, 0, -130, t('jail.note'), 60), text(this, 0, 60, this.wheels(), 140)]);
  }

  private openLock(): void {
    const panel = this.open(820);
    panel.add(text(this, 0, -320, this.wheels(), 100));
    this.entered.forEach((n, i) => {
      const x = (i - (this.entered.length - 1) / 2) * 300;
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
      this.solved(roomOf(this.level).chest === 'magnet' ? 'jail.magnet' : 'jail.screwdriver');
    }));
  }

  private solved(hint: Key): void {
    this.close();
    sfx.ding();
    this.drawBag();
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
        if (this.escape.done.lamps) return;
        this.lamps = toggle(this.lamps, i);
        this.lamps.forEach((on, k) => bulbs[k].setFillStyle(on ? 0xffe27a : 0x555555));
        sfx.click();
        if (lightsOn(this.escape, this.lamps)) this.time.delayedCall(500, () => this.solved('jail.string'));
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
          if (openCupboard(this.escape, this.colors, this.picked)) { this.solved('jail.magnet'); return; }
          this.miss();
          this.picked = [];
          slots.forEach((o) => o.setFillStyle(0xffffff));
        });
      });
      panel.add(pad);
    });
  }
}
