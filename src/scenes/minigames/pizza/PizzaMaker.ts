import Phaser from 'phaser';
import {W, BLEED } from '../../../core/layout';
import { StageScene } from '../../../core/MiniGame';
import { sfx } from '../../../core/sfx';
import { text } from '../../../core/touch';
import { puff, tiledWall } from '../shared/kitchen';
import {
  TIERS, hasBakedLook, ingredientList, ingredientName, isAfterBake, layerTexture, layersOf, maxPieces, ovenLook, stackRank,
  type Ingredient, type Look, type Mistake,
} from './pizzaData';
import { PER_DROP, placed, toScreen } from './pizzaScatter';
import { mistakeBubble } from './pizzaBubble';
import { BIN, BOARD, HATCH, OVEN, SHELF, TICKET, TINS, MENU_BAR, MENU_BACK, menuCell, type Tin } from './pizzaLayout';
import {
  FLIP_MS, FROM_OVEN_MS, GUEST_IN_MS, GUEST_OUT_MS, TO_BIN_MS, TO_GUEST_MS, TO_OVEN_MS, UNFOLD_MS,
  PizzaSim, type PizzaEvent,
} from './pizzaSim';
import { t } from '../../../i18n';
import { CREAM, INK } from '../../../core/theme';
import { circleButton, coinCounter, outlined, type CoinCounter, band } from '../../../core/ui';
import { popup, type Popup } from '../../../core/popup';

const PS = 0.64;                        // layer textures are 750px (500 @1.5x): 0.64 => 480px pizza
const COUNTER_Y = 590;
const MOUTH = { x: 1765, y: 385 };      // middle of the oven mouth
const GUEST_Y = 600;                    // bottom of the guest standing in the window
const GUEST_HIDDEN_Y = 1050;            // ducked below the counter
const ICON = 124;                       // the longer side of an ingredient in its tin
const GHOST = 200;                      // ... and while it is dragged
const LIFT = 70;                        // what is dragged rides above the finger, so it can be seen
const DARKEN_MS = 1000;                 // prosciutto darkening from the heat of the pizza
const MOUTH_AT = { x: HATCH.x, y: 355 };  // the guest's mouth
const HOT: ReadonlySet<Ingredient> = new Set<Ingredient>(['feferoni', 'tabasco']);

const taps = (order: Ingredient[], k: Ingredient): number => order.filter((o) => o === k).length;
const fit = (img: Phaser.GameObjects.Image, size: number): Phaser.GameObjects.Image => img.setScale(size / Math.max(img.width, img.height));

/** The images of the pieces that `order[i]`, a scattered ingredient, puts on a pizza whose layers have scale `s`. */
function addPieces(scene: Phaser.Scene, order: Ingredient[], i: number, s: number, look: Look): Phaser.GameObjects.Image[] {
  return placed(order, i, look).map((p, j) =>
    scene.add.image(toScreen(p.x, s), toScreen(p.y, s), p.key).setScale(s).setData({ k: order[i], i, j }));
}

/** A pizza made of stacked layers and pieces: dough first, then the given ingredients in order. `baked` shows the finished (melted cheese) look. */
function buildPizza(scene: Phaser.Scene, x: number, y: number, s: number, keys: Ingredient[], look: Look = 'fresh'): Phaser.GameObjects.Container {
  const c = scene.add.container(x, y);
  c.add(scene.add.image(0, 0, 'pizza-dough').setScale(s));
  keys.forEach((k, i) => {
    if (PER_DROP[k]) c.add(addPieces(scene, keys, i, s, look));
    else if (keys.indexOf(k) === i) c.add(scene.add.image(0, 0, layerTexture(k, look, taps(keys, k))).setScale(s));
  });
  return c;
}

/**
 * Pizzeria, seen from behind the counter: customers come to the window one after another for as long as the player
 * stays (◀ leaves), each pays for a correct pizza, and their order hangs on a ticket. Tap a tin or drag from it onto the pizza (sauce, cheese, then toppings), then tap the pizza (or drag it)
 * into the oven, and again to the window. Every tin is always open, and a tap on the ticket lists what the order needs.
 * A long press on the guest opens a menu to
 * tick which pizzas customers order. A wrong pizza means the same customer orders again; dragging it to the bin starts it over.
 * The game itself is in pizzaSim.ts; this scene draws it and gives it the fingers.
 */
