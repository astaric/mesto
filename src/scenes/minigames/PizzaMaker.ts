import Phaser from 'phaser';
import { H, W, BLEED } from '../../core/layout';
import { StageScene } from '../../core/MiniGame';
import { sfx } from '../../core/sfx';
import { text } from '../../core/touch';
import { puff, tiledWall } from './kitchen';
import {
  TIERS, canAdd, hasBakedLook, ingredientList, ingredientName, isAfterBake, layerTexture, layersOf, maxPieces, mistakes, ovenLook, payOf, stackRank, BIN_FEE, PEEK_FEE, WRONG_FEE,
  type Ingredient, type Look, type Mistake, type Pizza,
} from './pizzaData';
import { PER_DROP, placed, toScreen } from './pizzaScatter';
import { mistakeBubble } from './pizzaBubble';
import { loadRotation, randomPizza, saveRotation, toggle } from './pizzaRotation';
import { BIN, BOARD, HATCH, OVEN, SHELF, TICKET, TINS, MENU_BAR, MENU_BACK, maxMenuScroll, menuAt, menuCell, onBoard, onHatch, onPizza, onTicket, pizzaTarget, placeAt, type Box, type Tin } from './pizzaLayout';
import { loadArrangement, saveArrangement, swapPlaces } from './pizzaShelf';
import { t } from '../../i18n';
import { CREAM, INK } from '../../core/theme';
import { earn, lose } from '../../core/profile';
import { bankStars } from '../../core/stages';
import { circleButton, coinCounter, outlined, type CoinCounter, band } from '../../core/ui';

const PS = 0.64;                        // layer textures are 750px (500 @1.5x): 0.64 => 480px pizza
const COUNTER_Y = 590;
const MOUTH = { x: 1765, y: 385 };      // middle of the oven mouth
const GUEST_Y = 600;                    // bottom of the guest standing in the window
const GUEST_HIDDEN_Y = 1050;            // ducked below the counter
const ICON = 124;                       // the longer side of an ingredient in its tin
const GHOST = 200;                      // ... and while it is dragged
const LIFT = 70;                        // what is dragged rides above the finger, so it can be seen
const TAP_SLOP = 30;                    // a finger that moved less than this tapped
const HOLD_MS = 600;                    // a press on the guest this long opens the menu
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

/** What the finger is carrying: an ingredient out of its tin, or the whole pizza. */
type Drag =
  | { id: number; tin: Tin; place: number; ghost: Phaser.GameObjects.Image }
  | { id: number; tin?: undefined; fromX: number; fromY: number };

/**
 * Pizzeria, seen from behind the counter: customers come to the window one after another for as long as the player
 * stays (◀ leaves), each pays for a correct pizza, and their order hangs on a ticket. Tap a tin or drag from it onto the pizza (sauce, cheese, then toppings), then tap the pizza (or drag it)
 * into the oven, and again to the window. Every tin is always open, and a tap on the ticket lists what the order needs.
 * A long press on the guest opens a menu to
 * tick which pizzas customers order. A wrong pizza means the same customer orders again; dragging it to the bin starts it over.
 */
export class PizzaMaker extends StageScene {
  private served = 0;                   // customers who got their pizza
  private clean = 0;                    // ... at the first try; these are the stage's stars
  private wallet!: CoinCounter;
  private wrongOnce = false;
  private peeked = false;               // the list was looked up for this order (or it is already paid): it pays less
  private order: Ingredient[] = [];
  private want!: Pizza;
  private rotation = loadRotation();     // the pizzas customers order
  private busy = true;
  private baked = false;
  private inOven = 0;                   // pieces that were on the pizza when it was baked
  private drag?: Drag;
  private arrangement = loadArrangement(); // the ingredient of every tin place
  private tinViews: Phaser.GameObjects.Container[] = [];
  private hold?: { id: number; timer: Phaser.Time.TimerEvent };
  private menu?: Phaser.GameObjects.Container;
  private menuList!: Phaser.GameObjects.Container; // the cards, moved up as the menu scrolls
  private menuFinger?: { id: number; y: number; from: number; moved: boolean };
  private menuScroll = 0;
  private bubble?: Phaser.GameObjects.Container;
  private bubbleAt = 0;                 // when it opened: a tap right away is not an answer to it
  private pizza!: Phaser.GameObjects.Container;
  private customer?: Phaser.GameObjects.Image;
  private ticket?: Phaser.GameObjects.Container;
  private hint!: Phaser.GameObjects.Graphics;
  private glow!: Phaser.GameObjects.Ellipse;

