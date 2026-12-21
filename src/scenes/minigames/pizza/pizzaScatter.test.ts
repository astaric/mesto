import { describe, expect, it } from 'vitest';
import { layerTexture, layersOf, TIERS } from './pizzaData';
import { PER_DROP, SCATTERED_LAYERS, SLOTS, placed, splitPieces } from './pizzaScatter';

const art = import.meta.glob('/src/art/pizza-*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

describe('pizza scatter', () => {
  it('can cut enough pieces out of every scattered drawing', () => {
    for (const [layer, count] of SCATTERED_LAYERS) {
      const pieces = splitPieces(layer, art[`/src/art/${layer}.svg`], count);
      expect(pieces.map((p) => p.key), layer).toEqual(Array.from({ length: count }, (_, j) => `${layer}-piece-${j}`));
      for (const { svg } of pieces) expect(svg.match(/translate\(100 100\)/g), layer).toHaveLength(1);
    }
  });

  it('gives every pizza places of its own for all pieces', () => {
    for (const p of TIERS.flat()) {
      const order = layersOf(p);
      const all = order.flatMap((_, i) => placed(order, i, 'baked'));
      expect(new Set(all.map((a) => `${a.x},${a.y}`)).size, p.id).toBe(all.length);
    }
  });

  it('does not move what is already on the pizza', () => {
    expect(placed(['sauce', 'ham', 'onion'], 1, 'fresh')).toEqual(placed(['sauce', 'ham'], 1, 'fresh'));
    expect(placed(['sauce', 'ham'], 0, 'fresh')).toEqual([]);
    expect(placed(['ham', 'ham'], 1, 'fresh')[0]).toMatchObject({ key: `${layerTexture('ham', 'fresh')}-piece-0`, ...SLOTS[PER_DROP.ham!] });
  });

  it('spreads the places apart', () => {
    for (let n = 2; n <= 24; n++) {
      const near = Math.min(...SLOTS.slice(0, n).flatMap((a, i) => SLOTS.slice(i + 1, n).map((b) => Math.hypot(a.x - b.x, a.y - b.y))));
      expect(near, `${n} pieces`).toBeGreaterThan(45);
    }
  });
});
