import { describe, expect, it } from 'vitest';
import { H, W } from '../../core/layout';
import { INGREDIENTS, TIERS, isAfterBake } from './pizzaData';
import { BIN, BOARD, HATCH, OVEN, SHELF, TICKET, TINS, menuAt, menuCell, onBoard, onHatch, onPizza, onTicket, pizzaTarget, tinAt, type Box } from './pizzaLayout';

const overlap = (a: Box, b: Box): boolean => Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.y - b.y) * 2 < a.h + b.h;

describe('pizzeria layout', () => {
  it('has one tin for every ingredient, on the screen and apart from the others', () => {
    expect(TINS.map((t) => t.k).sort()).toEqual([...INGREDIENTS].sort());
    for (const a of TINS) {
      expect(a.x - a.w / 2, a.k).toBeGreaterThanOrEqual(0);
      expect(a.x + a.w / 2, a.k).toBeLessThanOrEqual(W);
      expect(a.y + a.h / 2, a.k).toBeLessThanOrEqual(H);
      for (const b of TINS) if (a !== b) expect(overlap(a, b), `${a.k} / ${b.k}`).toBe(false);
    }
  });

  it('keeps the after-baking tins, and only them, on the shelf', () => {
    for (const t of TINS) expect(overlap(t, SHELF), t.k).toBe(isAfterBake(t.k));
  });

  it('keeps every tin and the bin clear of where the pizza is picked up', () => {
    for (const t of TINS) expect(onPizza(t.x, t.y), t.k).toBe(false);
    expect(onBoard(BIN.x, BIN.y)).toBe(false);
  });

  it('knows what is under the finger', () => {
    for (const t of TINS) expect(tinAt(t.x, t.y)?.k).toBe(t.k);
    expect(tinAt(BOARD.x, BOARD.y)).toBeUndefined();
    expect(pizzaTarget(OVEN.x, OVEN.y)).toBe('oven');
    expect(pizzaTarget(HATCH.x, HATCH.y)).toBe('guest');
    expect(pizzaTarget(BOARD.x, BOARD.y)).toBeNull();
  });

  it('throws the pizza away over the bin', () => {
    expect(pizzaTarget(BIN.x, BIN.y)).toBe('bin');
  });

  it('fits every pizza in the menu, apart from each other', () => {
    const cells = [...TIERS.flat(), 'done'].map((_, i) => menuCell(i));
    cells.forEach((a, i) => {
      expect(a.x - a.w / 2).toBeGreaterThanOrEqual(0);
      expect(a.x + a.w / 2).toBeLessThanOrEqual(W);
      expect(a.y + a.h / 2).toBeLessThanOrEqual(H);
      for (const b of cells.slice(i + 1)) expect(overlap(a, b)).toBe(false);
      expect(menuAt(a.x, a.y, cells.length)).toBe(i);
    });
    expect(menuAt(0, 0, cells.length)).toBeUndefined();
    expect(onHatch(HATCH.x, HATCH.y)).toBe(true);
  });

  it('keeps the ticket apart from the tins, the window and the oven', () => {
    for (const b of [...TINS, HATCH, OVEN]) expect(overlap(b, TICKET)).toBe(false);
    expect(onTicket(TICKET.x, TICKET.y)).toBe(true);
    expect(onTicket(BOARD.x, BOARD.y)).toBe(false);
  });
});
