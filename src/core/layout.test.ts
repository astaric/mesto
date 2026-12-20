import { describe, expect, it } from 'vitest';
import { H, W, viewSize } from './layout';

describe('viewSize', () => {
  it('widens on wide screens and grows taller on tall ones', () => {
    expect(viewSize(1920, 1080)).toEqual({ width: Math.round((H * 16) / 9), height: H });
    expect(viewSize(768, 1024)).toEqual({ width: W, height: Math.round((W * 4) / 3) });
  });

  it('is the design size on a 4:3 screen, or while the screen size is unknown', () => {
    expect(viewSize(1024, 768)).toEqual({ width: W, height: H });
    expect(viewSize(0, 0)).toEqual({ width: W, height: H });
  });
});
