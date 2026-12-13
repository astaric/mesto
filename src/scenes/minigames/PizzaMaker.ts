import Phaser from 'phaser';
import { W } from '../../core/layout';
import { StageScene } from '../../core/MiniGame';
import { sfx } from '../../core/sfx';
import { text } from '../../core/touch';
import { puff, tiledWall } from './kitchen';
import {
  TIERS, buttonsFor, canAdd, check, hasBakedLook, isAfterBake, layerTexture, layersOf, maxPieces, stackRank,
  type Ingredient, type Pizza,
} from './pizzaData';
import { BIN, BOARD, HATCH, OVEN, SHELF, TINS, isTinOpen, onBoard, onPizza, pizzaTarget, tinAt, type Box, type Tin } from './pizzaLayout';
import { t } from '../../i18n';
import { INK } from '../../core/theme';

const PS = 0.64;                        // layer textures are 750px (500 @1.5x): 0.64 => 480px pizza
const COUNTER_Y = 590;
const MOUTH = { x: 1765, y: 385 };      // middle of the oven mouth
const GUEST_Y = 600;                    // bottom of the guest standing in the window
const GUEST_HIDDEN_Y = 1050;            // ducked below the counter
const CUSTOMERS = TIERS.length;
const ICON = 124;                       // the longer side of an ingredient in its tin
const GHOST = 200;                      // ... and while it is dragged
const LIFT = 70;                        // what is dragged rides above the finger, so it can be seen
const DARKEN_MS = 1000;                 // prosciutto darkening from the heat of the pizza

const taps = (order: Ingredient[], k: Ingredient): number => order.filter((o) => o === k).length;
const fit = (img: Phaser.GameObjects.Image, size: number): Phaser.GameObjects.Image => img.setScale(size / Math.max(img.width, img.height));

/** A pizza made of stacked layer textures: dough first, then the given ingredients in order. `baked` shows the finished (melted cheese) look. */
function buildPizza(scene: Phaser.Scene, x: number, y: number, s: number, keys: Ingredient[], baked = false): Phaser.GameObjects.Container {
  const c = scene.add.container(x, y);
  c.add(scene.add.image(0, 0, 'pizza-dough').setScale(s));
  for (const k of new Set(keys)) c.add(scene.add.image(0, 0, layerTexture(k, baked, taps(keys, k))).setScale(s));
  return c;
}

/** What the finger is carrying: an ingredient out of its tin, or the whole pizza. */
type Drag =
  | { id: number; tin: Tin; ghost: Phaser.GameObjects.Image }
  | { id: number; tin?: undefined; fromX: number; fromY: number };

/**
 * Pizzeria, seen from behind the counter: three customers come to the window one after another, and their order
 * hangs on a ticket. Drag ingredients from the tins onto the pizza (sauce, cheese, then toppings), drag the pizza
 * into the oven, then to the window. Some ingredients go on only after baking, from the shelf.
 * A wrong pizza means the same customer orders again.
 */
export class PizzaMaker extends StageScene {
  private idx = 0;
  private stars = 0;
  private wrongOnce = false;
  private order: Ingredient[] = [];
  private offered: Ingredient[] = [];
  private want!: Pizza;
  private busy = true;
  private baked = false;
  private drag?: Drag;
  private tins = new Map<Ingredient, { base: Phaser.GameObjects.Container; lid: Phaser.GameObjects.Graphics; icon: Phaser.GameObjects.Image }>();
  private pizza!: Phaser.GameObjects.Container;
  private customer?: Phaser.GameObjects.Image;
  private ticket?: Phaser.GameObjects.Container;
  private hint!: Phaser.GameObjects.Graphics;
  private glow!: Phaser.GameObjects.Ellipse;

  constructor() { super('PizzaMaker'); }

