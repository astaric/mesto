import Phaser from 'phaser';
import { W } from '../../core/layout';
import { StageScene } from '../../core/MiniGame';
import { sfx } from '../../core/sfx';
import { text, tapButton } from '../../core/touch';
import { hudTitle } from '../../core/ui';
import { puff, tiledWall } from './kitchen';
import {
  TIERS, buttonsFor, canAdd, check, hasBakedLook, isAfterBake, layerTexture, layersOf, maxPieces, needsServing, stackRank,
  type Ingredient, type Pizza,
} from './pizzaData';
import { t } from '../../i18n';
import { INK } from '../../core/theme';

const PX = 1060;          // the pizza on the board
const PY = 640;
const PS = 0.85;          // layer textures are 750px (500 @1.5x): 0.85 => ~640px pizza
const OVEN = { x: 1720, y: 860 }; // centre of the oven mouth
const CUSTOMER_X = 330;
const CUSTOMER_Y = 1090;  // stands behind the counter
const CUSTOMERS = TIERS.length;
const BIN_Y = 1170;       // the bin, on the counter

const ICON = 156;         // the longer side of a button icon
const DARKEN_MS = 1000;   // prosciutto darkening from the heat of the pizza

const taps = (order: Ingredient[], k: Ingredient): number => order.filter((o) => o === k).length;

/** A pizza made of stacked layer textures: dough first, then the given ingredients in order. `baked` shows the finished (melted cheese) look. */
function buildPizza(scene: Phaser.Scene, x: number, y: number, s: number, keys: Ingredient[], baked = false): Phaser.GameObjects.Container {
  const c = scene.add.container(x, y);
  c.add(scene.add.image(0, 0, 'pizza-dough').setScale(s));
  for (const k of new Set(keys)) c.add(scene.add.image(0, 0, layerTexture(k, baked, taps(keys, k))).setScale(s));
  return c;
}

/**
 * Pizzeria: three customers come in one after another and order a pizza (shown as a picture in a speech bubble).
 * Tap the ingredients in the right order (sauce, cheese, then toppings), bake it, and get a check or a cross.
 * Some ingredients go on only after baking: then the pizza waits on the board until it is served.
 * A wrong pizza means the same customer orders again.
 */
export class PizzaMaker extends StageScene {
  private idx = 0;
  private stars = 0;
  private wrongOnce = false;
  private order: Ingredient[] = [];
  private want!: Pizza;
  private busy = true;
  private baked = false;
  private buttons: Phaser.GameObjects.Container[] = [];
  private serveBtn!: Phaser.GameObjects.Container;
  private pizza!: Phaser.GameObjects.Container;
  private customer?: Phaser.GameObjects.Image;
  private bubble?: Phaser.GameObjects.Container;
  private bakeBtn!: Phaser.GameObjects.Container;
  private glow!: Phaser.GameObjects.Ellipse;

  constructor() { super('PizzaMaker'); }

  create(): void {
    this.idx = 0; this.stars = 0; this.wrongOnce = false; this.order = []; this.busy = true; this.baked = false;
    this.buttons = [];
    this.customer = undefined; this.bubble = undefined;
    this.backdrop(0xfff1c9);

    // Pizzeria wall (red/white tiles), counter in front.
    tiledWall(this, 1000, 0xfff4ee, 0xffd6cc, 125);
    this.add.rectangle(0, 1000, W, 536, 0xc98a4b).setOrigin(0).setDepth(2);
    this.add.rectangle(0, 990, W, 40, 0xa0693a).setOrigin(0).setDepth(2);
    hudTitle(this, t('pizza.make')).setDepth(3);

    // Wooden peel the pizza is built on.
    this.add.circle(PX, PY, 345, 0xe0a96d).setStrokeStyle(10, INK).setDepth(1);
    this.pizza = buildPizza(this, PX, PY, PS, []).setDepth(3);

    // Oven with a glow over its mouth while baking.
    this.add.image(OVEN.x, 1040, 'pizza-oven').setOrigin(0.5, 1).setScale(0.56).setDepth(1);
    this.glow = this.add.ellipse(OVEN.x, OVEN.y + 20, 270, 330, 0xff9f43, 0.85).setDepth(2).setAlpha(0);

    this.makeBoardButtons();
    this.nextCustomer();
  }

