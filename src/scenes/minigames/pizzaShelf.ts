/** Which ingredient stands in which tin place. Dropping one tin on another swaps them; saved between visits. */
import { readJson, writeJson, SAVE_KEYS } from '../../core/storage';
import { INGREDIENTS, type Ingredient } from './pizzaData';
import { TINS } from './pizzaLayout';

/** The ingredient of every place (the index is the place's index in `TINS`). */
export type Arrangement = Ingredient[];

const standard = (): Arrangement => TINS.map((tin) => tin.k);

/** The saved arrangement, or the standard one when there is none or it no longer fits the ingredients
 *  (one was added or removed since). */
export function loadArrangement(): Arrangement {
  const saved = readJson(SAVE_KEYS.pizzaShelf);
  if (!Array.isArray(saved) || saved.length !== INGREDIENTS.length) return standard();
  const known = new Set<unknown>(INGREDIENTS);
  if (!saved.every((k) => known.has(k)) || new Set(saved).size !== saved.length) return standard();
  return saved as Arrangement;
}

export const saveArrangement = (a: Arrangement): void => writeJson(SAVE_KEYS.pizzaShelf, a);

/** Swaps the ingredients of two places; false when nothing changes. */
export function swapPlaces(a: Arrangement, i: number, j: number): boolean {
  if (i === j || !(i in a) || !(j in a)) return false;
  [a[i], a[j]] = [a[j], a[i]];
  return true;
}