export class PizzaMaker extends StageScene {
  private sim!: PizzaSim;
  private wallet!: CoinCounter;
  private ghost?: Phaser.GameObjects.Image;        // the ingredient being carried
  private tinViews: Phaser.GameObjects.Container[] = [];
  private menu?: Popup;
  private menuList!: Phaser.GameObjects.Container; // the cards, moved up as the menu scrolls
  private bubble?: Phaser.GameObjects.Container;
  private pizza!: Phaser.GameObjects.Container;
  private bin!: Phaser.GameObjects.Container;
  private customer?: Phaser.GameObjects.Image;
  private ticket?: Phaser.GameObjects.Container;
  private mark?: Phaser.GameObjects.Image;         // right or wrong, over the window
  private hint!: Phaser.GameObjects.Graphics;
  private hinted?: object;                         // what the glow is drawn around
  private glow!: Phaser.GameObjects.Ellipse;

  constructor() { super('PizzaMaker'); }

  create(): void {
    this.sim = new PizzaSim({ emit: (e) => this.on(e), closed: () => this.leaving });
    this.backdrop(0xfff1c9);
    this.buildKitchen();
    this.wallet = coinCounter(this);
    this.pizza = buildPizza(this, BOARD.x, BOARD.y, PS, []).setDepth(4);
    this.sim.listen(this.input);
    this.sim.start();
  }

  update(_time: number, delta: number): void {
    this.sim.update(delta);
    this.drawHint();
  }

  // ---------- what happens in the pizzeria ----------

  private on(e: PizzaEvent): void {
    switch (e.type) {
      case 'guest': this.showGuest(e.look); break;
      case 'order': this.showOrder(); break;
      case 'flip': this.showFlip(); break;
      case 'loss': this.showFine(e.at, e.coins); break;
      case 'lift': this.ghost = fit(this.add.image(e.x, e.y - LIFT, `pizza-ico-${e.tin.k}`), GHOST).setDepth(10); break;
      case 'carry': this.ghost?.setPosition(e.x, e.y - LIFT); break;
      case 'letGo': this.ghost?.destroy(); this.ghost = undefined; break;
      case 'flyBack': {
        const ghost = this.ghost!;
        this.ghost = undefined;
        this.tweens.add({ targets: ghost, x: e.tin.x, y: e.tin.y, alpha: 0, duration: 250, onComplete: () => ghost.destroy() });
        break;
      }
      case 'swapped': this.showSwap(e.from, e.to); break;
      case 'added': this.showLayer(e.k); break;
      case 'full': sfx.boing(); break;
      case 'pizzaLifted':
        this.tweens.killTweensOf(this.pizza);
        this.pizza.setPosition(BOARD.x, BOARD.y).setScale(0.8).setDepth(10);
        break;
      case 'pizzaMoved':
        this.pizza.setPosition(BOARD.x + e.dx, BOARD.y + e.dy).setScale(e.overBin ? 0.4 : 0.8); // small over the bin, so the bin shows
        break;
      case 'pizzaPutBack':
        if (e.refused) sfx.boing();
        this.putBack();
        break;
      case 'binTapped':
        sfx.whoosh();
        this.tweens.add({ targets: this.bin, scale: 0.85, duration: 80, yoyo: true });
        break;
      case 'binned':
        sfx.whoosh();
        this.tweens.add({ targets: this.pizza, x: BIN.x, y: BIN.y, scale: 0.1, alpha: 0, duration: TO_BIN_MS, ease: 'Cubic.in' });
        break;
      case 'cleared': this.clearPizza(); break;
      case 'toOven':
        sfx.whoosh();
        this.tweens.add({ targets: this.pizza, x: MOUTH.x, y: MOUTH.y + 40, scale: 0.35, duration: TO_OVEN_MS, ease: 'Cubic.in' });
        break;
      case 'inOven': this.showBaking(); break;
      case 'baked': this.showBaked(); break;
      case 'toGuest': this.tweens.add({ targets: this.pizza, x: HATCH.x, y: 470, scale: 0.55, duration: TO_GUEST_MS }); break;
      case 'verdict': this.showVerdict(!e.wrong.length); break;
      case 'paid': this.showPay(e.coins); break;
      case 'star': this.bank(e.stars); break;
      case 'leaving': this.showLeaving(); break;
      case 'gone': this.customer!.destroy(); break;
      case 'complaint': this.complain(e.wrong); break;
      case 'bubbleClosed':
        sfx.pop();
        this.bubble!.destroy();
        this.bubble = undefined;
        break;
      case 'menu': this.showMenu(); break;
      case 'menuScrolled': this.menuList.y = -e.pos; break;
      case 'ticked': sfx.pop(); this.showTicks(); break;
      case 'menuRefused': sfx.boing(); break;
      case 'menuClosed':
        sfx.pop();
        this.menu!.close();
        this.menu = undefined;
        if (!this.sim.rotation.has(this.sim.want.id)) {   // that order is taken down, another follows
          this.tweens.killTweensOf(this.ticket!);
          this.ticket!.destroy();
        }
        break;
    }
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
    counter.fillStyle(0xbcc3c9).fillRect(-BLEED, COUNTER_Y, W + 2 * BLEED, 946 + BLEED);
    counter.fillStyle(0x8d959c).fillRect(-BLEED, COUNTER_Y, W + 2 * BLEED, 16);
    counter.fillStyle(0xeee8e0).lineStyle(8, 0xcfc6ba);
    counter.fillRoundedRect(660, 1025, 730, 540, 30).strokeRoundedRect(660, 1025, 730, 540, 30);
    const lowest = Math.max(...TINS.filter((tin) => isAfterBake(tin.k)).map((tin) => tin.y + tin.h / 2));
    text(this, SHELF.x, lowest + 34, t('pizza.afterOven'), 36).setDepth(2);

    TINS.forEach((tin, i) => this.makeTin(tin, i));

    this.bin = this.add.container(BIN.x, BIN.y).setDepth(5);
    this.bin.add([this.add.circle(0, 0, BIN.r, 0xffffff).setStrokeStyle(10, INK), text(this, 0, 4, '🗑', 80)]);

    this.hint = this.add.graphics().setDepth(3).setVisible(false);
    this.tweens.add({ targets: this.hint, alpha: { from: 1, to: 0.2 }, duration: 600, yoyo: true, repeat: -1 });
  }

