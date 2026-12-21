import { describe, expect, it } from 'vitest';
import { fakeInput, fingerAt } from '../../../test/input';
import type { Box } from '../../../core/box';
import { PRODUCTS, WORKERS } from './millData';
import { newMill } from './millLogic';
import { HAMMER_ZONE, SAW_ZONE, SELL_ALL, gearRow, sellCard, workCard, workerRow } from './millLayout';
import { MillSim, type MillEvent, type MillOptions } from './millSim';
import { BASE, BUILDINGS, REGROW, type Place } from './millWorld';

function mill(opts: Partial<MillOptions> = {}) {
  const events: MillEvent[] = [];
  const { input, emit } = fakeInput();
  let saves = 0, money = 0;
  const sim = new MillSim({
    emit: (e) => events.push(e), save: newMill(), persist: () => { saves++; },
    pay: (price) => { if (price > money) return false; money -= price; return true; },
    ...opts,
  });
  sim.listen(input);
  const tap = (b: Box | { x: number; y: number }, over: unknown[] = []): void => emit('pointerdown', fingerAt(1, b.x, b.y), over);
  const run = (ms: number): void => { for (let t = 0; t < ms; t += 20) sim.update(20); };
  const count = (type: MillEvent['type']): number => events.filter((e) => e.type === type).length;
  /** Push the stick towards (x, y) until `there`. */
  const walk = (x: number, y: number, there = (): boolean => Math.abs(sim.player.x - x) < 15 && Math.abs(sim.player.y - y) < 15): void => {
    const push = (d: number): number => (Math.abs(d) < 10 ? 0 : Math.sign(d));
    for (let i = 0; !there(); i++) {
      if (i > 3000) throw new Error('did not get there');
      sim.update(20, { x: push(x - sim.player.x), y: push(y - sim.player.y) });
    }
  };
  /** Along the lane to a building and up into its door. */
  const enter = (place: Place): void => {
    const { x } = BUILDINGS.find((b) => b.id === place)!;
    walk(x, BASE + 140);
    walk(x, BASE, () => sim.tab === place);
  };
  /** Walk about the forest until there are `n` logs. */
  const chop = (n: number): void => {
    for (let i = 0; sim.s.logs < n; i++) {
      if (i > 200) throw new Error('no trees');
      const tree = sim.trees.find((t) => t.standing)!;
      if (!tree) run(1000);
      else walk(tree.x, tree.y - 30, () => !tree.standing || sim.s.logs >= n || (Math.abs(sim.player.x - tree.x) < 15 && Math.abs(sim.player.y - (tree.y - 30)) < 15));
      run(1500);
    }
  };
  return { sim, events, tap, run, count, walk, enter, chop, saves: () => saves, give: (n: number) => { money += n; } };
}

describe('the sawmill, played', () => {
  it('goes from a tree to a sold spoon', () => {
    const h = mill();
    h.chop(1);
    expect(h.count('felled')).toBeGreaterThan(0);
    h.enter('saw');
    const logs = h.sim.s.logs;
    for (let i = 0; i < 4; i++) h.tap(SAW_ZONE);
    expect(h.sim.s).toMatchObject({ logs: logs - 1, planks: 4 });
    expect(h.sim.back()).toBe(true);

    h.enter('work');
    h.tap(workCard(0));
    expect(h.sim.job.id).toBe('spoon');
    h.tap(workCard(1));                                  // a hammer tap: the bench covers the cards
    expect(h.sim.job).toEqual({ id: 'spoon', taps: 1 });
    h.tap(HAMMER_ZONE);
    h.tap(HAMMER_ZONE);
    expect(h.sim.s.goods.spoon).toBe(1);
    h.tap(workCard(0));                                  // still showing it off
    expect(h.sim.job.id).toBeNull();
    h.run(800);
    expect(h.sim.finishing).toBe(false);
    h.sim.back();

    h.enter('sell');
    h.tap(sellCard(0));
    expect(h.sim.s).toMatchObject({ sold: 1 });
    expect(h.sim.s.goods.spoon).toBe(0);
    expect(h.events).toContainEqual({ type: 'goal', goal: 0 });
    h.sim.back();
    expect(h.sim.back()).toBe(false);
    expect(h.sim.leave()).toBe(1);
    expect(h.saves()).toBeGreaterThan(0);
  });

  it('sells everything with one tap', () => {
    const save = newMill();
    save.goods.spoon = 2; save.goods.table = 1;
    const h = mill({ save });
    h.enter('sell');
    h.tap(SELL_ALL);
    expect(save.sold).toBe(3);
    expect(h.events).toContainEqual(expect.objectContaining({ type: 'sold', all: true }));
  });

  it('keeps what is half done when you step out', () => {
    const save = newMill();
    save.logs = 1; save.planks = 4;
    const h = mill({ save });
    h.enter('work');
    h.tap(workCard(PRODUCTS.findIndex((p) => p.id === 'table')));
    expect(save.planks).toBe(0);
    h.sim.back();
    expect(save.planks).toBe(4);
    h.enter('saw');
    h.tap(SAW_ZONE);
    h.sim.back();
    expect(save).toMatchObject({ logs: 0, planks: 8 });
  });

  it('refuses what cannot be had, and takes no tap meant for a button', () => {
    const h = mill();
    h.enter('saw');
    h.tap(SAW_ZONE);
    expect(h.count('noLog')).toBe(1);
    h.sim.back();
    h.enter('work');
    h.tap(workCard(0));
    h.sim.back();
    h.enter('shop');
    h.tap(gearRow(0));
    h.tap(workerRow(0));
    expect(h.events.filter((e) => e.type === 'refused').map((e) => e.what.id)).toEqual(['spoon', 'axe', 'lumberjack']);
    h.give(1000);
    h.tap(gearRow(0), [{}]);
    expect(h.sim.s.gear.axe).toBe(0);
    h.tap(gearRow(0));
    expect(h.sim.s.gear.axe).toBe(1);
  });

  it('runs itself once everyone is hired', () => {
    const h = mill();
    h.give(10_000);
    h.enter('shop');
    WORKERS.forEach((_, i) => h.tap(workerRow(i)));
    expect(h.events).toContainEqual({ type: 'goal', goal: 1 });
    h.run(60_000);
    expect(h.count('lumberjackChops')).toBeGreaterThan(3);
    expect(h.count('felled')).toBe(h.count('lumberjackChops'));
    expect(h.sim.s.sold).toBeGreaterThan(0);
  });

  it('grows a felled tree again', () => {
    const h = mill();
    h.chop(1);
    const tree = h.sim.trees.find((t) => !t.standing)!;
    h.walk(1380, 1050);                                  // out of the axe's reach
    h.run((REGROW + 2) * 1000);
    expect(tree.standing).toBe(true);
  });
});