  constructor() { super('PizzaMaker'); }

  create(): void {
    this.served = 0; this.clean = 0; this.wrongOnce = false; this.order = [];
    this.busy = true; this.baked = false; this.drag = undefined;
    this.customer = undefined; this.ticket = undefined; this.bubble = undefined;
    this.hold = undefined; this.menu = undefined; this.menuFinger = undefined;
    this.rotation = loadRotation();
    this.arrangement = loadArrangement();
    this.tinViews = [];
    this.backdrop(0xfff1c9);
    this.buildKitchen();
    this.wallet = coinCounter(this);
    this.pizza = buildPizza(this, BOARD.x, BOARD.y, PS, []).setDepth(4);

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.grab(p));
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.carry(p));
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => this.drop(p));
    this.input.on('pointerupoutside', (p: Phaser.Input.Pointer) => this.drop(p));
    this.input.on('wheel', (_p: Phaser.Input.Pointer, _over: unknown, _dx: number, dy: number) => {
      if (this.menu) this.scrollMenu(this.menuScroll + dy);
    });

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
    counter.fillStyle(0xbcc3c9).fillRect(-BLEED, COUNTER_Y, W + 2 * BLEED, 946 + BLEED);
    counter.fillStyle(0x8d959c).fillRect(-BLEED, COUNTER_Y, W + 2 * BLEED, 16);
    counter.fillStyle(0xeee8e0).lineStyle(8, 0xcfc6ba);
    counter.fillRoundedRect(660, 1025, 730, 540, 30).strokeRoundedRect(660, 1025, 730, 540, 30);
    const lowest = Math.max(...TINS.filter((tin) => isAfterBake(tin.k)).map((tin) => tin.y + tin.h / 2));
    text(this, SHELF.x, lowest + 34, t('pizza.afterOven'), 36).setDepth(2);

    TINS.forEach((tin, i) => this.makeTin(tin, i));

    const bin = this.add.container(BIN.x, BIN.y).setDepth(5);
    bin.add([this.add.circle(0, 0, BIN.r, 0xffffff).setStrokeStyle(10, INK), text(this, 0, 4, '🗑', 80)]);
    bin.setSize(200, 200).setInteractive();
    bin.on('pointerdown', () => {
      if (this.busy || !this.order.length) return;
      sfx.whoosh();
      this.tweens.add({ targets: bin, scale: 0.85, duration: 80, yoyo: true });
      this.fine(BIN_FEE, BIN.x - 90, BIN.y - 150);
      this.resetPizza();
    });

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
    const icon = fit(this.add.image(0, 8, `pizza-ico-${this.arrangement[place]}`), Math.min(ICON, TINS[place].h - 32));
    view.add(icon);
  }

  /** Dropping one tin's ingredient on another's place swaps the two, for good. */
  private swapTins(from: number, to: number): void {
    if (!swapPlaces(this.arrangement, from, to)) return;
    saveArrangement(this.arrangement);
    this.fillTin(from); this.fillTin(to);
    sfx.pop();
    for (const i of [from, to]) {
      this.tinViews[i].setScale(0.8);
      this.tweens.add({ targets: this.tinViews[i], scale: 1, duration: 220, ease: 'Back.out' });
    }
  }

  /** The glow on where the pizza goes next. */
  private refresh(): void {
    const next: Box | undefined = this.busy || !this.order.length ? undefined : this.baked ? HATCH : OVEN;
    this.hint.clear().setVisible(!!next);
    if (next) this.hint.lineStyle(20, 0xffc83d).strokeRoundedRect(next.x - next.w / 2, next.y - next.h / 2, next.w, next.h, 40);
  }

  private grab(p: Phaser.Input.Pointer): void {
    if (this.leaving) return;
    if (this.menu) { this.menuFinger ??= { id: p.id, y: p.worldY, from: this.menuScroll, moved: false }; return; }
    if (this.bubble) { this.closeBubble(); return; }
    if (this.ticket && onTicket(p.worldX, p.worldY)) { this.flipTicket(); return; } // reading is always allowed
    if (this.busy || this.drag) return;
    if (onHatch(p.worldX, p.worldY)) {
      this.endHold();
      this.hold = { id: p.id, timer: this.time.delayedCall(HOLD_MS, () => this.openMenu()) };
      return;
    }
    const place = placeAt(p.worldX, p.worldY);
    if (place >= 0) {
      const tin: Tin = { ...TINS[place], k: this.arrangement[place] };
      const ghost = fit(this.add.image(p.worldX, p.worldY - LIFT, `pizza-ico-${tin.k}`), GHOST).setDepth(10);
      this.drag = { id: p.id, tin, place, ghost };
    } else if (this.order.length && onPizza(p.worldX, p.worldY)) {
      this.tweens.killTweensOf(this.pizza);
      this.pizza.setPosition(BOARD.x, BOARD.y).setScale(0.8).setDepth(10);
      this.drag = { id: p.id, fromX: p.worldX, fromY: p.worldY };
    }
  }

  private endHold(): void {
    this.hold?.timer.remove();
    this.hold = undefined;
  }

  private carry(p: Phaser.Input.Pointer): void {
    const f = this.menuFinger;
    if (f?.id === p.id) {
      f.moved ||= p.getDistance() >= TAP_SLOP;
      if (f.moved) this.scrollMenu(f.from + f.y - p.worldY);
      return;
    }
    if (this.hold?.id === p.id && p.getDistance() >= TAP_SLOP) this.endHold();
    const d = this.drag;
    if (!d || d.id !== p.id) return;
    if (d.tin) d.ghost.setPosition(p.worldX, p.worldY - LIFT);
    else {
      this.pizza.setPosition(BOARD.x + p.worldX - d.fromX, BOARD.y + p.worldY - d.fromY);
      this.pizza.setScale(pizzaTarget(p.worldX, p.worldY) === 'bin' ? 0.4 : 0.8); // small over the bin, so the bin shows
    }
  }

  private drop(p: Phaser.Input.Pointer): void {
    const f = this.menuFinger;
    if (f?.id === p.id) {
      this.menuFinger = undefined;
      if (!f.moved && this.menu) this.choose(p);
      return;
    }
    if (this.hold?.id === p.id) this.endHold();
    const d = this.drag;
    if (!d || d.id !== p.id) return;
    this.drag = undefined;
    if (d.tin) { this.dropIngredient(d.tin, d.place, d.ghost, p); return; }

    // A tap sends the pizza on: into the oven, or baked, to the guest.
    const target = p.getDistance() < TAP_SLOP ? (this.baked ? 'guest' : 'oven') : pizzaTarget(p.worldX, p.worldY);
    if (target === 'oven' && !this.baked) this.bake();
    else if (target === 'guest' && this.baked) this.serve();
    else if (target === 'bin') this.trash();
    else {
      if (target) sfx.boing();
      this.putBack();
    }
  }

  private dropIngredient(tin: Tin, place: number, ghost: Phaser.GameObjects.Image, p: Phaser.Input.Pointer): void {
    const other = placeAt(p.worldX, p.worldY);
    if (other >= 0 && other !== place) { ghost.destroy(); this.swapTins(place, other); return; }
    const landed = p.getDistance() < TAP_SLOP || onBoard(p.worldX, p.worldY); // tapped, or dragged onto the pizza
    if (landed && canAdd(tin.k, this.order)) {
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

  private trash(): void {
    this.fine(BIN_FEE, BIN.x - 90, BIN.y - 150);
    this.busy = true;
    this.refresh();
    sfx.whoosh();
    this.tweens.add({
      targets: this.pizza, x: BIN.x, y: BIN.y, scale: 0.1, alpha: 0, duration: 250, ease: 'Cubic.in',
      onComplete: () => {
        this.busy = false;
        this.resetPizza();
      },
    });
  }

  private addLayer(k: Ingredient): void {
    this.order.push(k);
    sfx.pop();
    const n = taps(this.order, k);
    // One more piece of a repeated ingredient is a new drawing of the same layer.
    const same = maxPieces(k) > 1 && n > 1 ? this.layers().find((img) => img.getData('k') === k) : undefined;
    if (same) {
      same.setTexture(layerTexture(k, same.getData('look') ?? 'fresh', n));
      if (!this.tweens.isTweening(same)) this.tweens.add({ targets: same, scale: PS * 1.08, duration: 120, yoyo: true });
      sfx.coin();
    } else {
      this.dropLayer(k);
    }
    this.refresh();
  }

  private dropLayer(k: Ingredient): void {
    // Everything lands as it comes from the tin; on a baked pizza the heat then darkens the prosciutto.
    const warms = this.baked && isAfterBake(k) && hasBakedLook(k);
    const images = PER_DROP[k]
      ? addPieces(this, this.order, this.order.length - 1, PS, 'fresh')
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
    return i === undefined ? layerTexture(k, look, taps(this.order, k)) : placed(this.order, i, look)[j!].key;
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
    this.want = randomPizza(this.rotation);
    this.wrongOnce = false;
    this.peeked = false;
    this.busy = true;
    this.customer = this.add.image(HATCH.x, GUEST_HIDDEN_Y, `pizza-guest-${(this.served % TIERS.length) + 1}`).setOrigin(0.5, 1).setDepth(1);
    this.customer.setScale(360 / this.customer.height);
    this.tweens.add({
      targets: this.customer, y: GUEST_Y, duration: 600, ease: 'Back.out',
      onComplete: () => {
        this.showOrder();
        this.busy = false;
        this.refresh();
      },
    });
  }

  /** A long press on the guest: every pizza, to tick which ones customers order. */
  private openMenu(): void {
    this.hold = undefined;
    if (this.busy || this.drag || this.leaving) return; // another finger got busy meanwhile
    this.busy = true;
    this.refresh();
    sfx.pop();
    const shade = band(this, 0, H, INK, 0.75).setInteractive(); // blocks ◀ and the bin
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
    this.menuScroll = 0;
    // the title bar lies over the list, which scrolls under it
    const bar = band(this, 0, MENU_BAR.h, CREAM);
    const edge = this.add.rectangle(MENU_BAR.x, MENU_BAR.h, MENU_BAR.w + 2 * BLEED, 8, INK);
    const title = text(this, MENU_BAR.x, MENU_BAR.y, t('pizza.menu'), 72);
    const back = circleButton(this, '◀', () => this.closeMenu(), MENU_BACK);
    // on the HUD: it covers the wallet and ◀
    this.menu = this.hud.add(this.add.container(0, 0, [shade, this.menuList, bar, edge, title, back]).setDepth(9500));
    this.showTicks();
  }

  private scrollMenu(to: number): void {
    this.menuScroll = Phaser.Math.Clamp(to, 0, maxMenuScroll(TIERS.flat().length));
    this.menuList.y = -this.menuScroll;
  }

  private showTicks(): void {
    for (const { id } of TIERS.flat()) {
      const card = this.menuList.getByName(id) as Phaser.GameObjects.Container;
      const on = this.rotation.has(id);
      (card.getByName('face') as Phaser.GameObjects.Container).setAlpha(on ? 1 : 0.35);
      (card.getByName('tick') as Phaser.GameObjects.Image).setVisible(on);
    }
  }

  /** A tap on a pizza in the menu ticks or unticks it; the ◀ in the title bar closes the menu. */
  private choose(p: Phaser.Input.Pointer): void {
    const all = TIERS.flat();
    const i = menuAt(p.worldX, p.worldY, all.length, this.menuScroll);
    if (i === undefined) return;
    if (!toggle(this.rotation, all[i].id)) { sfx.boing(); return; }
    sfx.pop();
    saveRotation(this.rotation);
    this.showTicks();
  }

  /** A guest whose pizza is no longer in the rotation orders another. */
  private closeMenu(): void {
    sfx.pop();
    this.menu!.destroy();
    this.menu = undefined;
    this.busy = false;
    this.refresh();
    if (this.rotation.has(this.want.id)) return;
    this.want = randomPizza(this.rotation);
    this.tweens.killTweensOf(this.ticket!);
    this.ticket!.destroy();
    this.showOrder();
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
    const mini = buildPizza(this, 0, 205, 0.46, layersOf(this.want), 'baked');
    const name = text(this, 0, 440, t(`pizza.${this.want.id}`), 56);
    if (name.width > 360) name.setScale(360 / name.width); // long names ("Štirje letni časi") must fit the ticket
    const picture = this.add.container(0, 0, [mini, name]).setName('picture');
    this.ticket = this.add.container(TICKET.x, TICKET.y - h / 2, [bg, picture, this.buildList()]).setDepth(1).setScale(1, 0);
    this.tweens.add({ targets: this.ticket, scaleY: 1, duration: 400, ease: 'Back.out' });
  }

  private buildList(): Phaser.GameObjects.Container {
    const items = ingredientList(this.want);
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

  private flipTicket(): void {
    const ticket = this.ticket!;
    if (this.tweens.isTweening(ticket)) return;
    sfx.pop();
    this.peek();
    this.tweens.add({
      targets: ticket, scaleX: 0, duration: 110, yoyo: true,
      onYoyo: () => {
        for (const side of ['picture', 'list']) {
          const c = ticket.getByName(side) as Phaser.GameObjects.Container;
          c.setVisible(!c.visible);
        }
      },
    });
  }

  /** The first look at the list costs: show how much less this pizza will pay. */
  private peek(): void {
    if (this.peeked) return;
    this.peeked = true;
    this.showLoss(TICKET.x, TICKET.y, PEEK_FEE);
  }

  /** A wrong or wasted pizza costs coins, as far as the wallet has them; the loss shows at (x, y). */
  private fine(fee: number, x: number, y: number): void {
    const lost = lose(fee);
    if (!lost) return;
    this.wallet.refresh();
    this.showLoss(x, y, lost);
  }

  private showLoss(x: number, y: number, n: number): void {
    const cost = this.add.container(x, y, [
      this.add.image(-60, 0, 'coin').setScale(0.7),
      outlined(text(this, 50, 0, `−${n}`, 100).setColor('#ff6b5a')),
    ]).setDepth(21).setScale(0);
    this.tweens.add({ targets: cost, scale: 1, duration: 300, ease: 'Back.out' });
    this.tweens.add({ targets: cost, y: y + 140, alpha: 0, delay: 900, duration: 500, onComplete: () => cost.destroy() });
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
          // Out of the oven the mozzarella has melted, the rest is browned, and what should have waited is burnt.
          this.baked = true;
          this.inOven = this.order.length;
          for (const img of this.layers()) {
            const look = ovenLook(img.getData('k') as Ingredient);
            img.setTexture(this.textureOf(img, look)).setData('look', look);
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
    const wrong = mistakes(this.order, this.want, this.inOven);
    const ok = !wrong.length;
    const mark = this.add.image(HATCH.x, HATCH.y, ok ? 'pizza-check' : 'pizza-cross').setDepth(20).setScale(0);
    this.tweens.add({ targets: mark, scale: 0.6, duration: 350, ease: 'Back.out' });
    if (ok) {
      this.pay();
      this.tweens.add({ targets: this.customer, y: GUEST_Y - 40, duration: 200, yoyo: true, repeat: 3 });
      this.time.delayedCall(1500, () => { mark.destroy(); this.leave(); });
    } else {
      sfx.hurt();
      this.fine(WRONG_FEE, HATCH.x, 560);
      this.wrongOnce = true;
      this.tweens.add({ targets: this.customer, x: HATCH.x + 30, duration: 90, yoyo: true, repeat: 5 });
      this.time.delayedCall(900, () => {
        mark.destroy();
        this.complain(wrong);
      });
    }
  }

  /** Coins go into the wallet at once, so leaving right after loses nothing. Stars have no screen of their own:
   *  they are recorded as they come, one for each pizza right at the first try. */
  private pay(): void {
    const coins = payOf(this.want, this.peeked);
    this.peeked = true; // paid: looking now costs nothing
    earn(coins);
    this.wallet.refresh();
    if (!this.wrongOnce) bankStars(++this.clean);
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
    this.tweens.add({ targets: this.pizza, x: BOARD.x, y: BOARD.y, scale: 1, duration: 300 });
    this.customer!.setX(HATCH.x);
    if (wrong.some((m) => m.kind === 'extra' && HOT.has(m.k))) this.breatheFire();
    this.bubble = mistakeBubble(this, wrong).setAlpha(0);
    this.bubbleAt = this.time.now;
    this.tweens.add({ targets: this.bubble, alpha: 1, duration: 200 });
    sfx.pop();
  }

  private closeBubble(): void {
    if (this.time.now - this.bubbleAt < 700) return;
    sfx.pop();
    this.bubble!.destroy();
    this.bubble = undefined;
    this.resetPizza();
    this.busy = false;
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

  /** Customer takes the pizza and leaves; the next one comes. */
  private leave(): void {
    const customer = this.customer!;
    const ticket = this.ticket!;
    this.ticket = undefined; // no more reading
    this.refresh();
    this.tweens.killTweensOf(ticket);
    this.tweens.add({ targets: ticket, scaleY: 0, duration: 250, onComplete: () => ticket.destroy() });
    this.tweens.add({ targets: this.pizza, y: GUEST_HIDDEN_Y, alpha: 0, duration: 500, ease: 'Cubic.in' });
    this.tweens.add({
      targets: customer, y: GUEST_HIDDEN_Y, duration: 500, ease: 'Cubic.in',
      onComplete: () => {
        customer.destroy();
        this.resetPizza();
        this.served++;
        this.nextCustomer();
      },
    });
  }
}
