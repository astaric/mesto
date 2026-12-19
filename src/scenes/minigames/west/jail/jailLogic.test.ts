import { describe, expect, it } from 'vitest';
import {
  CHALK, COUNTED, LAMPS, ROOMS, ROOM_COUNT, roomOf, chestCode, combine, held, lightsOn, newColors, newCount, newEscape, newLamps, openChest, openCupboard, toggle, use, solvePuzzle,
} from './jailLogic';
import { parseRoom } from './jailSave';
import { CODE_LENGTH, WIRE_COLORS, colorCode, wireEnds } from '../westLogic';

describe('jail', () => {
  it('the first room is two steps: a spoon for the brick, the key behind it for the door', () => {
    const e = newEscape(1);
    for (const thing of ['brick', 'door', 'chest', 'key'] as const) expect(use(e, thing)).toBe('no');
    expect(use(e, 'pillow')).toBe('spoon');
    expect(use(e, 'brick', 'spoon')).toBe('key');
    expect(held(e)).toEqual(['key']);
    expect(use(e, 'door', 'key')).toBe('out');
  });

  it('the sixth room: count two things, tie the magnet to the string and fish the key', () => {
    const e = newEscape(6);
    expect(use(e, 'pillow')).toBe('string');
    expect(use(e, 'chest')).toBe('code');
    const count = newCount(() => 0.999, 6);
    expect(chestCode(count)).toEqual([4, 4]);
    expect(openChest(e, count, chestCode(count))).toBe(true);
    expect(combine(e, 'string', 'magnet')).toBe(true);
    expect(use(e, 'key', 'rod')).toBe('key');
    expect(use(e, 'door', 'key')).toBe('out');
  });

  it('the last room is left only by going through every puzzle', () => {
    const e = newEscape(ROOM_COUNT);
    for (const thing of ['brick', 'vent', 'key', 'door'] as const) expect(use(e, thing)).toBe('no');
    expect(use(e, 'pillow')).toBe('spoon');
    expect(use(e, 'brick')).toBe('no'); // the spoon has to be used on it
    expect(use(e, 'brick', 'spoon')).toBe('note');
    expect(held(e)).toEqual(['note']);
    expect(use(e, 'chest')).toBe('code');
    const count = newCount(() => 0.5);
    expect(openChest(e, count, [0, 0, 0])).toBe(false);
    expect(openChest(e, count, chestCode(count))).toBe(true);
    expect(use(e, 'vent')).toBe('no');
    expect(use(e, 'vent', 'screwdriver')).toBe('lamps');
    expect(use(e, 'vent')).toBe('lamps'); // once unscrewed it just opens
    expect(lightsOn(e, [true, false, true, true, true])).toBe(false);
    expect(lightsOn(e, Array(LAMPS).fill(true))).toBe(true);
    expect(use(e, 'key')).toBe('no'); // a string alone does not fetch it
    expect(use(e, 'cupboard')).toBe('colors');
    expect(openCupboard(e, [1, 0, 3, 2], [0, 1, 2, 3])).toBe(false);
    expect(openCupboard(e, [1, 0, 3, 2], [1, 0, 3, 2])).toBe(true);
    expect(use(e, 'key', 'magnet')).toBe('no');
    expect(combine(e, 'magnet', 'string')).toBe(true);
    expect(held(e)).toEqual(['rod']);
    expect(use(e, 'key', 'rod')).toBe('key');
    expect(use(e, 'door')).toBe('no');
    expect(use(e, 'door', 'key')).toBe('out');
    expect(held(e)).toEqual([]);
  });

  it('a puzzle room is left with the key its puzzle pays', () => {
    const levels = ROOMS.map((_, i) => i + 1).filter((l) => roomOf(l).puzzle);
    expect(ROOM_COUNT).toBe(20);
    expect(new Set(levels.map((l) => roomOf(l).puzzle)).size).toBe(levels.length);
    for (const level of levels) {
      const e = newEscape(level);
      expect(use(e, 'door', 'key')).toBe('no');
      expect(use(e, 'puzzle')).toBe('puzzle');
      expect(solvePuzzle(e)).toBe(true);
      expect(solvePuzzle(e)).toBe(false);
      expect(use(e, 'door', 'key')).toBe('out');
    }
  });

  it('the chest code is three different things counted, each digit 2 to 6', () => {
    for (const r of [0, 0.5, 0.999]) {
      const c = newCount(() => r);
      expect(new Set(c.order).size).toBe(3);
      expect(c.counts).toHaveLength(COUNTED.length);
      for (const d of chestCode(c)) { expect(d).toBeGreaterThanOrEqual(2); expect(d).toBeLessThanOrEqual(6); }
    }
  });

  it('the lamps never start solved and can be solved', () => {
    for (const r of [0, 0.4, 0.999]) {
      const lamps = newLamps(() => r);
      expect(lamps.every(Boolean)).toBe(false);
      const solvable = Array.from({ length: 1 << LAMPS }, (_, mask) => mask).some((mask) =>
        Array.from({ length: LAMPS }, (_, i) => i).reduce((l, i) => (mask & (1 << i) ? toggle(l, i) : l), lamps).every(Boolean));
      expect(solvable).toBe(true);
    }
  });

  it('every chalk colour appears once', () => {
    expect([...newColors(() => 0.3)].sort()).toEqual(Array.from({ length: CHALK }, (_, i) => i));
  });
});

describe('jail save', () => {
  it('starts at the first room unless a real room was saved', () => {
    for (const raw of [null, 0, ROOM_COUNT + 1, 1.5, '2']) expect(parseRoom(raw)).toBe(1);
    expect(parseRoom(3)).toBe(3);
  });
});

describe('bank puzzles', () => {
  it('the wires have every colour once and are never already straight', () => {
    for (const r of [0, 0.3, 0.999]) {
      const ends = wireEnds(() => r);
      expect([...ends].sort()).toEqual(WIRE_COLORS.map((_, i) => i));
      expect(ends.some((c, i) => c !== i)).toBe(true);
    }
    expect(colorCode(() => 0.999)).toEqual(Array(CODE_LENGTH).fill(WIRE_COLORS.length - 1));
  });
});
