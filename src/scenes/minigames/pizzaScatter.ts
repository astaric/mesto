/** Where the toppings lie. A scattered ingredient is not drawn as its whole layer: each drop puts a few of the
 *  layer's pieces into the next free places of one layout shared by all toppings, so they lie side by side instead
 *  of on top of each other. Pieces already on the pizza never move. */
import { INGREDIENTS, isAfterBake, layerTexture, type Ingredient, type Look } from './pizzaData';

/** Pieces one drop adds. Ingredients not listed are one drawing over the pizza: sauces, dollops, sprinkles, peppers, the olive, and the rocket, which covers the pizza. */
export const PER_DROP: Partial<Record<Ingredient, number>> = {
  ham: 6, mushrooms: 6, frankfurter: 6, prosciutto: 3, onion: 5, tuna: 6, salami: 6, pancetta: 4, sausage: 5, garlic: 6,
  tomato: 4, artichoke: 4, feta: 4, basil: 4, 'pork-neck': 4, porcini: 5, chicken: 6, prawns: 6, anchovies: 5, egg: 1, asparagus: 5, mussels: 6,
};

/** The side of the drawing of one piece cut out of a 500x500 layer (art units). */
const PIECE = 200;

const SLOT_COUNT = 66;                  // eleven drops of six, the most a pizza takes
const RADIUS = 160;                     // piece centres stay this close to the middle

/** Offsets from the middle of the pizza, each as far as possible from all before it: any first n cover it evenly. */
export const SLOTS: { x: number; y: number }[] = (() => {
  const free: { x: number; y: number; d: number }[] = [];
  for (let y = -RADIUS; y <= RADIUS; y += 8) {
    for (let x = -RADIUS; x <= RADIUS; x += 8) if (Math.hypot(x, y) <= RADIUS) free.push({ x, y, d: Infinity });
  }
  let next = { x: -80, y: -88 };
  return Array.from({ length: SLOT_COUNT }, () => {
    const at = { x: next.x, y: next.y };
    let best = free[0];
    for (const p of free) {
      p.d = Math.min(p.d, Math.hypot(p.x - at.x, p.y - at.y));
      if (p.d > best.d) best = p;
    }
    next = best;
    return at;
  });
})();

export interface Placed { key: string; x: number; y: number }

/** The images that `order[i]` puts on the pizza: texture keys and offsets from its middle (art units). Empty for an
 *  ingredient that is not scattered. It depends only on what was dropped before. */
export function placed(order: Ingredient[], i: number, look: Look): Placed[] {
  const k = order[i];
  const n = PER_DROP[k] ?? 0;
  const first = order.slice(0, i).reduce((sum, o) => sum + (PER_DROP[o] ?? 0), 0);
  return Array.from({ length: n }, (_, j) => ({ key: pieceKey(layerTexture(k, look), j), ...SLOTS[(first + j) % SLOTS.length] }));
}

export const pieceKey = (layer: string, j: number): string => `${layer}-piece-${j}`;

/** The layer textures that are only ever shown piece by piece, with how many pieces of each are needed. */
export const SCATTERED_LAYERS: ReadonlyMap<string, number> = new Map(
  INGREDIENTS.flatMap((k) => {
    const n = PER_DROP[k];
    const looks: Look[] = isAfterBake(k) ? ['fresh', 'baked', 'burnt'] : ['fresh', 'baked'];
    return n ? looks.map((look) => [layerTexture(k, look), n] as const) : [];
  }),
);

/** Cuts the first `count` pieces (the moved groups) out of a layer drawing: each a drawing of its own, the piece in
 *  its middle, turned and sized as it was. */
export function splitPieces(layer: string, source: string, count: number): { key: string; svg: string }[] {
  const doc = new DOMParser().parseFromString(source, 'image/svg+xml');
  const root = doc.documentElement;
  const group = [...root.children].find((e) => e.tagName === 'g')!;
  const pieces = [...group.children].filter((e) => e.getAttribute('transform')?.startsWith('translate(')).slice(0, count);
  root.setAttribute('width', String(PIECE));
  root.setAttribute('height', String(PIECE));
  root.setAttribute('viewBox', `0 0 ${PIECE} ${PIECE}`);
  return pieces.map((piece, j) => {
    const one = piece.cloneNode(true) as Element;
    one.setAttribute('transform', piece.getAttribute('transform')!.replace(/^translate\([^)]*\)/, `translate(${PIECE / 2} ${PIECE / 2})`));
    group.replaceChildren(one);
    return { key: pieceKey(layer, j), svg: new XMLSerializer().serializeToString(doc) };
  });
}

/** An offset in art units as screen pixels, for images drawn at `scale` (art is rasterised at 1.5, see Boot). */
export const toScreen = (offset: number, scale: number): number => offset * 1.5 * scale;
