import { afterEach, describe, expect, it, vi } from 'vitest';
import { countPlay } from './analytics';

afterEach(() => { delete window.goatcounter; });

describe('countPlay', () => {
  it('sends every play as an event, repeats included', () => {
    const count = vi.fn();
    window.goatcounter = { count };
    countPlay('PizzaMaker');
    countPlay('PizzaMaker');
    expect(count).toHaveBeenCalledTimes(2);
    expect(count).toHaveBeenCalledWith({ path: 'play/PizzaMaker', title: 'PizzaMaker', event: true, no_session: true });
  });

  it('does nothing without the script', () => {
    expect(() => countPlay('PizzaMaker')).not.toThrow();
    window.goatcounter = {};
    expect(() => countPlay('PizzaMaker')).not.toThrow();
  });
});