  private makeTin(tin: Tin, place: number): void {
    const { w, h } = tin;
    const g = this.add.graphics();
    g.fillStyle(0xe4e8eb).fillRoundedRect(-w / 2, -h / 2, w, h, 22);
    g.fillStyle(0x9aa2a9).fillRoundedRect(-w / 2, -h / 2, w, 30, { tl: 22, tr: 22, bl: 0, br: 0 });
    g.lineStyle(8, 0x6d747a).strokeRoundedRect(-w / 2, -h / 2, w, h, 22);
    const view = this.add.container(tin.x, tin.y, [g]).setDepth(3);
    this.tinViews[place] = view;
    this.fillTin(place);
  }

  /** (Re)draws the ingredient that stands in a place. */
  private fillTin(place: number): void {
    const view = this.tinViews[place];
    view.list.slice(1).forEach((o) => o.destroy());
    const icon = fit(this.add.image(0, 8, `pizza-ico-${this.sim.arrangement[place]}`), Math.min(ICON, TINS[place].h - 32));
    view.add(icon);
  }

  private showSwap(from: number, to: number): void {
    this.fillTin(from); this.fillTin(to);
    sfx.pop();
    for (const i of [from, to]) {
      this.tinViews[i].setScale(0.8);
      this.tweens.add({ targets: this.tinViews[i], scale: 1, duration: 220, ease: 'Back.out' });
    }
  }

  /** The glow on where the pizza goes next. */
  private drawHint(): void {
    const next = this.sim.next;
    if (next === this.hinted) return;
    this.hinted = next;
    this.hint.clear().setVisible(!!next);
    if (next) this.hint.lineStyle(20, 0xffc83d).strokeRoundedRect(next.x - next.w / 2, next.y - next.h / 2, next.w, next.h, 40);
  }

  private putBack(): void {
    this.tweens.add({
      targets: this.pizza, x: BOARD.x, y: BOARD.y, scale: 1, duration: 250, ease: 'Back.out',
      onComplete: () => this.pizza.setDepth(4),
    });
  }

  /** The ingredient just put on: a new drawing, or one more piece of a layer that is there. */
  private showLayer(k: Ingredient): void {
    sfx.pop();
    const n = taps(this.sim.order, k);
    // One more piece of a repeated ingredient is a new drawing of the same layer.
    const same = maxPieces(k) > 1 && n > 1 ? this.layers().find((img) => img.getData('k') === k) : undefined;
    if (same) {
      same.setTexture(layerTexture(k, same.getData('look') ?? 'fresh', n));
      if (!this.tweens.isTweening(same)) this.tweens.add({ targets: same, scale: PS * 1.08, duration: 120, yoyo: true });
      sfx.coin();
    } else {
      this.dropLayer(k);
    }
  }

