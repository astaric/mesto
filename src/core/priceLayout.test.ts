import { describe, expect, it } from 'vitest';
import { priceSlots } from './priceLayout';

const SHORT = { coin: -64, label: 28 };

describe('priceSlots', () => {
  it('leaves one and two digits where the shop put them', () => {
    expect(priceSlots('8', 126, 52, 8, SHORT)).toBe(SHORT);
    expect(priceSlots('99', 126, 100, 8, SHORT)).toBe(SHORT);
  });

  it.each([['1K', 130], ['140', 144], ['12.5K', 240]])('keeps %s clear of the coin and centred', (price, width) => {
    const { coin, label } = priceSlots(price, 120, width, 8, SHORT);
    const coinLeft = coin - 103 / 2, coinRight = coin + 103 / 2;
    expect(label - width / 2 - coinRight).toBeCloseTo(8);
    expect(coinLeft).toBeCloseTo(-(label + width / 2));
  });
});