  /** The ingredient buttons of one order; they stay while the customer orders again. */
  private makeButtons(): void {
    this.buttons = buttonsFor(this.want).map((k, i) => {
      const btn = this.add.container(W / 2 + (i - 4) * 210, 1390).setDepth(5);
      const bg = this.add.circle(0, 0, 98, 0xffffff).setStrokeStyle(10, INK);
      const icon = this.add.image(0, 0, `pizza-ico-${k}`);
      icon.setScale(ICON / Math.max(icon.width, icon.height));
      btn.add([bg, icon]).setSize(200, 200).setInteractive();
      this.tweens.add({ targets: btn, scale: 1.06, duration: 500 + i * 70, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      btn.on('pointerdown', () => this.addLayer(k));
      return btn;
    });
  }

  private removeButtons(): void {
    for (const btn of this.buttons) {
      this.tweens.killTweensOf(btn);
      btn.destroy();
    }
    this.buttons = [];
  }

  private makeBoardButtons(): void {
    // Bin: layers cannot be taken off one by one, only the whole pizza started over.
    const bin = this.add.container(1230, BIN_Y).setDepth(5);
    bin.add([this.add.circle(0, 0, 90, 0xffffff).setStrokeStyle(10, INK), text(this, 0, 4, '🗑', 100)]);
    bin.setSize(200, 200).setInteractive();
    bin.on('pointerdown', () => {
      if (this.busy || !this.order.length) return;
      sfx.whoosh();
      this.tweens.add({ targets: bin, scale: 0.85, duration: 80, yoyo: true });
      this.resetPizza();
    });

    this.bakeBtn = tapButton(this, OVEN.x, 1170, t('pizza.bake'), () => this.bake()).setDepth(5).setVisible(false);
    this.serveBtn = tapButton(this, OVEN.x, 1170, t('pizza.serve'), () => this.serve()).setDepth(5).setVisible(false);
  }

  private addLayer(k: Ingredient): void {
    if (this.busy) return;
    if (!canAdd(k, this.order, this.baked)) { sfx.boing(); return; }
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
    if (!this.baked) this.bakeBtn.setVisible(true);
  }

  private dropLayer(k: Ingredient): void {
    // What goes on after baking lands as it is, and only then does the heat change it.
    const late = isAfterBake(k);
    const img = this.add.image(0, -330, layerTexture(k, this.baked && !late)).setScale(PS * 1.2).setAlpha(0).setData('k', k);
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
    this.tweens.killTweensOf(this.pizza);
    this.pizza.setPosition(PX, PY).setScale(1).setAlpha(1);
    for (const img of this.layers()) {
      this.tweens.killTweensOf(img);
      img.destroy();
    }
    this.order = [];
    this.baked = false;
    this.bakeBtn.setVisible(false);
    this.serveBtn.setVisible(false);
  }

  private nextCustomer(): void {
    const tier = TIERS[this.idx];
    this.want = Phaser.Utils.Array.GetRandom(tier);
    this.wrongOnce = false;
    this.busy = true;
    this.customer = this.add.image(-300, CUSTOMER_Y, `pizza-guest-${this.idx + 1}`).setOrigin(0.5, 1).setScale(1.1).setDepth(1);
    this.tweens.add({
      targets: this.customer, x: CUSTOMER_X, duration: 700, ease: 'Back.out',
      onComplete: () => { this.showOrder(); this.makeButtons(); this.busy = false; },
    });
  }

  private showOrder(): void {
    sfx.ding();
    const bg = this.add.graphics();
    bg.fillStyle(0xffffff).lineStyle(10, INK);
    bg.fillRoundedRect(-190, -220, 380, 440, 40).strokeRoundedRect(-190, -220, 380, 440, 40);
    bg.fillTriangle(-30, 214, 50, 214, 10, 290).lineBetween(-30, 220, 10, 290).lineBetween(50, 220, 10, 290);
    const mini = buildPizza(this, 0, -30, 0.4, layersOf(this.want), true);
    const name = text(this, 0, 165, t(`pizza.${this.want.id}`), 56);
    if (name.width > 340) name.setScale(340 / name.width); // long names ("Štirje letni časi") must fit the bubble
    this.bubble = this.add.container(340, 270, [bg, mini, name]).setDepth(4).setScale(0);
    this.tweens.add({ targets: this.bubble, scale: 1, duration: 400, ease: 'Back.out' });
  }

  private bake(): void {
    if (this.busy || !this.order.length) return;
    this.busy = true;
    this.bakeBtn.setVisible(false);
    sfx.whoosh();
    this.tweens.add({
      targets: this.pizza, x: OVEN.x, y: OVEN.y, scale: 0.3, duration: 600, ease: 'Cubic.in',
      onComplete: () => {
        this.pizza.setAlpha(0);
        sfx.sizzle();
        this.tweens.add({ targets: this.glow, alpha: { from: 0.4, to: 0.95 }, duration: 250, yoyo: true, repeat: 3 });
        for (let i = 0; i < 6; i++) puff(this, OVEN.x + Phaser.Math.Between(-90, 90), 560, i * 250);
        this.time.delayedCall(2000, () => {
          this.glow.setAlpha(0);
          this.pizza.setAlpha(1);
          // Out of the oven the mozzarella has melted and the rest is browned.
          this.baked = true;
          for (const img of this.layers()) {
            const k = img.getData('k') as Ingredient;
            img.setTexture(layerTexture(k, true, taps(this.order, k)));
          }
          this.tweens.add({ targets: this.pizza, x: PX, y: PY, scale: 1, duration: 500, ease: 'Back.out', onComplete: () => this.afterOven() });
        });
      },
    });
  }

  private afterOven(): void {
    if (!needsServing(this.want)) { this.verdict(); return; }
    this.serveBtn.setVisible(true);
    this.busy = false;
  }

  private serve(): void {
    if (this.busy) return;
    this.busy = true;
    this.serveBtn.setVisible(false);
    this.verdict();
  }

  private verdict(): void {
    const ok = check(this.order, this.want);
    const mark = this.add.image(PX, PY, ok ? 'pizza-check' : 'pizza-cross').setDepth(20).setScale(0);
    this.tweens.add({ targets: mark, scale: 0.8, duration: 350, ease: 'Back.out' });
    if (ok) {
      sfx.coin();
      if (!this.wrongOnce) this.stars++;
      this.tweens.add({ targets: this.customer, y: CUSTOMER_Y - 40, duration: 200, yoyo: true, repeat: 3 });
      this.time.delayedCall(1500, () => { mark.destroy(); this.leave(); });
    } else {
      sfx.hurt();
      this.wrongOnce = true;
      this.tweens.add({ targets: this.customer, x: CUSTOMER_X + 30, duration: 90, yoyo: true, repeat: 5 });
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
    this.removeButtons();
    this.tweens.add({ targets: this.bubble, scale: 0, duration: 250, onComplete: () => this.bubble?.destroy() });
    this.tweens.add({
      targets: this.pizza, x: CUSTOMER_X, y: 900, scale: 0.3, alpha: 0, duration: 600, ease: 'Cubic.in',
      onComplete: () => this.resetPizza(),
    });
    this.time.delayedCall(500, () => {
      this.tweens.add({
        targets: customer, x: -300, duration: 700, ease: 'Cubic.in',
        onComplete: () => {
          customer.destroy();
          this.idx++;
          if (this.idx >= CUSTOMERS) this.win(Math.max(1, this.stars), { pay: true });
          else this.nextCustomer();
        },
      });
    });
  }
}