  private dropLayer(k: Ingredient): void {
    // Everything lands as it comes from the tin; on a baked pizza the heat then darkens the prosciutto.
    const { baked, order } = this.sim;
    const warms = baked && isAfterBake(k) && hasBakedLook(k);
    const images = PER_DROP[k]
      ? addPieces(this, order, order.length - 1, PS, 'fresh')
      : [this.add.image(0, 0, layerTexture(k, 'fresh')).setData('k', k)];
    images.forEach((img, n) => {
      const { y } = img;
      img.setPosition(img.x, y - 150).setScale(PS * 1.2).setAlpha(0);
      this.addToPizza(img);
      this.tweens.add({
        targets: img, y, scale: PS, alpha: 1, duration: 420, delay: n * 30, ease: 'Bounce.out',
        onComplete: () => {
          if (n === 0 && k !== 'sauce') sfx.coin();
          if (warms) this.darken(img);
        },
      });
    });
  }

  private darken(fresh: Phaser.GameObjects.Image): void {
    const dark = this.add.image(fresh.x, fresh.y, this.textureOf(fresh, 'baked')).setScale(PS).setAlpha(0).setData(fresh.data.getAll()).setData('look', 'baked');
    this.addToPizza(dark);
    this.tweens.add({ targets: dark, alpha: 1, duration: DARKEN_MS, onComplete: () => fresh.destroy() });
  }

  /** The texture of an image already on the pizza, in the given look. */
  private textureOf(img: Phaser.GameObjects.Image, look: Look): string {
    const { k, i, j } = img.data.getAll() as { k: Ingredient; i?: number; j?: number };
    const { order } = this.sim;
    return i === undefined ? layerTexture(k, look, taps(order, k)) : placed(order, i, look)[j!].key;
  }

  private addToPizza(img: Phaser.GameObjects.Image): void {
    this.pizza.add(img);
    const rank = (o: Phaser.GameObjects.GameObject): number => (o.getData('k') ? stackRank(o.getData('k') as Ingredient) : -1); // dough
    this.pizza.list.sort((a, b) => rank(a as Phaser.GameObjects.Image) - rank(b as Phaser.GameObjects.Image));
  }

  /** The ingredient images (layers and pieces) on the pizza, without the dough. */
  private layers(): Phaser.GameObjects.Image[] {
    return (this.pizza.list as Phaser.GameObjects.Image[]).filter((img) => img.getData('k'));
  }

  /** Throw away the layers (not the dough) and return the pizza to the board. */
  private clearPizza(): void {
    this.tweens.killTweensOf(this.pizza);
    this.pizza.setPosition(BOARD.x, BOARD.y).setScale(1).setAlpha(1).setDepth(4);
    for (const img of this.layers()) {
      this.tweens.killTweensOf(img);
      img.destroy();
    }
  }

  private showGuest(look: number): void {
    this.customer = this.add.image(HATCH.x, GUEST_HIDDEN_Y, `pizza-guest-${look}`).setOrigin(0.5, 1).setDepth(1);
    this.customer.setScale(360 / this.customer.height);
    this.tweens.add({ targets: this.customer, y: GUEST_Y, duration: GUEST_IN_MS, ease: 'Back.out' });
  }

  /** Every pizza, to tick which ones customers order. */
  private showMenu(): void {
    sfx.pop();
    const cards = TIERS.flat().map((pizza, i) => {
      const { x, y, w, h } = menuCell(i);
      const g = this.add.graphics().fillStyle(0xffffff).fillRoundedRect(-w / 2, -h / 2, w, h, 24);
      const name = text(this, 0, 140, t(`pizza.${pizza.id}`), 44);
      if (name.width > w - 20) name.setScale((w - 20) / name.width);
      const face = this.add.container(0, 0, [g, buildPizza(this, 0, -30, 0.34, layersOf(pizza), 'baked'), name]).setName('face');
      const tick = this.add.image(w / 2 - 55, -h / 2 + 55, 'pizza-check').setScale(0.25).setName('tick');
      return this.add.container(x, y, [face, tick]).setName(pizza.id);
    });
    this.menuList = this.add.container(0, 0, cards);
    // the title bar lies over the list, which scrolls under it
    const bar = band(this, 0, MENU_BAR.h, CREAM);
    const edge = this.add.rectangle(MENU_BAR.x, MENU_BAR.h, MENU_BAR.w + 2 * BLEED, 8, INK);
    const title = text(this, MENU_BAR.x, MENU_BAR.y, t('pizza.menu'), 72);
    const back = circleButton(this, '◀', () => this.sim.closeMenu(), MENU_BACK);
    // on the HUD: it covers the wallet and ◀, and its shade keeps them from being tapped
    this.menu = popup(this, { depth: 9500, dim: 0.75, color: INK, hud: true });
    this.menu.box.add([this.menuList, bar, edge, title, back]);
    this.showTicks();
  }

