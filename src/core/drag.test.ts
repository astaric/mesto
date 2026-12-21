import { describe, expect, it } from 'vitest';
import type Phaser from 'phaser';
import { carrier, isTap, type Carried } from './drag';
import { fakeInput, finger } from '../test/input';

const thing = (log: string[]): Carried => ({
  move: (p) => log.push(`move ${p.id}`),
  drop: (p) => log.push(`drop ${p.id}`),
  cancel: () => log.push('cancel'),
});

describe('carrier', () => {
  it('follows only the finger that picked the thing up, until it lifts', () => {
    const { input, emit } = fakeInput();
    const hand = carrier(input);
    const log: string[] = [];
    hand.take(finger(1), thing(log));
    expect(hand.busy).toBe(true);
    for (const event of ['pointermove', 'pointerup'] as const) emit(event, finger(2));
    emit('pointermove', finger(1));
    emit('pointerup', finger(1));
    expect(log).toEqual(['move 1', 'drop 1']);
    expect(hand.busy).toBe(false);
  });

  it('drops also when the finger lifts off the screen', () => {
    const { input, emit } = fakeInput();
    const hand = carrier(input);
    const log: string[] = [];
    hand.take(finger(1), thing(log));
    emit('pointerupoutside', finger(1));
    expect(log).toEqual(['drop 1']);
  });

  it('holds one thing at a time, and can be emptied', () => {
    const { input, emit } = fakeInput();
    const hand = carrier(input);
    const log: string[] = [];
    hand.take(finger(1), thing(log));
    hand.take(finger(2), thing(log));
    emit('pointermove', finger(2));
    hand.cancel();
    emit('pointerup', finger(1));
    expect(log).toEqual(['cancel']);
    expect(hand.busy).toBe(false);
  });
});

it('a tap is a finger that moved less than the slop', () => {
  const at = (d: number): Phaser.Input.Pointer => finger(1, 0, d);
  expect(isTap(at(29), 30)).toBe(true);
  expect(isTap(at(30), 30)).toBe(false);
});
