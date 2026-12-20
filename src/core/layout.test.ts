import { describe, expect, it } from 'vitest';
import { H, W, fitScreen } from './layout';

describe('fitScreen', () => {
  it('widens on wide screens and grows taller on tall ones', () => {
    expect(fitScreen(1920, 1080)).toMatchObject({ width: Math.round((H * 16) / 9), height: H });
    expect(fitScreen(768, 1024)).toMatchObject({ width: W, height: Math.round((W * 4) / 3) });
  });

  it('is the design size on a 4:3 screen, or while the screen size is unknown', () => {
    expect(fitScreen(1024, 768)).toMatchObject({ width: W, height: H });
    expect(fitScreen(0, 0)).toMatchObject({ width: W, height: H });
  });

  it('keeps the design area clear of the status bar and home indicator', () => {
    const insets = { top: 60, right: 0, bottom: 30, left: 0 };
    for (const [w, h] of [[400, 870], [1180, 820]]) {
      const { safe, origin, height } = fitScreen(w, h, insets);
      expect(origin.y).toBeGreaterThanOrEqual(safe.y - 0.001);
      expect(origin.y + H).toBeLessThanOrEqual(safe.y + safe.height + 0.001);
      expect(origin.x).toBeGreaterThanOrEqual(-0.001);
      expect(safe.y / height).toBeCloseTo(60 / h, 2);
    }
  });
});