  private showTicks(): void {
    for (const { id } of TIERS.flat()) {
      const card = this.menuList.getByName(id) as Phaser.GameObjects.Container;
      const on = this.sim.rotation.has(id);
      (card.getByName('face') as Phaser.GameObjects.Container).setAlpha(on ? 1 : 0.35);
      (card.getByName('tick') as Phaser.GameObjects.Image).setVisible(on);
    }
  }

  /** The ticket has two sides: the picture of the pizza, and the list of what goes on it. */
  private showOrder(): void {
    sfx.ding();
    const { w, h } = TICKET;
    const bg = this.add.graphics();
    bg.fillStyle(0xffffff).lineStyle(8, INK);
    bg.fillRoundedRect(-w / 2, 0, w, h, 16).strokeRoundedRect(-w / 2, 0, w, h, 16);
    // a small "list" mark in the corner says there is more to see
    bg.fillStyle(INK);
    for (let i = 0; i < 3; i++) bg.fillRoundedRect(w / 2 - 62, 22 + i * 14, 40, 7, 3);
    const { want } = this.sim;
    const mini = buildPizza(this, 0, 205, 0.46, layersOf(want), 'baked');
    const name = text(this, 0, 440, t(`pizza.${want.id}`), 56);
    if (name.width > 360) name.setScale(360 / name.width); // long names ("Štirje letni časi") must fit the ticket
    const picture = this.add.container(0, 0, [mini, name]).setName('picture');
    this.ticket = this.add.container(TICKET.x, TICKET.y - h / 2, [bg, picture, this.buildList()]).setDepth(1).setScale(1, 0);
    this.tweens.add({ targets: this.ticket, scaleY: 1, duration: UNFOLD_MS, ease: 'Back.out' });
  }

  private buildList(): Phaser.GameObjects.Container {
    const items = ingredientList(this.sim.want);
    const row = Math.min(78, (TICKET.h - 80) / items.length);
    const top = 70 + (TICKET.h - 80 - row * items.length) / 2;
    const rows = items.flatMap(({ k, n }, i) => {
      const y = top + row * (i + 0.5);
      const icon = fit(this.add.image(-145, y, `pizza-ico-${k}`), row - 8);
      const label = t(ingredientName(k));
      const name = text(this, -95, y, n > 1 ? `${label} ×${n}` : label, 40).setOrigin(0, 0.5);
      if (name.width > 275) name.setScale(275 / name.width);
      return [icon, name];
    });
    return this.add.container(0, 0, rows).setName('list').setVisible(false);
  }

  private showFlip(): void {
    const ticket = this.ticket!;
    sfx.pop();
    this.tweens.add({
      targets: ticket, scaleX: 0, duration: FLIP_MS, yoyo: true,
      onYoyo: () => {
        for (const side of ['picture', 'list']) {
          const c = ticket.getByName(side) as Phaser.GameObjects.Container;
          c.setVisible(!c.visible);
        }
      },
    });
  }

  /** Coins lost: looking at the list, the bin, a wrong pizza. */
  private showFine(at: 'peek' | 'bin' | 'wrong', coins: number): void {
    if (at === 'peek') { this.showLoss(TICKET.x, TICKET.y, coins); return; }  // it comes off the pay
    this.wallet.refresh();
    if (at === 'bin') this.showLoss(BIN.x - 90, BIN.y - 150, coins);
    else this.showLoss(HATCH.x, 560, coins);
  }

  private showLoss(x: number, y: number, n: number): void {
    const cost = this.add.container(x, y, [
      this.add.image(-60, 0, 'coin').setScale(0.7),
      outlined(text(this, 50, 0, `−${n}`, 100).setColor('#ff6b5a')),
    ]).setDepth(21).setScale(0);
    this.tweens.add({ targets: cost, scale: 1, duration: 300, ease: 'Back.out' });
    this.tweens.add({ targets: cost, y: y + 140, alpha: 0, delay: 900, duration: 500, onComplete: () => cost.destroy() });
  }