  create(): void {
    this.idx = 0; this.stars = 0; this.wrongOnce = false; this.order = []; this.offered = [];
    this.busy = true; this.baked = false; this.drag = undefined;
    this.customer = undefined; this.ticket = undefined;
    this.tins.clear();
    this.backdrop(0xfff1c9);
    this.buildKitchen();
    this.pizza = buildPizza(this, BOARD.x, BOARD.y, PS, []).setDepth(4);

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.grab(p));
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.carry(p));
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => this.drop(p));
    this.input.on('pointerupoutside', (p: Phaser.Input.Pointer) => this.drop(p));

    this.nextCustomer();
  }

  /** Everything that does not move: wall, window, oven, counter, shelf, tins and bin. */
  private buildKitchen(): void {
    tiledWall(this, COUNTER_Y, 0xfff4ee, 0xffd6cc, 125);
    const g = this.add.graphics().setDepth(1);
    // the ticket rail
    g.fillStyle(0x8d959c).fillRoundedRect(560, 40, 860, 22, 11);
    // the guest's window
    const left = HATCH.x - HATCH.w / 2, top = HATCH.y - HATCH.h / 2;
    g.fillStyle(0xa0693a).fillRoundedRect(left, top, HATCH.w, HATCH.h, { tl: 30, tr: 30, bl: 0, br: 0 });
    g.fillStyle(0x8ecbe8).fillRect(left + 22, top + 22, HATCH.w - 44, HATCH.h - 22);
    this.add.image(OVEN.x, 630, 'pizza-oven').setOrigin(0.5, 1).setScale(0.72).setDepth(1);
    this.glow = this.add.ellipse(MOUTH.x, MOUTH.y, 230, 270, 0xff9f43, 0.85).setDepth(1).setAlpha(0);

    const counter = this.add.graphics().setDepth(2);
    counter.fillStyle(0xbcc3c9).fillRect(0, COUNTER_Y, W, 946);
    counter.fillStyle(0x8d959c).fillRect(0, COUNTER_Y, W, 16);
    counter.fillStyle(0xeee8e0).lineStyle(8, 0xcfc6ba);
    counter.fillRoundedRect(250, 1025, 1270, 540, 30).strokeRoundedRect(250, 1025, 1270, 540, 30);
    const sx = SHELF.x - SHELF.w / 2, sy = SHELF.y - SHELF.h / 2;
    counter.fillStyle(0xc98a4b).lineStyle(10, 0xa0693a);
    counter.fillRoundedRect(sx, sy, SHELF.w, SHELF.h, 26).strokeRoundedRect(sx, sy, SHELF.w, SHELF.h, 26);
    text(this, SHELF.x, sy + SHELF.h - 34, t('pizza.afterOven'), 36).setColor('#ffffff').setDepth(2);

    for (const tin of TINS) this.makeTin(tin);

    const bin = this.add.container(BIN.x, BIN.y).setDepth(5);
    bin.add([this.add.circle(0, 0, BIN.r, 0xffffff).setStrokeStyle(10, INK), text(this, 0, 4, '🗑', 80)]);
    bin.setSize(200, 200).setInteractive();
    bin.on('pointerdown', () => {
      if (this.busy || !this.order.length) return;
      sfx.whoosh();
      this.tweens.add({ targets: bin, scale: 0.85, duration: 80, yoyo: true });
      this.resetPizza();
    });

    this.hint = this.add.graphics().setDepth(3).setVisible(false);
    this.tweens.add({ targets: this.hint, alpha: { from: 1, to: 0.2 }, duration: 600, yoyo: true, repeat: -1 });
  }

  private makeTin(tin: Tin): void {
    const { w, h } = tin;
    const g = this.add.graphics();
    g.fillStyle(0xe4e8eb).fillRoundedRect(-w / 2, -h / 2, w, h, 22);
    g.fillStyle(0x9aa2a9).fillRoundedRect(-w / 2, -h / 2, w, 30, { tl: 22, tr: 22, bl: 0, br: 0 });
    g.lineStyle(8, 0x6d747a).strokeRoundedRect(-w / 2, -h / 2, w, h, 22);
    const icon = fit(this.add.image(0, 8, `pizza-ico-${tin.k}`), Math.min(ICON, h - 32));
    const lid = this.add.graphics();
    lid.fillStyle(0xa9b0b6).fillRoundedRect(-w / 2, -h / 2, w, h, 22);
    lid.lineStyle(8, 0x6d747a).strokeRoundedRect(-w / 2, -h / 2, w, h, 22);
    lid.fillStyle(0x6d747a).fillRoundedRect(-30, -13, 60, 26, 13);
    const base = this.add.container(tin.x, tin.y, [g, icon, lid]).setDepth(3);
    this.tins.set(tin.k, { base, lid, icon });
  }

  /** Lids on or off, and the glow on where the pizza goes next. */
  private refresh(): void {
    for (const [k, tin] of this.tins) {
      const open = isTinOpen(k, this.offered, this.baked);
      tin.lid.setVisible(!open);
      tin.icon.setVisible(open);
    }
    const next: Box | undefined = this.busy || !this.order.length ? undefined : this.baked ? HATCH : OVEN;
    this.hint.clear().setVisible(!!next);
    if (next) this.hint.lineStyle(20, 0xffc83d).strokeRoundedRect(next.x - next.w / 2, next.y - next.h / 2, next.w, next.h, 40);
  }

  private grab(p: Phaser.Input.Pointer): void {
    if (this.busy || this.drag || this.leaving) return;
    const tin = tinAt(p.x, p.y);
    if (tin) {
      const view = this.tins.get(tin.k)!;
      if (!isTinOpen(tin.k, this.offered, this.baked)) {
        sfx.boing();
        if (!this.tweens.isTweening(view.base)) this.tweens.add({ targets: view.base, x: tin.x + 10, duration: 50, yoyo: true, repeat: 3 });
        return;
      }
      sfx.pop();
      const ghost = fit(this.add.image(p.x, p.y - LIFT, `pizza-ico-${tin.k}`), GHOST).setDepth(10);
      this.drag = { id: p.id, tin, ghost };
    } else if (this.order.length && onPizza(p.x, p.y)) {
      sfx.pop();
      this.tweens.killTweensOf(this.pizza);
      this.pizza.setPosition(BOARD.x, BOARD.y).setScale(0.8).setDepth(10);
      this.drag = { id: p.id, fromX: p.x, fromY: p.y };
    }
  }

  private carry(p: Phaser.Input.Pointer): void {
    const d = this.drag;
    if (!d || d.id !== p.id) return;
    if (d.tin) d.ghost.setPosition(p.x, p.y - LIFT);
    else this.pizza.setPosition(BOARD.x + p.x - d.fromX, BOARD.y + p.y - d.fromY);
  }

  private drop(p: Phaser.Input.Pointer): void {
    const d = this.drag;
    if (!d || d.id !== p.id) return;
    this.drag = undefined;
    if (d.tin) { this.dropIngredient(d.tin, d.ghost, p); return; }

    const target = pizzaTarget(p.x, p.y);
    if (target === 'oven' && !this.baked) this.bake();
    else if (target === 'guest' && this.baked) this.serve();
    else {
      if (target) sfx.boing();
      this.putBack();
    }
  }

  private dropIngredient(tin: Tin, ghost: Phaser.GameObjects.Image, p: Phaser.Input.Pointer): void {
    const landed = onBoard(p.x, p.y);
    if (landed && canAdd(tin.k, this.order, this.baked)) {
      ghost.destroy();
      this.addLayer(tin.k);
      return;
    }
    if (landed) sfx.boing(); // no room left
    this.tweens.add({ targets: ghost, x: tin.x, y: tin.y, alpha: 0, duration: 250, onComplete: () => ghost.destroy() });
  }

  private putBack(): void {
    this.tweens.add({
      targets: this.pizza, x: BOARD.x, y: BOARD.y, scale: 1, duration: 250, ease: 'Back.out',
      onComplete: () => this.pizza.setDepth(4),
    });
  }

  private addLayer(k: Ingredient): void {
    this.order.push(k);
    sfx.pop();
    const n = taps(this.order, k);
    // One more piece of a repeated ingredient is a new drawing of the same layer.
    const same = maxPieces(k) > 1 && n > 1 ? this.layers().find((img) => img.getData('k') === k) : undefined;
    if (same) {
      same.setTexture(layerTexture(k, this.baked, n));
      if (!this.tweens.isTweening(same)) this.tweens.add({ targets: same, scale: PS * 1.08, duration: 120, yoyo: true });
      sfx.coin();
    } else {
      this.dropLayer(k);
    }
    this.refresh();
  }

  private dropLayer(k: Ingredient): void {
    // What goes on after baking lands as it is, and only then does the heat change it.
    const late = isAfterBake(k);
    const img = this.add.image(0, -150, layerTexture(k, this.baked && !late)).setScale(PS * 1.2).setAlpha(0).setData('k', k);
    this.addToPizza(img);
    this.tweens.add({
      targets: img, y: 0, scale: PS, alpha: 1, duration: 420, ease: 'Bounce.out',
      onComplete: () => {
        if (k !== 'sauce') sfx.coin();
        if (late && hasBakedLook(k)) this.darken(img, k);
      },
    });
  }

  private darken(fresh: Phaser.GameObjects.Image, k: Ingredient): void {
    const dark = this.add.image(0, 0, layerTexture(k, true)).setScale(PS).setAlpha(0).setData('k', k);
    this.addToPizza(dark);
    this.tweens.add({ targets: dark, alpha: 1, duration: DARKEN_MS, onComplete: () => fresh.destroy() });
  }

  private addToPizza(img: Phaser.GameObjects.Image): void {
    this.pizza.add(img);
    const rank = (o: Phaser.GameObjects.GameObject): number => (o.getData('k') ? stackRank(o.getData('k') as Ingredient) : -1); // dough
    this.pizza.list.sort((a, b) => rank(a as Phaser.GameObjects.Image) - rank(b as Phaser.GameObjects.Image));
  }

  /** The ingredient images on the pizza, without the dough. */
  private layers(): Phaser.GameObjects.Image[] {
    return (this.pizza.list as Phaser.GameObjects.Image[]).filter((img) => img.getData('k'));
  }

  /** Throw away the layers (not the dough) and return the pizza to the board. */
  private resetPizza(): void {
    if (this.drag?.tin) this.drag.ghost.destroy();
    this.drag = undefined;
    this.tweens.killTweensOf(this.pizza);
    this.pizza.setPosition(BOARD.x, BOARD.y).setScale(1).setAlpha(1).setDepth(4);
    for (const img of this.layers()) {
      this.tweens.killTweensOf(img);
      img.destroy();
    }
    this.order = [];
    this.baked = false;
    this.refresh();
  }

  private nextCustomer(): void {
    this.want = Phaser.Utils.Array.GetRandom(TIERS[this.idx]);
    this.wrongOnce = false;
    this.busy = true;
    this.customer = this.add.image(HATCH.x, GUEST_HIDDEN_Y, `pizza-guest-${this.idx + 1}`).setOrigin(0.5, 1).setDepth(1);
    this.customer.setScale(360 / this.customer.height);
    this.tweens.add({
      targets: this.customer, y: GUEST_Y, duration: 600, ease: 'Back.out',
      onComplete: () => {
        this.showOrder();
        this.offered = buttonsFor(this.want);
        this.busy = false;
        this.refresh();
      },
    });
  }

  private showOrder(): void {
    sfx.ding();
    const bg = this.add.graphics();
    bg.fillStyle(0xffffff).lineStyle(8, INK);
    bg.fillRoundedRect(-200, 0, 400, 510, 16).strokeRoundedRect(-200, 0, 400, 510, 16);
    const mini = buildPizza(this, 0, 205, 0.46, layersOf(this.want), true);
    const name = text(this, 0, 440, t(`pizza.${this.want.id}`), 56);
    if (name.width > 360) name.setScale(360 / name.width); // long names ("Štirje letni časi") must fit the ticket
    this.ticket = this.add.container(990, 55, [bg, mini, name]).setDepth(1).setScale(1, 0);
    this.tweens.add({ targets: this.ticket, scaleY: 1, duration: 400, ease: 'Back.out' });
  }

  private bake(): void {
    this.busy = true;
    this.refresh();
    sfx.whoosh();
    this.tweens.add({
      targets: this.pizza, x: MOUTH.x, y: MOUTH.y + 40, scale: 0.35, duration: 400, ease: 'Cubic.in',
      onComplete: () => {
        this.pizza.setAlpha(0);
        sfx.sizzle();
        this.tweens.add({ targets: this.glow, alpha: { from: 0.4, to: 0.95 }, duration: 250, yoyo: true, repeat: 3 });
        for (let i = 0; i < 6; i++) puff(this, MOUTH.x + Phaser.Math.Between(-90, 90), 260, i * 250);
        this.time.delayedCall(2000, () => {
          this.tweens.killTweensOf(this.glow); // its last pulse ends about now
          this.glow.setAlpha(0);
          this.pizza.setAlpha(1);
          // Out of the oven the mozzarella has melted and the rest is browned.
          this.baked = true;
          for (const img of this.layers()) {
            const k = img.getData('k') as Ingredient;
            img.setTexture(layerTexture(k, true, taps(this.order, k)));
          }
          this.tweens.add({
            targets: this.pizza, x: BOARD.x, y: BOARD.y, scale: 1, duration: 500, ease: 'Back.out',
            onComplete: () => {
              this.pizza.setDepth(4);
              this.busy = false;
              this.refresh();
            },
          });
        });
      },
    });
  }

  private serve(): void {
    this.busy = true;
    this.refresh();
    this.tweens.add({ targets: this.pizza, x: HATCH.x, y: 470, scale: 0.55, duration: 250, onComplete: () => this.verdict() });
  }

  private verdict(): void {
    const ok = check(this.order, this.want);
    const mark = this.add.image(HATCH.x, HATCH.y, ok ? 'pizza-check' : 'pizza-cross').setDepth(20).setScale(0);
    this.tweens.add({ targets: mark, scale: 0.6, duration: 350, ease: 'Back.out' });
    if (ok) {
      sfx.coin();
      if (!this.wrongOnce) this.stars++;
      this.tweens.add({ targets: this.customer, y: GUEST_Y - 40, duration: 200, yoyo: true, repeat: 3 });
      this.time.delayedCall(1500, () => { mark.destroy(); this.leave(); });
    } else {
      sfx.hurt();
      this.wrongOnce = true;
      this.tweens.add({ targets: this.customer, x: HATCH.x + 30, duration: 90, yoyo: true, repeat: 5 });
      this.time.delayedCall(1400, () => {
        mark.destroy();
        this.resetPizza();
        this.busy = false;
      });
    }
  }

  /** Customer takes the pizza and leaves; next customer or the end of the stage. */
  private leave(): void {
    const customer = this.customer!;
    const ticket = this.ticket!;
    this.offered = [];
    this.refresh();
    this.tweens.add({ targets: ticket, scaleY: 0, duration: 250, onComplete: () => ticket.destroy() });
    this.tweens.add({ targets: this.pizza, y: GUEST_HIDDEN_Y, alpha: 0, duration: 500, ease: 'Cubic.in' });
    this.tweens.add({
      targets: customer, y: GUEST_HIDDEN_Y, duration: 500, ease: 'Cubic.in',
      onComplete: () => {
        customer.destroy();
        this.resetPizza();
        this.idx++;
        if (this.idx >= CUSTOMERS) this.win(Math.max(1, this.stars), { pay: true });
        else this.nextCustomer();
      },
    });
  }
}
