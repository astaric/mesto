// The pizzeria as it is played, without Phaser: the guests, the order, the pizza on the board, the fingers that tap and
// drag, and how long each step takes, moved on by `update()`. The scene (`PizzaMaker`) draws it and does the sounds and
// animations the events ask for. The rules are in pizzaData.ts, the places in pizzaLayout.ts.
import type Phaser from 'phaser';
import { clock, type Timer } from '../../../core/clock';
import { carrier, isTap, type Carrier } from '../../../core/drag';
import { earn, lose } from '../../../core/profile';
import type { Random } from '../../../core/random';
import { scrollList, type ScrollList } from '../../../core/scrollList';
import {
  TIERS, canAdd, mistakes, payOf, BIN_FEE, PEEK_FEE, WRONG_FEE,
  type Ingredient, type Mistake, type Pizza,
} from './pizzaData';
import { HATCH, OVEN, TINS, maxMenuScroll, menuAt, onBin, onBoard, onHatch, onPizza, onTicket, pizzaTarget, placeAt, type Box, type Tin } from './pizzaLayout';
import { loadRotation, randomPizza, saveRotation, toggle } from './pizzaRotation';
import { loadArrangement, saveArrangement, swapPlaces } from './pizzaShelf';

export const TAP_SLOP = 30;          // a finger that moved less than this tapped
export const HOLD_MS = 600;          // a press on the guest this long opens the menu
export const GUEST_IN_MS = 600;      // a guest comes up to the window
export const UNFOLD_MS = 400;        // the ticket unrolls
export const FLIP_MS = 110;          // ... and turns over: each half of it
export const TO_OVEN_MS = 400;
export const BAKING_MS = 2000;
export const FROM_OVEN_MS = 500;
export const TO_GUEST_MS = 250;
export const TO_BIN_MS = 250;
export const EATING_MS = 1500;       // a happy guest takes a moment ...
export const GUEST_OUT_MS = 500;     // ... and goes
export const FROWN_MS = 900;         // the cross, before the guest says what was wrong
export const BUBBLE_MS = 700;        // a tap right after it opened is not an answer to it

export type PizzaEvent =
  | { type: 'guest'; look: number }            // the next one comes to the window
  | { type: 'order' }                          // the ticket with `want` is hung up (again, after the menu)
  | { type: 'flip' }
  | { type: 'loss'; at: 'peek' | 'bin' | 'wrong'; coins: number }
  | { type: 'lift'; tin: Tin; x: number; y: number }   // an ingredient is taken out of its tin ...
  | { type: 'carry'; x: number; y: number }            // ... carried ...
  | { type: 'letGo' }                                  // ... and gone from the hand
  | { type: 'flyBack'; tin: Tin }                      // ... or flies back where it came from
  | { type: 'swapped'; from: number; to: number }
  | { type: 'added'; k: Ingredient }
  | { type: 'full' }                           // it cannot go there
  | { type: 'pizzaLifted' }
  | { type: 'pizzaMoved'; dx: number; dy: number; overBin: boolean }
  | { type: 'pizzaPutBack'; refused: boolean }
  | { type: 'binTapped' }
  | { type: 'binned' }                         // the pizza was dragged into the bin
  | { type: 'cleared' }                        // an empty board again
  | { type: 'toOven' }
  | { type: 'inOven' }
  | { type: 'baked' }
  | { type: 'toGuest' }
  | { type: 'verdict'; wrong: Mistake[] }      // none: the pizza is right
  | { type: 'paid'; coins: number }
  | { type: 'star'; stars: number }
  | { type: 'leaving' }
  | { type: 'gone' }
  | { type: 'complaint'; wrong: Mistake[] }
  | { type: 'bubbleClosed' }
  | { type: 'menu' }
  | { type: 'menuScrolled'; pos: number }
  | { type: 'ticked' }                         // the rotation changed
  | { type: 'menuRefused' }
  | { type: 'menuClosed' };