  private showBaking(): void {
    this.pizza.setAlpha(0);
    sfx.sizzle();
    this.tweens.add({ targets: this.glow, alpha: { from: 0.4, to: 0.95 }, duration: 250, yoyo: true, repeat: 3 });
    for (let i = 0; i < 6; i++) puff(this, MOUTH.x + Phaser.Math.Between(-90, 90), 260, i * 250);
  }

  private showBaked(): void {
    this.tweens.killTweensOf(this.glow); // its last pulse ends about now
    this.glow.setAlpha(0);
    this.pizza.setAlpha(1);
    for (const img of this.layers()) {
      const look = ovenLook(img.getData('k') as Ingredient);
      img.setTexture(this.textureOf(img, look)).setData('look', look);
    }
    this.tweens.add({
      targets: this.pizza, x: BOARD.x, y: BOARD.y, scale: 1, duration: FROM_OVEN_MS, ease: 'Back.out',
      onComplete: () => this.pizza.setDepth(4),
    });
  }

  private showVerdict(ok: boolean): void {
    this.mark = this.add.image(HATCH.x, HATCH.y, ok ? 'pizza-check' : 'pizza-cross').setDepth(20).setScale(0);
    this.tweens.add({ targets: this.mark, scale: 0.6, duration: 350, ease: 'Back.out' });
    if (ok) {
      this.tweens.add({ targets: this.customer, y: GUEST_Y - 40, duration: 200, yoyo: true, repeat: 3 });
    } else {
      sfx.hurt();
      this.tweens.add({ targets: this.customer, x: HATCH.x + 30, duration: 90, yoyo: true, repeat: 5 });
    }
  }

  private showPay(coins: number): void {
    this.wallet.refresh();
    sfx.coin();
    const paid = this.add.container(HATCH.x, 560, [
      this.add.image(-60, 0, 'coin').setScale(0.7),
      outlined(text(this, 50, 0, `+${coins}`, 100)),
    ]).setDepth(21).setScale(0);
    this.tweens.add({ targets: paid, scale: 1, duration: 300, ease: 'Back.out' });
    this.tweens.add({ targets: paid, y: 440, alpha: 0, delay: 900, duration: 500, onComplete: () => paid.destroy() });
  }

  /** The guest says what was wrong. The pizza waits on the board until a tap, then the same order starts over. */
  private complain(wrong: Mistake[]): void {
    this.mark?.destroy();
    this.tweens.add({ targets: this.pizza, x: BOARD.x, y: BOARD.y, scale: 1, duration: 300 });
    this.customer!.setX(HATCH.x);
    if (wrong.some((m) => m.kind === 'extra' && HOT.has(m.k))) this.breatheFire();
    this.bubble = mistakeBubble(this, wrong).setAlpha(0);
    this.tweens.add({ targets: this.bubble, alpha: 1, duration: 200 });
    sfx.pop();
  }

  /** Too hot: the guest turns red and blows flames. */
  private breatheFire(): void {
    const customer = this.customer!;
    sfx.sizzle();
    customer.setTint(0xff8a7a);
    this.time.delayedCall(1600, () => customer.clearTint());
    for (let i = 0; i < 14; i++) {
      const flame = this.add.image(MOUTH_AT.x, MOUTH_AT.y, 'pizza-flame').setOrigin(0, 0.5).setDepth(14).setScale(0.2).setVisible(false);
      this.tweens.add({
        targets: flame, delay: i * 90, duration: 420, scale: 1.1, alpha: { from: 1, to: 0 }, ease: 'Sine.in',
        x: MOUTH_AT.x + Phaser.Math.Between(90, 170), y: MOUTH_AT.y + Phaser.Math.Between(-60, 60),
        onStart: () => flame.setVisible(true), onComplete: () => flame.destroy(),
      });
    }
  }

  /** The guest takes the pizza and goes. */
  private showLeaving(): void {
    this.mark?.destroy();
    const ticket = this.ticket!;
    this.ticket = undefined;
    this.tweens.killTweensOf(ticket);
    this.tweens.add({ targets: ticket, scaleY: 0, duration: 250, onComplete: () => ticket.destroy() });
    this.tweens.add({ targets: this.pizza, y: GUEST_HIDDEN_Y, alpha: 0, duration: GUEST_OUT_MS, ease: 'Cubic.in' });
    this.tweens.add({ targets: this.customer, y: GUEST_HIDDEN_Y, duration: GUEST_OUT_MS, ease: 'Cubic.in' });
  }
}
