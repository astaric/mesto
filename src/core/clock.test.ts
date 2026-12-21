import { expect, it } from 'vitest';
import { clock } from './clock';

it('fires what is due, the earliest first, once', () => {
  const c = clock();
  const log: string[] = [];
  c.after(200, () => log.push('b'));
  c.after(100, () => log.push('a'));
  c.update(99);
  expect(log).toEqual([]);
  c.update(150);
  c.update(1000);
  expect(log).toEqual(['a', 'b']);
});

it('counts a timer set by a timer from then on, and leaves a cancelled one out', () => {
  const c = clock();
  const log: string[] = [];
  let second = { cancel: () => {} };
  c.after(100, () => { second.cancel(); c.after(100, () => log.push('next')); });
  second = c.after(100, () => log.push('cancelled'));
  c.update(500);
  expect(log).toEqual([]);
  c.update(100);
  expect(log).toEqual(['next']);
});
