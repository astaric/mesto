import { beforeEach, describe, expect, it } from 'vitest';
import { fakeInput, fingerAt } from '../../../test/input';
import { profile } from '../../../core/profile';
import { isAfterBake, layersOf, priceOf, BIN_FEE, PEEK_FEE, WRONG_FEE, TIERS, type Ingredient } from './pizzaData';
import { BIN, BOARD, HATCH, OVEN, TICKET, TINS, menuCell } from './pizzaLayout';
import { PizzaSim, type PizzaEvent } from './pizzaSim';

function pizzeria() {
  const events: PizzaEvent[] = [];
  const { input, emit } = fakeInput();
  const sim = new PizzaSim({ emit: (e) => events.push(e), random: () => 0 });
  sim.listen(input);
  sim.start();
  const run = (ms: number): void => { for (let t = 0; t < ms; t += 50) sim.update(50); };
  const down = (at: { x: number; y: number }): void => emit('pointerdown', fingerAt(1, at.x, at.y), []);
  const up = (at: { x: number; y: number }, distance = 0): void => emit('pointerup', fingerAt(1, at.x, at.y, distance));
  const tap = (at: { x: number; y: number }): void => { down(at); up(at); };
  const drag = (from: { x: number; y: number }, to: { x: number; y: number }): void => {
    down(from);
    emit('pointermove', fingerAt(1, to.x, to.y, 500));
    up(to, 500);
  };
  const tin = (k: Ingredient): { x: number; y: number } => {
    const i = sim.arrangement.indexOf(k);
    return TINS[i];
  };
  const add = (...keys: Ingredient[]): void => keys.forEach((k) => tap(tin(k)));
  /** Make what the guest asks for, bake it and hand it over. */
  const serveRight = (): void => {
    const all = layersOf(sim.want);
    add(...all.filter((k) => !isAfterBake(k)));
    tap(BOARD);
    run(3000);
    add(...all.filter(isAfterBake));
    tap(BOARD);
    run(300);
  };
  const last = <T extends PizzaEvent['type']>(type: T) => events.filter((e): e is Extract<PizzaEvent, { type: T }> => e.type === type).at(-1);
  run(700);
  return { sim, events, emit, run, down, up, tap, drag, tin, add, serveRight, last };
}

describe('the pizzeria, played', () => {
  beforeEach(() => {
    localStorage.clear();
    profile.coins = 20;
  });

  it('serves a guest a right pizza, is paid, gets a star and the next guest comes', () => {
    const h = pizzeria();
    const want = h.sim.want;
    expect(want.id).toBe('margherita');
    h.serveRight();
    expect(h.last('verdict')).toEqual({ type: 'verdict', wrong: [] });
    expect(profile.coins).toBe(20 + priceOf(want));
    expect(h.last('star')).toEqual({ type: 'star', stars: 1 });
    h.run(2100);
    expect(h.sim).toMatchObject({ served: 1, order: [], baked: false });
    h.run(700);
    expect(h.sim.busy).toBe(false);
  });

  it('takes a pizza dragged to the oven and to the window, and ingredients dragged onto it', () => {
    const h = pizzeria();
    h.drag(h.tin('sauce'), BOARD);
    h.drag(h.tin('cheese'), BOARD);
    expect(h.sim.order).toEqual(['sauce', 'cheese']);
    h.drag(h.tin('ham'), { x: 600, y: 500 });
    expect(h.last('flyBack')).toBeDefined();
    h.drag(BOARD, HATCH);                        // not baked yet
    expect(h.last('pizzaPutBack')).toEqual({ type: 'pizzaPutBack', refused: true });
    expect(h.sim.next).toBe(OVEN);
    h.drag(BOARD, OVEN);
    h.tap(h.tin('ham'));                         // nothing goes on while it bakes
    h.run(3000);
    expect(h.sim).toMatchObject({ baked: true, inOven: 2, next: HATCH });
    h.drag(BOARD, HATCH);
    h.run(300);
    expect(h.last('verdict')?.wrong).toEqual([]);
  });

  it('fines a wrong pizza, keeps the guest and starts over after the complaint', () => {
    const h = pizzeria();
    const want = h.sim.want;
    h.add('sauce', 'cheese', 'ham');
    h.tap(BOARD);
    h.run(3000);
    h.tap(BOARD);
    h.run(300);
    expect(profile.coins).toBe(20 - WRONG_FEE);
    h.run(900);
    expect(h.sim.complaining).toBe(true);
    h.tap({ x: 1000, y: 700 });                  // too soon to be an answer
    expect(h.sim.complaining).toBe(true);
    h.run(800);
    h.tap({ x: 1000, y: 700 });
    expect(h.sim).toMatchObject({ complaining: false, order: [], want, busy: false });
    h.serveRight();
    expect(h.last('paid')).toEqual({ type: 'paid', coins: priceOf(want) });
    expect(h.last('star')).toBeUndefined();
  });

  it('charges for the first look at the list', () => {
    const h = pizzeria();
    h.tap(TICKET);                               // still unrolling
    expect(h.sim.listShown).toBe(false);
    h.run(500);
    h.tap(TICKET);
    h.run(300);
    h.tap(TICKET);
    expect(h.events.filter((e) => e.type === 'loss')).toEqual([{ type: 'loss', at: 'peek', coins: PEEK_FEE }]);
    h.serveRight();
    expect(h.last('paid')).toEqual({ type: 'paid', coins: priceOf(h.sim.want) - PEEK_FEE });
  });

  it('throws a pizza away with a tap on the bin, or dragged onto it', () => {
    const h = pizzeria();
    h.add('sauce');
    h.tap(BIN);
    expect(h.sim.order).toEqual([]);
    h.add('sauce');
    h.drag(BOARD, BIN);
    h.run(300);
    expect(h.sim).toMatchObject({ order: [], busy: false });
    expect(profile.coins).toBe(20 - 2 * BIN_FEE);
  });

  it('swaps two tins when one is dropped on the other', () => {
    const h = pizzeria();
    const sauce = h.tin('sauce'), ham = h.tin('ham');
    h.drag(sauce, ham);
    expect(h.tin('sauce')).toEqual(ham);
    h.tap(sauce);
    expect(h.sim.order).toEqual(['ham']);
  });

  it('opens the menu on a long press on the guest, where a tap unticks a pizza and a drag scrolls', () => {
    const h = pizzeria();
    h.down(HATCH);
    h.run(300);
    h.emit('pointermove', fingerAt(1, HATCH.x + 100, HATCH.y, 100));   // moved off: no menu
    h.run(600);
    expect(h.sim.menuOpen).toBe(false);
    h.up(HATCH);
    h.down(HATCH);
    h.run(700);
    h.up(HATCH);
    expect(h.sim.menuOpen).toBe(true);
    h.down(menuCell(0));
    h.emit('pointermove', fingerAt(1, menuCell(0).x, menuCell(0).y - 100, 100));
    h.up({ x: menuCell(0).x, y: menuCell(0).y - 100 }, 100);
    expect(h.last('menuScrolled')).toEqual({ type: 'menuScrolled', pos: 100 });
    expect(h.sim.rotation.size).toBe(TIERS.flat().length);
    h.tap({ x: menuCell(0).x, y: menuCell(0).y - 100 });
    expect(h.sim.rotation.has('margherita')).toBe(false);
    h.sim.closeMenu();
    expect(h.sim).toMatchObject({ menuOpen: false, busy: false });
    expect(h.sim.want.id).toBe('romana');        // the guest orders another
  });
});