export interface PizzaOptions {
  emit: (e: PizzaEvent) => void;
  /** The scene is on its way out: taps do nothing any more. */
  closed?: () => boolean;
  random?: Random;
}

export class PizzaSim {
  served = 0;                   // customers who got their pizza
  clean = 0;                    // ... at the first try; these are the stage's stars
  want!: Pizza;
  order: Ingredient[] = [];
  busy = true;
  baked = false;
  inOven = 0;                   // pieces that were on the pizza when it was baked
  peeked = false;               // the list was looked up for this order (or it is already paid): it pays less
  /** An order hangs on the ticket; `listShown` says which side of it is out. */
  ticket = false;
  listShown = false;
  menuOpen = false;
  complaining = false;
  readonly rotation = loadRotation();     // the pizzas customers order
  readonly arrangement = loadArrangement(); // the ingredient of every tin place

  private wrongOnce = false;
  private readonly time = clock();
  private hand?: Carrier;       // carries an ingredient out of its tin, or the whole pizza
  private input?: Phaser.Input.InputPlugin;
  private hold?: { id: number; timer: Timer };
  private menuScroll?: ScrollList;
  private bubbleAt = 0;
  private ticketStill = 0;      // when the ticket stops moving
  private readonly emit: (e: PizzaEvent) => void;
  private readonly closed: () => boolean;
  private readonly random: Random;

  constructor({ emit, closed = () => false, random = Math.random }: PizzaOptions) {
    this.emit = emit;
    this.closed = closed;
    this.random = random;
  }

  /** The first guest. */
  start(): void { this.nextCustomer(); }

  update(delta: number): void { this.time.update(delta); }

  /** Where the pizza goes next, which the glow marks. */
  get next(): Box | undefined { return this.busy || !this.order.length ? undefined : this.baked ? HATCH : OVEN; }

  // ---------- input ----------

  /** Take the fingers from a scene's input. */
  listen(input: Phaser.Input.InputPlugin): void {
    this.input = input;
    input.on('pointerdown', (p: Phaser.Input.Pointer) => this.down(p));
    this.hand = carrier(input);
    // a finger that moves off the guest, or lifts, was not a long press
    const release = (p: Phaser.Input.Pointer): void => { if (this.hold?.id === p.id) this.endHold(); };
    input.on('pointermove', (p: Phaser.Input.Pointer) => { if (!isTap(p, TAP_SLOP)) release(p); });
    input.on('pointerup', release);
    input.on('pointerupoutside', release);
  }

  private down(p: Phaser.Input.Pointer): void {
    if (this.closed()) return;
    if (this.menuOpen) return; // the list takes the finger (`openMenu`)
    const x = p.worldX, y = p.worldY;
    if (onBin(x, y)) this.tapBin();
    if (this.complaining) { this.closeBubble(); return; }
    if (this.ticket && onTicket(x, y)) { this.flipTicket(); return; } // reading is always allowed
    if (this.busy || this.hand!.busy) return;
    if (onHatch(x, y)) {
      this.endHold();
      this.hold = { id: p.id, timer: this.time.after(HOLD_MS, () => this.openMenu()) };
      return;
    }
    const place = placeAt(x, y);
    if (place >= 0) this.takeIngredient(p, place);
    else if (this.order.length && onPizza(x, y)) this.takePizza(p);
  }

  private endHold(): void {
    this.hold?.timer.cancel();
    this.hold = undefined;
  }

  private takeIngredient(p: Phaser.Input.Pointer, place: number): void {
    const tin: Tin = { ...TINS[place], k: this.arrangement[place] };
    this.emit({ type: 'lift', tin, x: p.worldX, y: p.worldY });
    this.hand!.take(p, {
      move: (to) => this.emit({ type: 'carry', x: to.worldX, y: to.worldY }),
      drop: (at) => this.dropIngredient(tin, place, at),
      cancel: () => this.emit({ type: 'letGo' }),
    });
  }

