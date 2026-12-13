/** Which pizzas the customers order: all of them, unless some were unticked in the menu. Saved between visits. */
import { readJson, writeJson, SAVE_KEYS } from '../../core/storage';
import { TIERS, type Pizza, type PizzaId } from './pizzaData';

const all = (): PizzaId[] => TIERS.flat().map((p) => p.id);

/** What is left out is saved, so that a pizza added to the game later is in the rotation. */
export function loadRotation(): Set<PizzaId> {
  const saved = readJson(SAVE_KEYS.pizzaMenu);
  const off: unknown[] = Array.isArray(saved) ? saved : [];
  const on = all().filter((id) => !off.includes(id));
  return new Set(on.length ? on : all());
}

export const saveRotation = (on: ReadonlySet<PizzaId>): void => writeJson(SAVE_KEYS.pizzaMenu, all().filter((id) => !on.has(id)));

/** Ticks or unticks a pizza; the last one stays, since customers must have something to order. */
export function toggle(on: Set<PizzaId>, id: PizzaId): boolean {
  if (!on.has(id)) on.add(id);
  else if (on.size > 1) on.delete(id);
  else return false;
  return true;
}

/** The order of customer number `served`: they take turns through the tiers that have anything ticked. */
export function nextPizza(served: number, on: ReadonlySet<PizzaId>, random = Math.random): Pizza {
  const tiers = TIERS.map((tier) => tier.filter((p) => on.has(p.id))).filter((tier) => tier.length);
  const tier = tiers[served % tiers.length];
  return tier[Math.floor(random() * tier.length)];
}
