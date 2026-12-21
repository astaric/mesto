import { describe, expect, it } from 'vitest';
import { scrollList, type ScrollOptions } from './scrollList';
import { fakeInput, finger } from '../test/input';

function list(opts: Partial<ScrollOptions> = {}) {
  const { input, emit } = fakeInput();
  const taps: number[] = [];
  let at = 0;
  const scroll = scrollList(input, { max: () => 500, onScroll: (pos) => { at = pos; }, onTap: (p) => taps.push(p.id), ...opts });
  return { scroll, emit, taps, at: () => at };
}

describe('scrollList', () => {
  it('follows a finger and stays inside the list', () => {
    const { emit, at, taps } = list();
    emit('pointerdown', finger(1, 800));
    emit('pointermove', finger(1, 700, 100));
    expect(at()).toBe(100);
    emit('pointermove', finger(1, 0, 800));
    expect(at()).toBe(500);
    emit('pointermove', finger(1, 40, 760)); // back from the end at once
    expect(at()).toBe(460);
    emit('pointerup', finger(1, 40, 760));
    expect(taps).toEqual([]);
  });

  it('moves only once the finger is past the slop, then by the whole way; before that it is a tap', () => {
    const { emit, at, taps } = list({ slop: 30 });
    emit('pointerdown', finger(1, 800));
    emit('pointermove', finger(1, 780, 20));
    expect(at()).toBe(0);
    emit('pointerup', finger(1, 780, 20));
    expect(taps).toEqual([1]);
    emit('pointerdown', finger(1, 800));
    emit('pointermove', finger(1, 760, 40));
    expect(at()).toBe(40);
    emit('pointerup', finger(1, 760, 40));
    expect(taps).toEqual([1]);
  });

  it('ignores a finger that did not go down on it', () => {
    const { emit, at, taps } = list();
    emit('pointermove', finger(1, 100, 500));
    emit('pointerup', finger(1, 100, 500));
    expect(at()).toBe(0);
    expect(taps).toEqual([]);
  });

  it('takes every finger, or with oneFinger only the first', () => {
    for (const [oneFinger, moved, tapped] of [[false, 200, [1, 2]], [true, 100, [1]]] as const) {
      const { emit, at, taps } = list({ oneFinger, slop: 30 });
      emit('pointerdown', finger(1, 800));
      emit('pointerdown', finger(2, 800));
      emit('pointermove', finger(1, 700, 100));
      emit('pointermove', finger(2, 700, 100));
      expect(at()).toBe(moved);
      emit('pointerup', finger(2));
      emit('pointerup', finger(1));
      expect(taps).toEqual([]);
      emit('pointerdown', finger(1));
      emit('pointerdown', finger(2));
      emit('pointerup', finger(2));
      emit('pointerup', finger(1));
      expect([...taps].sort()).toEqual(tapped);
    }
  });

  it('scrolls with the wheel, and stops listening when destroyed', () => {
    const { scroll, emit } = list();
    emit('wheel', finger(1), [], 0, 120);
    expect(scroll.pos).toBe(120);
    scroll.destroy();
    emit('wheel', finger(1), [], 0, 120);
    expect(scroll.pos).toBe(120);
  });
});