  private dropIngredient(tin: Tin, place: number, p: Phaser.Input.Pointer): void {
    const other = placeAt(p.worldX, p.worldY);
    if (other >= 0 && other !== place) {
      // Dropping one tin's ingredient on another's place swaps the two, for good.
      this.emit({ type: 'letGo' });
      if (!swapPlaces(this.arrangement, place, other)) return;
      saveArrangement(this.arrangement);
      this.emit({ type: 'swapped', from: place, to: other });
      return;
    }
    const landed = isTap(p, TAP_SLOP) || onBoard(p.worldX, p.worldY); // tapped, or dragged onto the pizza
    if (landed && canAdd(tin.k, this.order)) {
      this.emit({ type: 'letGo' });
      this.order.push(tin.k);
      this.emit({ type: 'added', k: tin.k });
      return;
    }
    if (landed) this.emit({ type: 'full' }); // no room left
    this.emit({ type: 'flyBack', tin });
  }

  private takePizza(p: Phaser.Input.Pointer): void {
    const fromX = p.worldX, fromY = p.worldY;
    this.emit({ type: 'pizzaLifted' });
    this.hand!.take(p, {
      move: (to) => this.emit({ type: 'pizzaMoved', dx: to.worldX - fromX, dy: to.worldY - fromY, overBin: pizzaTarget(to.worldX, to.worldY) === 'bin' }),
      drop: (at) => this.dropPizza(at),
    });
  }

  /** A tap sends the pizza on: into the oven, or baked, to the guest. */
  private dropPizza(p: Phaser.Input.Pointer): void {
    const target = isTap(p, TAP_SLOP) ? (this.baked ? 'guest' : 'oven') : pizzaTarget(p.worldX, p.worldY);
    if (target === 'oven' && !this.baked) this.bake();
    else if (target === 'guest' && this.baked) this.serve();
    else if (target === 'bin') this.trash();
    else this.emit({ type: 'pizzaPutBack', refused: !!target });
  }

  // ---------- the bin ----------

  private tapBin(): void {
    if (this.busy || !this.order.length) return;
    this.emit({ type: 'binTapped' });
    this.fine(BIN_FEE, 'bin');
    this.resetPizza();
  }

  private trash(): void {
    this.fine(BIN_FEE, 'bin');
    this.busy = true;
    this.emit({ type: 'binned' });
    this.time.after(TO_BIN_MS, () => {
      this.busy = false;
      this.resetPizza();
    });
  }

  /** Throw away what is on the board. */
  private resetPizza(): void {
    this.hand?.cancel();
    this.order = [];
    this.baked = false;
    this.emit({ type: 'cleared' });
  }

  /** A wrong or wasted pizza costs coins, as far as the wallet has them. */
  private fine(fee: number, at: 'bin' | 'wrong'): void {
    const coins = lose(fee);
    if (coins) this.emit({ type: 'loss', at, coins });
  }

  // ---------- the order ----------

  private nextCustomer(): void {
    this.want = randomPizza(this.rotation, this.random);
    this.wrongOnce = false;
    this.peeked = false;
    this.busy = true;
    this.emit({ type: 'guest', look: (this.served % TIERS.length) + 1 });
    this.time.after(GUEST_IN_MS, () => {
      this.showOrder();
      this.busy = false;
    });
  }

  private showOrder(): void {
    this.ticket = true;
    this.listShown = false;
    this.ticketStill = this.time.now + UNFOLD_MS;
    this.emit({ type: 'order' });
  }

  private flipTicket(): void {
    if (this.time.now < this.ticketStill) return;
    this.ticketStill = this.time.now + 2 * FLIP_MS;
    this.listShown = !this.listShown;
    this.emit({ type: 'flip' });
    // the first look at the list costs: the pizza will pay less
    if (this.peeked) return;
    this.peeked = true;
    this.emit({ type: 'loss', at: 'peek', coins: PEEK_FEE });
  }

