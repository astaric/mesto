import { describe, expect, it } from 'vitest';
import { newCode, newEscape, tryCode, use } from './jailLogic';
import { CODE_LENGTH, WIRE_COLORS, colorCode, wireEnds } from '../westLogic';

describe('jail', () => {
  it('escapes in order: spoon, note, chest code, key, door', () => {
    const e = newEscape();
    expect(use(e, 'brick')).toBe('no');
    expect(use(e, 'door')).toBe('no');
    expect(use(e, 'key')).toBe('no');
    expect(use(e, 'pillow')).toBe('spoon');
    expect(use(e, 'brick')).toBe('note');
    expect(use(e, 'chest')).toBe('code');
    expect(tryCode(e, [1, 2, 3], [3, 2, 1])).toBe(false);
    expect(tryCode(e, [1, 2, 3], [1, 2, 3])).toBe(true);
    expect(use(e, 'key')).toBe('key');
    expect(use(e, 'door')).toBe('out');
  });

  it('the code can be counted', () => {
    for (const r of [0, 0.5, 0.999]) for (const d of newCode(() => r)) { expect(d).toBeGreaterThanOrEqual(1); expect(d).toBeLessThanOrEqual(4); }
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