  // ---------- oven and guest ----------

  private bake(): void {
    this.busy = true;
    this.emit({ type: 'toOven' });
    this.time.after(TO_OVEN_MS, () => {
      this.emit({ type: 'inOven' });
      this.time.after(BAKING_MS, () => {
        // Out of the oven the mozzarella has melted, the rest is browned, and what should have waited is burnt.
        this.baked = true;
        this.inOven = this.order.length;
        this.emit({ type: 'baked' });
        this.time.after(FROM_OVEN_MS, () => { this.busy = false; });
      });
    });
  }

  private serve(): void {
    this.busy = true;
    this.emit({ type: 'toGuest' });
    this.time.after(TO_GUEST_MS, () => this.verdict());
  }

  private verdict(): void {
    const wrong = mistakes(this.order, this.want, this.inOven);
    this.emit({ type: 'verdict', wrong });
    if (!wrong.length) {
      this.pay();
      this.time.after(EATING_MS, () => this.leave());
      return;
    }
    this.fine(WRONG_FEE, 'wrong');
    this.wrongOnce = true;
    this.time.after(FROWN_MS, () => {
      this.complaining = true;
      this.bubbleAt = this.time.now;
      this.emit({ type: 'complaint', wrong });
    });
  }

  /** Coins go into the wallet at once, so leaving right after loses nothing. Stars have no screen of their own:
   *  they are recorded as they come, one for each pizza right at the first try. */
  private pay(): void {
    const coins = payOf(this.want, this.peeked);
    this.peeked = true; // paid: looking now costs nothing
    earn(coins);
    this.emit({ type: 'paid', coins });
    if (!this.wrongOnce) this.emit({ type: 'star', stars: ++this.clean });
  }

  /** The guest has said what was wrong: a tap clears the board for the same order. */
  private closeBubble(): void {
    if (this.time.now - this.bubbleAt < BUBBLE_MS) return;
    this.complaining = false;
    this.emit({ type: 'bubbleClosed' });
    this.resetPizza();
    this.busy = false;
  }

  /** Customer takes the pizza and leaves; the next one comes. */
  private leave(): void {
    this.ticket = false; // no more reading
    this.emit({ type: 'leaving' });
    this.time.after(GUEST_OUT_MS, () => {
      this.emit({ type: 'gone' });
      this.resetPizza();
      this.served++;
      this.nextCustomer();
    });
  }

  // ---------- the menu ----------

  /** A long press on the guest: every pizza, to tick which ones customers order. */
  private openMenu(): void {
    this.hold = undefined;
    if (this.busy || this.hand!.busy || this.closed()) return; // another finger got busy meanwhile
    this.busy = true;
    this.menuOpen = true;
    this.emit({ type: 'menu' });
    this.menuScroll = scrollList(this.input!, {
      max: () => maxMenuScroll(TIERS.flat().length),
      onScroll: (pos) => this.emit({ type: 'menuScrolled', pos }),
      slop: TAP_SLOP,
      oneFinger: true,
      onTap: (p) => this.choose(p),
    });
  }

  /** A tap on a pizza in the menu ticks or unticks it. */
  private choose(p: Phaser.Input.Pointer): void {
    const all = TIERS.flat();
    const i = menuAt(p.worldX, p.worldY, all.length, this.menuScroll!.pos);
    if (i === undefined) return;
    if (!toggle(this.rotation, all[i].id)) { this.emit({ type: 'menuRefused' }); return; }
    saveRotation(this.rotation);
    this.emit({ type: 'ticked' });
  }

  /** The ◀ of the menu. A guest whose pizza is no longer in the rotation orders another. */
  closeMenu(): void {
    this.menuScroll!.destroy();
    this.menuOpen = false;
    this.emit({ type: 'menuClosed' });
    this.busy = false;
    if (this.rotation.has(this.want.id)) return;
    this.want = randomPizza(this.rotation, this.random);
    this.showOrder();
  }
}
